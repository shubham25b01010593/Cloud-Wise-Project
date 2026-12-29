"use client";

import { useEffect, useState } from "react";

export default function ComparePage() {
  const [scenarios, setScenarios] = useState([]);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");

  useEffect(() => {
    fetch("/api/scenarios")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setScenarios(data);
          if (data[0]) setLeftId(data[0].id);
          if (data[1]) setRightId(data[1].id);
        }
      });
  }, []);

  const left = scenarios.find((s) => s.id === leftId);
  const right = scenarios.find((s) => s.id === rightId);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Side-by-Side Scenario Comparison</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-4 rounded-xl border">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Scenario A</label>
          <select value={leftId} onChange={(e) => setLeftId(e.target.value)} className="w-full border rounded-lg p-2 text-sm">
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.users} users)</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Scenario B</label>
          <select value={rightId} onChange={(e) => setRightId(e.target.value)} className="w-full border rounded-lg p-2 text-sm">
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.users} users)</option>
            ))}
          </select>
        </div>
      </div>

      {left && right && (
        <div className="bg-white rounded-xl border overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="p-3">Metric</th>
                <th className="p-3">{left.name}</th>
                <th className="p-3">{right.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              <tr><td className="p-3 font-medium">Recommended</td><td className="p-3">{left.resultSnapshot.recommendation.serviceModel} / {left.resultSnapshot.recommendation.deploymentModel}</td><td className="p-3">{right.resultSnapshot.recommendation.serviceModel} / {right.resultSnapshot.recommendation.deploymentModel}</td></tr>
              <tr><td className="p-3 font-medium">On-Demand IaaS / mo</td><td className="p-3">Rs. {left.resultSnapshot.costs.onDemandIaas.total.toLocaleString("en-IN")}</td><td className="p-3">Rs. {right.resultSnapshot.costs.onDemandIaas.total.toLocaleString("en-IN")}</td></tr>
              <tr><td className="p-3 font-medium">Reserved IaaS / mo</td><td className="p-3">Rs. {left.resultSnapshot.costs.reservedIaas.total.toLocaleString("en-IN")}</td><td className="p-3">Rs. {right.resultSnapshot.costs.reservedIaas.total.toLocaleString("en-IN")}</td></tr>
              <tr><td className="p-3 font-medium">PaaS / mo</td><td className="p-3">Rs. {left.resultSnapshot.costs.paas.total.toLocaleString("en-IN")}</td><td className="p-3">Rs. {right.resultSnapshot.costs.paas.total.toLocaleString("en-IN")}</td></tr>
              <tr><td className="p-3 font-medium">SaaS / mo</td><td className="p-3">Rs. {left.resultSnapshot.costs.saas.total.toLocaleString("en-IN")}</td><td className="p-3">Rs. {right.resultSnapshot.costs.saas.total.toLocaleString("en-IN")}</td></tr>
              <tr><td className="p-3 font-medium">On-Premise / mo</td><td className="p-3">Rs. {left.resultSnapshot.costs.onPremise.total.toLocaleString("en-IN")}</td><td className="p-3">Rs. {right.resultSnapshot.costs.onPremise.total.toLocaleString("en-IN")}</td></tr>
              <tr><td className="p-3 font-medium">Over-Provisioning Waste</td><td className="p-3">{left.resultSnapshot.elasticity.overProvisioningWastePct}%</td><td className="p-3">{right.resultSnapshot.elasticity.overProvisioningWastePct}%</td></tr>
              <tr><td className="p-3 font-medium">SLA Breach Hours</td><td className="p-3">{left.resultSnapshot.elasticity.slaBreachCount} hrs</td><td className="p-3">{right.resultSnapshot.elasticity.slaBreachCount} hrs</td></tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
