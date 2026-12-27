import React, { useState } from "react";
import { todayStr, formatMoney } from "../utils/format.js";

export function SalesChart({ bills, expenses, period, currency }) {
  const [hover, setHover] = useState(null);
  const count = period === "7d" ? 7 : 10;
  const pts = [];
  for (let i = count - 1; i >= 0; i--) {
    const ds = todayStr(-i);
    const lbl = period === "7d"
      ? new Date(ds + "T00:00:00").toLocaleDateString("en-US", { weekday: "short" })
      : ds.slice(8);
    const sales = bills.filter(b => b.date === ds).reduce((s, b) => s + (Number(b.total) || 0), 0);
    const exp = expenses.filter(e => e.date === ds).reduce((s, e) => s + (Number(e.amount) || 0), 0);
    pts.push({ ds, lbl, sales, exp });
  }
  const maxV = Math.max(1500, ...pts.map(p => Math.max(p.sales, p.exp)));
  const w = 540, h = 195, padL = 38, padR = 10, padT = 16, padB = 28;
  const cw = w - padL - padR, ch = h - padT - padB, step = cw / pts.length;
  const bw = Math.min(28, step * 0.44), subW = Math.max(8, bw * 0.44);

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", display: "block" }}>
        <defs>
          <linearGradient id="blueBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map(g => {
          const y = padT + ch - (ch * g) / 3;
          const val = Math.round((maxV * g) / 3);
          return (
            <g key={g}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(148,163,184,0.22)" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">
                {val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : val}
              </text>
            </g>
          );
        })}
        {pts.map((p, idx) => {
          const cx = padL + idx * step + step / 2;
          const sh = p.sales > 0 ? Math.max(10, (p.sales / maxV) * ch) : 0;
          const eh = p.exp > 0 ? Math.max(6, (p.exp / maxV) * ch) : 0;
          const bgH = ch * 0.72;
          return (
            <g key={p.ds} onMouseEnter={() => setHover(p)} onMouseLeave={() => setHover(null)}>
              <rect x={cx - bw / 2} y={padT + ch - bgH} width={bw} height={bgH} rx="8" fill="#edf3fa" opacity="0.72" />
              {sh > 0 && <rect x={cx - subW - 2} y={padT + ch - sh} width={subW} height={sh} rx="6" fill="url(#blueBarGrad)" />}
              {eh > 0 && <rect x={cx + 2} y={padT + ch - Math.min(ch, eh)} width={subW} height={Math.min(ch, eh)} rx="6" fill="#93c5fd" />}
              <text x={cx} y={h - 8} textAnchor="middle" fontSize="10.5" fill="#64748b">{p.lbl}</text>
              <rect x={padL + idx * step} y={padT} width={step} height={ch + 20} fill="transparent" />
            </g>
          );
        })}
      </svg>
      {hover && (
        <div className="chart-tip" style={{ right: 12, top: 8 }}>
          <strong>{hover.ds}</strong><br />
          Sales: <span className="num text-blue">{formatMoney(hover.sales, currency)}</span><br />
          Expenses: <span className="num">{formatMoney(hover.exp, currency)}</span>
        </div>
      )}
    </div>
  );
}
