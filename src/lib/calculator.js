import { SYSTEM_PARAMETERS, RATE_CARD } from "@/config/cloudConfig";

export function validateWorkload(input) {
  const { users, trafficCurve, storageGb, dataOutGb, osControl, onCampusOnly } = input;
  if (!Array.isArray(trafficCurve) || trafficCurve.length !== 24) {
    throw new Error("trafficCurve must have exactly 24 hourly req/s numbers.");
  }
  if (trafficCurve.some((v) => typeof v !== "number" || Number.isNaN(v) || v < 0)) {
    throw new Error("All 24 traffic values must be non-negative numbers.");
  }
  if (users < 0 || storageGb < 0 || dataOutGb < 0) {
    throw new Error("Users, storageGb, and dataOutGb must be >= 0.");
  }
  return {
    users: Number(users),
    trafficCurve: trafficCurve.map(Number),
    storageGb: Number(storageGb),
    dataOutGb: Number(dataOutGb),
    osControl: Boolean(osControl),
    onCampusOnly: Boolean(onCampusOnly),
  };
}

function getInstancesNeeded(rps, capacity) {
  const effectiveCap = capacity * SYSTEM_PARAMETERS.TARGET_UTILISATION;
  return Math.max(SYSTEM_PARAMETERS.MIN_INSTANCES, Math.ceil(rps / effectiveCap));
}

export function simulateElasticity(trafficCurve, capacity, hourlyRate) {
  const hourly = [];
  let activeInstances = getInstancesNeeded(trafficCurve[0], capacity);
  let totalElasticInstanceHours = 0;
  const slaBreachHours = [];

  for (let hour = 0; hour < 24; hour++) {
    const rps = trafficCurve[hour];
    const needed = getInstancesNeeded(rps, capacity);
    if (hour > 0) {
      const prevNeeded = getInstancesNeeded(trafficCurve[hour - 1], capacity);
      if (prevNeeded > activeInstances) activeInstances = prevNeeded;
      else if (needed < activeInstances) activeInstances = needed;
    }
    const maxSafeCapacity = activeInstances * capacity * SYSTEM_PARAMETERS.TARGET_UTILISATION;
    const isSlaBreach = rps > maxSafeCapacity;
    if (isSlaBreach) {
      slaBreachHours.push({
        hour,
        rps,
        activeInstances,
        neededInstances: needed,
        deficitRps: Math.round(rps - maxSafeCapacity),
      });
    }
    totalElasticInstanceHours += activeInstances;
    hourly.push({
      hour: `${String(hour).padStart(2, "0")}:00`,
      rps,
      neededInstances: needed,
      activeInstances,
      isSlaBreach,
    });
  }

  const peakRps = Math.max(...trafficCurve);
  const fixedPeakInstances = getInstancesNeeded(peakRps, capacity);
  const fixedTotalInstanceHours = fixedPeakInstances * 24;
  const overProvisioningWastePct =
    fixedTotalInstanceHours > 0
      ? Number(
          (((fixedTotalInstanceHours - totalElasticInstanceHours) / fixedTotalInstanceHours) * 100).toFixed(2)
        )
      : 0;

  const monthlyElasticCompute = totalElasticInstanceHours * hourlyRate * SYSTEM_PARAMETERS.DAYS_PER_MONTH;
  const monthlyFixedCompute = fixedTotalInstanceHours * hourlyRate * SYSTEM_PARAMETERS.DAYS_PER_MONTH;

  return {
    hourly,
    peakRps,
    fixedPeakInstances,
    totalElasticInstanceHours,
    fixedTotalInstanceHours,
    overProvisioningWastePct,
    monthlyElasticCompute,
    monthlyFixedCompute,
    monthlyMoneySaved: monthlyFixedCompute - monthlyElasticCompute,
    slaBreachCount: slaBreachHours.length,
    slaBreachHours,
  };
}

