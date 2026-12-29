"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { WORKLOAD_TEMPLATES, RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudConfig";
import { ElasticityChart, BreakEvenChart } from "@/components/Charts";

import { calculateCloudWise } from "@/lib/calculator";

export default function HomePage() {
  const router = useRouter();
  const [name, setName] = useState("ABES Startup Workload");
  const [users, setUsers] = useState(500);
  const [storageGb, setStorageGb] = useState(200);
  const [dataOutGb, setDataOutGb] = useState(300);
  const [osControl, setOsControl] = useState(false);
  const [onCampusOnly, setOnCampusOnly] = useState(false);
  const [vmSize, setVmSize] = useState("medium");
  const [curveText, setCurveText] = useState(WORKLOAD_TEMPLATES.foodDelivery.trafficCurve.join(", "));
  const [nlPrompt, setNlPrompt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const applyTemplate = (key) => {
    const t = WORKLOAD_TEMPLATES[key];
    setName(t.label);
    setUsers(t.users);
    setStorageGb(t.storageGb);
    setDataOutGb(t.dataOutGb);
    setOsControl(t.osControl);
    setOnCampusOnly(t.onCampusOnly);
    setCurveText(t.trafficCurve.join(", "));
    setError("");
  };

  const handlePlainEnglishFill = () => {
    const text = nlPrompt.toLowerCase();
    if (!text.trim()) return;
    const u = text.match(/(\d+)\s*users?/);
    const s = text.match(/(\d+)\s*gb\s*storage/);
    const d = text.match(/(\d+)\s*gb\s*(transfer|out|bandwidth)/);
    if (u) setUsers(Number(u[1]));
    if (s) setStorageGb(Number(s[1]));
    if (d) setDataOutGb(Number(d[1]));
    if (text.includes("campus") || text.includes("private")) setOnCampusOnly(true);
    if (text.includes("os") || text.includes("root") || text.includes("linux")) setOsControl(true);
    if (text.includes("food") || text.includes("spike")) {
      setCurveText(WORKLOAD_TEMPLATES.foodDelivery.trafficCurve.join(", "));
    } else if (text.includes("college") || text.includes("erp")) {
      setCurveText(WORKLOAD_TEMPLATES.collegeERP.trafficCurve.join(", "));
    }
  };

  const analysis = useMemo(() => {
    try {
      const parsedCurve = curveText.split(",").map((s) => s.trim()).filter(Boolean).map(Number);
      return {
        data: calculateCloudWise(
          { users, trafficCurve: parsedCurve, storageGb, dataOutGb, osControl, onCampusOnly },
          vmSize
        ),
        err: null,
      };
    } catch (e) {
      return { data: null, err: e.message };
    }
  }, [users, curveText, storageGb, dataOutGb, osControl, onCampusOnly, vmSize]);

  const handleSaveScenario = async () => {
    if (!analysis.data) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, vmSize, ...analysis.data.input }),
      });
      const saved = await res.json();
      if (!res.ok) throw new Error(saved.error);
      router.push(`/scenario/${saved.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const result = analysis.data;

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm print:hidden">
        <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
          Describe workload in plain English (Auto-fill)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={nlPrompt}
            onChange={(e) => setNlPrompt(e.target.value)}
            placeholder="e.g., Food delivery app with 8000 users, 400 GB storage, 900 GB transfer, needs root OS access"
            className="flex-1 border rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={handlePlainEnglishFill}
            className="bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-700"
          >
            Auto-Fill
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 print:hidden">
          <h2 className="text-lg font-bold">1. Workload Configuration</h2>
          <div className="flex flex-wrap gap-2">
            {Object.keys(WORKLOAD_TEMPLATES).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => applyTemplate(key)}
                className="text-xs bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded hover:bg-sky-100"
              >
                {WORKLOAD_TEMPLATES[key].label.split("(")[0]}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-sm font-medium">Scenario Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Active Users</label>
              <input
                type="number"
                min="0"
                value={users}
                onChange={(e) => setUsers(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">IaaS VM Size</label>
              <select
                value={vmSize}
                onChange={(e) => setVmSize(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              >
                {Object.entries(RATE_CARD.iaas).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.name} (Rs. {v.hourlyRate}/hr)
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Storage (GB)</label>
              <input
                type="number"
                min="0"
                value={storageGb}
                onChange={(e) => setStorageGb(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Data Out (GB)</label>
              <input
                type="number"
                min="0"
                value={dataOutGb}
                onChange={(e) => setDataOutGb(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium">24-Hour Traffic Curve (24 req/s values)</label>
            <textarea
              rows={3}
              value={curveText}
              onChange={(e) => setCurveText(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-xs font-mono mt-1"
            />
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={osControl} onChange={(e) => setOsControl(e.target.checked)} />
              Requires OS-level control
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onCampusOnly} onChange={(e) => setOnCampusOnly(e.target.checked)} />
              Data must stay on campus
            </label>
          </div>
          {(analysis.err || error) && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
              {analysis.err || error}
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!result || saving}
              onClick={handleSaveScenario}
              className="flex-1 bg-sky-600 text-white py-2.5 rounded-lg font-medium text-sm hover:bg-sky-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save & Share URL"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="border border-slate-300 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-100"
            >
              Export PDF
            </button>
          </div>
        </div>

        {result && (
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-semibold uppercase text-sky-600">Recommended Architecture</span>
                  <h2 className="text-2xl font-bold mt-1">
                    {result.recommendation.serviceModel} on {result.recommendation.deploymentModel}
                  </h2>
                </div>
                <span className="text-xs text-slate-500">
                  Util: {SYSTEM_PARAMETERS.TARGET_UTILISATION * 100}% | Delay: {SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS}h
                </span>
              </div>
              <ul className="mt-4 space-y-1 text-sm text-slate-700 list-disc pl-5">
                {result.recommendation.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
              <h3 className="text-lg font-bold mb-3">30-Day Monthly Cost Breakdown (INR)</h3>
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="py-2 px-3">Option</th>
                    <th className="py-2 px-3 text-right">Compute</th>
                    <th className="py-2 px-3 text-right">Storage</th>
                    <th className="py-2 px-3 text-right">Transfer</th>
                    <th className="py-2 px-3 text-right font-bold">Total / Mo</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {Object.values(result.costs).map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3 font-medium">{item.label}</td>
                      <td className="py-2 px-3 text-right">Rs. {item.compute.toLocaleString("en-IN")}</td>
                      <td className="py-2 px-3 text-right">Rs. {item.storage.toLocaleString("en-IN")}</td>
                      <td className="py-2 px-3 text-right">Rs. {item.transfer.toLocaleString("en-IN")}</td>
                      <td className="py-2 px-3 text-right font-bold">Rs. {item.total.toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">24-Hour Elasticity Simulator ({result.vmUsed.name})</h3>
                <span className="text-xs bg-slate-100 px-2.5 py-1 rounded">
                  Fixed Peak: {result.elasticity.fixedPeakInstances} instances
                </span>
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
                  <div className="text-xs text-amber-800">Over-Provisioning Waste</div>
                  <div className="text-xl font-bold text-amber-900">{result.elasticity.overProvisioningWastePct}%</div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
                  <div className="text-xs text-emerald-800">Money Saved by Scaling</div>
                  <div className="text-xl font-bold text-emerald-900">
                    Rs. {result.elasticity.monthlyMoneySaved.toLocaleString("en-IN")}/mo
                  </div>
                </div>
                <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg">
                  <div className="text-xs text-rose-800">SLA Breach Hours (1h Delay)</div>
                  <div className="text-xl font-bold text-rose-900">{result.elasticity.slaBreachCount} hrs</div>
                </div>
              </div>
              <ElasticityChart
                hourly={result.elasticity.hourly}
                fixedPeakInstances={result.elasticity.fixedPeakInstances}
                capacity={result.vmUsed.capacity}
              />
              <p className="text-xs text-slate-600">
                SLA Breach Hours:{" "}
                {result.elasticity.slaBreachHours.length > 0
                  ? result.elasticity.slaBreachHours.map((b) => `${String(b.hour).padStart(2, "0")}:00`).join(", ")
                  : "None"}
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold">On-Premise vs Cloud Break-Even (36 Months)</h3>
              <p className="text-sm text-slate-700 mt-1">
                {result.breakEven.breakEvenMonth
                  ? `On-premise becomes cheaper than the cheapest cloud option at Month ${result.breakEven.breakEvenMonth}.`
                  : "On-premise never breaks even within 36 months for this workload (cloud remains cheaper)."}
              </p>
              <BreakEvenChart
                upfrontCapex={result.costs.onPremise.upfrontCapex}
                monthlyRunning={result.costs.onPremise.monthlyRunning}
                cheapestCloudMonthly={result.breakEven.cheapestCloudMonthly}
                breakEvenMonth={result.breakEven.breakEvenMonth}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

