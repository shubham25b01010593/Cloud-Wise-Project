import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";

export default async function ScenarioDetailPage({ params }) {
  const { id } = await params;
  const scenario = await prisma.scenario.findUnique({ where: { id } });
  if (!scenario) notFound();
  const snapshot = scenario.resultSnapshot;

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl border border-slate-200 shadow-sm space-y-6">
      <div className="flex justify-between items-center border-b pb-4">
        <div>
          <span className="text-xs text-slate-500">Saved Scenario ID: {scenario.id}</span>
          <h1 className="text-2xl font-bold">{scenario.name}</h1>
        </div>
        <Link href="/compare" className="bg-sky-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
          Compare Scenarios
        </Link>
      </div>
      <div className="grid grid-cols-4 gap-4 text-sm">
        <div className="p-3 bg-slate-50 rounded"><span className="text-slate-500 block text-xs">Users</span><strong>{scenario.users}</strong></div>
        <div className="p-3 bg-slate-50 rounded"><span className="text-slate-500 block text-xs">Storage</span><strong>{scenario.storageGb} GB</strong></div>
        <div className="p-3 bg-slate-50 rounded"><span className="text-slate-500 block text-xs">Data Out</span><strong>{scenario.dataOutGb} GB</strong></div>
        <div className="p-3 bg-slate-50 rounded"><span className="text-slate-500 block text-xs">Recommendation</span><strong>{snapshot.recommendation.serviceModel} / {snapshot.recommendation.deploymentModel}</strong></div>
      </div>
      <table className="w-full text-sm text-left border-collapse">
        <thead>
          <tr className="border-b bg-slate-50">
            <th className="py-2 px-3">Option</th>
            <th className="py-2 px-3 text-right">Compute</th>
            <th className="py-2 px-3 text-right">Storage</th>
            <th className="py-2 px-3 text-right">Transfer</th>
            <th className="py-2 px-3 text-right">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {Object.values(snapshot.costs).map((c, i) => (
            <tr key={i}>
              <td className="py-2 px-3 font-medium">{c.label}</td>
              <td className="py-2 px-3 text-right">Rs. {c.compute.toLocaleString("en-IN")}</td>
              <td className="py-2 px-3 text-right">Rs. {c.storage.toLocaleString("en-IN")}</td>
              <td className="py-2 px-3 text-right">Rs. {c.transfer.toLocaleString("en-IN")}</td>
              <td className="py-2 px-3 text-right font-bold">Rs. {c.total.toLocaleString("en-IN")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