export function calculateCloudWise(rawInput, selectedVmSize = "medium") {
  const input = validateWorkload(rawInput);
  const vm = RATE_CARD.iaas[selectedVmSize] || RATE_CARD.iaas.medium;
  const storageCost = input.storageGb * RATE_CARD.storagePerGbMonth;
  const transferCost = input.dataOutGb * RATE_CARD.dataTransferOutPerGb;

  const iaasElastic = simulateElasticity(input.trafficCurve, vm.capacity, vm.hourlyRate);
  const onDemandIaas = {
    label: `On-Demand IaaS (${vm.name})`,
    compute: iaasElastic.monthlyElasticCompute,
    storage: storageCost,
    transfer: transferCost,
    total: iaasElastic.monthlyElasticCompute + storageCost + transferCost,
  };

  const reservedHourlyRate = vm.hourlyRate * (1 - RATE_CARD.reservedDiscount);
  const reservedCompute =
    iaasElastic.fixedPeakInstances * reservedHourlyRate * SYSTEM_PARAMETERS.HOURS_PER_MONTH;
  const reservedIaas = {
    label: `Reserved IaaS (${vm.name}, 40% off)`,
    compute: reservedCompute,
    storage: storageCost,
    transfer: transferCost,
    total: reservedCompute + storageCost + transferCost,
  };

  const paasElastic = simulateElasticity(
    input.trafficCurve,
    RATE_CARD.paas.capacity,
    RATE_CARD.paas.hourlyRate
  );
  const paas = {
    label: RATE_CARD.paas.name,
    compute: paasElastic.monthlyElasticCompute,
    storage: storageCost,
    transfer: transferCost,
    total: paasElastic.monthlyElasticCompute + storageCost + transferCost,
  };

  const saasCompute = input.users * RATE_CARD.saas.perUserMonthly;
  const saas = {
    label: RATE_CARD.saas.name,
    compute: saasCompute,
    storage: 0,
    transfer: 0,
    total: saasCompute,
  };

  const peakRps = Math.max(...input.trafficCurve);
  const serversNeeded = getInstancesNeeded(peakRps, RATE_CARD.onPremise.capacity);
  const onPremCompute = Math.round(
    (serversNeeded * RATE_CARD.onPremise.oneTimeCapex) / SYSTEM_PARAMETERS.ON_PREM_AMORTIZATION_MONTHS +
      serversNeeded * RATE_CARD.onPremise.monthlyOpex
  );
  const onPremise = {
    label: `${RATE_CARD.onPremise.name} (${serversNeeded} server${serversNeeded > 1 ? "s" : ""})`,
    compute: onPremCompute,
    storage: 0,
    transfer: 0,
    total: onPremCompute,
    upfrontCapex: serversNeeded * RATE_CARD.onPremise.oneTimeCapex,
    monthlyRunning: serversNeeded * RATE_CARD.onPremise.monthlyOpex,
  };

  let bestMixed = { totalCompute: Infinity, reservedCount: 0 };
  for (let r = 0; r <= iaasElastic.fixedPeakInstances; r++) {
    const rCost = r * reservedHourlyRate * SYSTEM_PARAMETERS.HOURS_PER_MONTH;
    let odHours = 0;
    for (const h of iaasElastic.hourly) {
      if (h.activeInstances > r) odHours += h.activeInstances - r;
    }
    const odCost = odHours * vm.hourlyRate * SYSTEM_PARAMETERS.DAYS_PER_MONTH;
    if (rCost + odCost < bestMixed.totalCompute) {
      bestMixed = { reservedCount: r, totalCompute: rCost + odCost };
    }
  }
  const mixedPlan = {
    label: `Mixed Plan (${bestMixed.reservedCount} Reserved + On-Demand Spikes)`,
    reservedInstances: bestMixed.reservedCount,
    compute: bestMixed.totalCompute,
    storage: storageCost,
    transfer: transferCost,
    total: bestMixed.totalCompute + storageCost + transferCost,
  };

  const cheapestCloudMonthly = Math.min(
    onDemandIaas.total,
    reservedIaas.total,
    paas.total,
    mixedPlan.total
  );
  const monthlySavingsOnPrem = cheapestCloudMonthly - onPremise.monthlyRunning;
  const breakEvenMonth =
    monthlySavingsOnPrem > 0 ? Math.ceil(onPremise.upfrontCapex / monthlySavingsOnPrem) : null;

  const avgRps = input.trafficCurve.reduce((a, b) => a + b, 0) / 24;
  const reasons = [];
  let deploymentModel = "Public Cloud";
  if (input.onCampusOnly && peakRps > 250) {
    deploymentModel = "Hybrid Cloud";
    reasons.push(
      "Sensitive campus data stays on-premise (Private) while high traffic spikes burst to Public Cloud."
    );
  } else if (input.onCampusOnly) {
    deploymentModel = "Private Cloud";
    reasons.push(
      "Data residency requires keeping all data on campus, making a dedicated Private Cloud mandatory."
    );
  } else {
    reasons.push(
      "No campus data restriction allows leveraging pay-as-you-go Public Cloud elasticity with zero CapEx."
    );
  }

  let serviceModel = "PaaS";
  if (input.osControl) {
    serviceModel = "IaaS";
    reasons.push("OS-level control is required, so IaaS is necessary for root/kernel access.");
  } else if (input.users <= 50 && saas.total < paas.total && saas.total < onDemandIaas.total) {
    serviceModel = "SaaS";
    reasons.push(
      "Small user count makes per-user SaaS pricing cheaper than managing servers or runtime platforms."
    );
  } else {
    reasons.push(
      "Without OS-level control needs, PaaS eliminates server administration while auto-scaling app instances."
    );
  }

  const peakToAvg = avgRps > 0 ? peakRps / avgRps : 1;
  reasons.push(
    peakToAvg >= 2.0
      ? `High peak-to-average ratio (${peakToAvg.toFixed(1)}x) favors On-Demand/Mixed elastic scaling.`
      : `Steady traffic curve (${peakToAvg.toFixed(1)}x peak/avg) makes Reserved capacity or On-Premise attractive.`
  );

  return {
    input,
    vmUsed: vm,
    recommendation: { serviceModel, deploymentModel, reasons },
    costs: { onDemandIaas, reservedIaas, paas, saas, onPremise, mixedPlan },
    elasticity: iaasElastic,
    breakEven: { breakEvenMonth, cheapestCloudMonthly },
  };
}
