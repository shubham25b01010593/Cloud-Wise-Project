"use client";

export function ElasticityChart({ hourly, fixedPeakInstances, capacity }) {
  const maxRps = Math.max(...hourly.map((h) => h.rps), fixedPeakInstances * capacity, 1);
  const w = 680;
  const h = 210;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const getX = (i) => padL + (i / 23) * plotW;
  const getY = (val) => padT + plotH - (val / maxRps) * plotH;

  const rpsPoints = hourly.map((d, i) => `${getX(i)},${getY(d.rps)}`).join(" ");
  const safeCapPoints = hourly
    .map((d, i) => `${getX(i)},${getY(d.activeInstances * capacity * 0.7)}`)
    .join(" ");
  const fixedY = getY(fixedPeakInstances * capacity * 0.7);

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
        {[0, 0.5, 1].map((t, idx) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3,3" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">
                {Math.round(maxRps * t)}
              </text>
            </g>
          );
        })}

        {/* Fixed Peak Capacity Reference Line */}
        <line x1={padL} y1={fixedY} x2={w - padR} y2={fixedY} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5,4" />

        {/* Elastic Safe Capacity Line (70% target util) */}
        <polyline fill="none" stroke="#10b981" strokeWidth="2.5" points={safeCapPoints} />

        {/* Incoming Traffic Curve */}
        <polyline fill="none" stroke="#0284c7" strokeWidth="2.5" points={rpsPoints} />

        {/* Data points + SLA Breach highlights */}
        {hourly.map((d, i) => {
          const cx = getX(i);
          const cy = getY(d.rps);
          return (
            <g key={i}>
              {d.isSlaBreach && (
                <circle cx={cx} cy={cy} r="6" fill="#f43f5e" fillOpacity="0.3" stroke="#f43f5e" strokeWidth="1.5" />
              )}
              <circle cx={cx} cy={cy} r="3" fill={d.isSlaBreach ? "#e11d48" : "#0284c7"}>
                <title>{`${d.hour} | Traffic: ${d.rps} req/s | Active VMs: ${d.activeInstances} (Needed: ${d.neededInstances})${d.isSlaBreach ? " [SLA BREACH]" : ""}`}</title>
              </circle>
              {i % 3 === 0 && (
                <text x={cx} y={h - 8} textAnchor="middle" fontSize="10" fill="#64748b">
                  {d.hour}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div style={{ display: "flex", gap: "16px", fontSize: "12px", marginTop: "8px", flexWrap: "wrap", color: "#475569" }}>
        <span><strong style={{ color: "#0284c7" }}>●</strong> Incoming Traffic (req/s)</span>
        <span><strong style={{ color: "#10b981" }}>―</strong> Elastic Safe Capacity (70% Util, 1h Delay)</span>
        <span><strong style={{ color: "#94a3b8" }}>- -</strong> Fixed Peak Capacity</span>
        <span><strong style={{ color: "#e11d48" }}>◉</strong> SLA Breach Hour</span>
      </div>
    </div>
  );
}

export function BreakEvenChart({ upfrontCapex, monthlyRunning, cheapestCloudMonthly, breakEvenMonth }) {
  const months = Array.from({ length: 36 }, (_, i) => i + 1);
  const maxCost = Math.max(
    upfrontCapex + monthlyRunning * 36,
    cheapestCloudMonthly * 36,
    1
  );
  const w = 680;
  const h = 200;
  const padL = 56;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const getX = (m) => padL + ((m - 1) / 35) * plotW;
  const getY = (val) => padT + plotH - (val / maxCost) * plotH;

  const onPremPts = months.map((m) => `${getX(m)},${getY(upfrontCapex + monthlyRunning * m)}`).join(" ");
  const cloudPts = months.map((m) => `${getX(m)},${getY(cheapestCloudMonthly * m)}`).join(" ");

  return (
    <div style={{ width: "100%", overflowX: "auto", marginTop: "12px" }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
        {[0, 0.5, 1].map((t, idx) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3,3" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">
                Rs. {Math.round((maxCost * t) / 1000)}k
              </text>
            </g>
          );
        })}

        <polyline fill="none" stroke="#f59e0b" strokeWidth="2.5" points={onPremPts} />
        <polyline fill="none" stroke="#0284c7" strokeWidth="2.5" points={cloudPts} />

        {breakEvenMonth && breakEvenMonth <= 36 && (
          <g>
            <circle
              cx={getX(breakEvenMonth)}
              cy={getY(cheapestCloudMonthly * breakEvenMonth)}
              r="5"
              fill="#10b981"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <text
              x={getX(breakEvenMonth)}
              y={getY(cheapestCloudMonthly * breakEvenMonth) - 10}
              textAnchor="middle"
              fontSize="10"
              fontWeight="bold"
              fill="#047857"
            >
              Break-even: Mo {breakEvenMonth}
            </text>
          </g>
        )}

        {[1, 6, 12, 18, 24, 30, 36].map((m) => (
          <text key={m} x={getX(m)} y={h - 8} textAnchor="middle" fontSize="10" fill="#64748b">
            Mo {m}
          </text>
        ))}
      </svg>
      <div style={{ display: "flex", gap: "16px", fontSize: "12px", marginTop: "8px", color: "#475569" }}>
        <span><strong style={{ color: "#f59e0b" }}>―</strong> On-Premise Cumulative Cost (CapEx + OpEx)</span>
        <span><strong style={{ color: "#0284c7" }}>―</strong> Cheapest Cloud Cumulative Cost</span>
      </div>
    </div>
  );
}
