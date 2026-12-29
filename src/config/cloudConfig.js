export const SYSTEM_PARAMETERS = {
  TARGET_UTILISATION: 0.70,
  MIN_INSTANCES: 1,
  SCALE_UP_DELAY_HOURS: 1,
  HOURS_PER_DAY: 24,
  DAYS_PER_MONTH: 30,
  HOURS_PER_MONTH: 720,
  ON_PREM_AMORTIZATION_MONTHS: 36,
};

export const RATE_CARD = {
  iaas: {
    small: { name: "IaaS VM Small (2 vCPU, 4 GB)", hourlyRate: 4, capacity: 100 },
    medium: { name: "IaaS VM Medium (4 vCPU, 8 GB)", hourlyRate: 8, capacity: 200 },
    large: { name: "IaaS VM Large (8 vCPU, 16 GB)", hourlyRate: 16, capacity: 400 },
  },
  reservedDiscount: 0.40,
  paas: { name: "PaaS App Instance", hourlyRate: 6, capacity: 150 },
  saas: { name: "SaaS Subscription", perUserMonthly: 150, capacity: Infinity },
  onPremise: {
    name: "On-Premise Server (= VM Large)",
    oneTimeCapex: 240000,
    monthlyOpex: 3000,
    capacity: 400,
  },
  storagePerGbMonth: 2,
  dataTransferOutPerGb: 5,
};

export const WORKLOAD_TEMPLATES = {
  collegeERP: {
    label: "College ERP (Daytime Peaks)",
    users: 2500,
    storageGb: 200,
    dataOutGb: 150,
    osControl: false,
    onCampusOnly: true,
    trafficCurve: [
      10, 8, 5, 5, 10, 25, 60, 140, 280, 350, 320, 290,
      210, 310, 340, 280, 190, 110, 70, 50, 40, 30, 20, 15,
    ],
  },
  foodDelivery: {
    label: "Food Delivery Startup (Lunch & Dinner Spikes)",
    users: 10000,
    storageGb: 500,
    dataOutGb: 1200,
    osControl: true,
    onCampusOnly: false,
    trafficCurve: [
      40, 20, 10, 10, 15, 30, 60, 120, 180, 220, 380, 650,
      720, 480, 240, 190, 260, 410, 690, 850, 780, 450, 220, 90,
    ],
  },
  saasAnalytics: {
    label: "B2B Analytics Portal (Steady Load)",
    users: 150,
    storageGb: 1000,
    dataOutGb: 600,
    osControl: false,
    onCampusOnly: false,
    trafficCurve: [
      50, 45, 40, 40, 45, 60, 90, 130, 160, 175, 180, 170,
      165, 175, 180, 170, 150, 120, 95, 80, 70, 65, 55, 50,
    ],
  },
};
