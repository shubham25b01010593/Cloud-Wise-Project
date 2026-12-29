import { SYSTEM_PARAMETERS } from "@/config/cloudConfig";

export default function HowWeDecidePage() {
  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl border border-slate-200 shadow-sm space-y-6">
      <h1 className="text-2xl font-bold">How We Decide: Recommendation & Formula Rules</h1>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-sky-700">1. Deployment Model Rules</h2>
        <ul className="list-disc pl-5 text-sm space-y-1 text-slate-700">
          <li><strong>Hybrid Cloud:</strong> Data must stay on campus = Yes AND peak traffic &gt; 250 req/s.</li>
          <li><strong>Private Cloud:</strong> Data must stay on campus = Yes and peak traffic &le; 250 req/s.</li>
          <li><strong>Public Cloud:</strong> Data has no campus residency restriction.</li>
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-sky-700">2. Service Model Rules</h2>
        <ul className="list-disc pl-5 text-sm space-y-1 text-slate-700">
          <li><strong>IaaS:</strong> Mandatory when OS-level control = Yes.</li>
          <li><strong>SaaS:</strong> Selected when OS control = No, users &le; 50, and Rs. 150/user/month is cheapest.</li>
          <li><strong>PaaS:</strong> Default choice when OS control = No (auto-scales at Rs. 6/hr, 150 req/s).</li>
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-sky-700">3. System Parameters</h2>
        <div className="bg-slate-50 p-4 rounded-lg text-sm font-mono border">
          <div>Target Utilisation = {SYSTEM_PARAMETERS.TARGET_UTILISATION * 100}%</div>
          <div>Minimum Instances = {SYSTEM_PARAMETERS.MIN_INSTANCES}</div>
          <div>Scale-up Delay = {SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS} hour</div>
        </div>
      </section>
    </div>
  );
}
