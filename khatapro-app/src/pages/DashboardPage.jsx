import React, { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { SalesChart } from "../components/SalesChart.jsx";
import { formatMoney, initials, monthLabel, monthStr, todayStr } from "../utils/format.js";
import { getCustomerStats, getTotalReceivable, getUdhaarCount, inPeriod } from "../utils/ledger.js";

export function DashboardPage({ state, onNavigate, onOpenWhatsApp }) {
  const [period, setPeriod] = useState("7d");
  const cur = state.settings.currency;
  const pBills = state.bills.filter(b => inPeriod(b.date, period));
  const pPays = state.payments.filter(x => inPeriod(x.date, period));
  const pExps = state.expenses.filter(e => inPeriod(e.date, period));

  const sales = pBills.reduce((s, b) => s + (Number(b.total) || 0), 0);
  const collected = pBills.reduce((s, b) => s + (Number(b.paid) || 0), 0) + pPays.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const expTotal = pExps.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const netProfit = pBills.reduce((s, b) => s + (Number(b.profit) || 0), 0) - expTotal;
  const dueTotal = getTotalReceivable(state);
  const todayCash =
    state.bills.filter(b => b.date === todayStr(0)).reduce((s, b) => s + (Number(b.paid) || 0), 0) +
    state.payments.filter(x => x.date === todayStr(0)).reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const lowCount = state.products.filter(p => p.stock <= p.lowStock).length;

  const curMonth = monthStr(0);
  const utilMonth = (state.utilityBills || []).filter(u => u.month === curMonth).reduce((s, u) => s + (Number(u.amount) || 0), 0);
  const elecMonth = (state.utilityBills || []).filter(u => u.month === curMonth && u.type === "Electricity").reduce((s, u) => s + (Number(u.amount) || 0), 0);
  const otherUtil = Math.max(0, utilMonth - elecMonth);
  const rentExp = state.expenses.filter(e => inPeriod(e.date, "monthly") && e.category === "Rent").reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const opsExp = Math.max(0, state.expenses.filter(e => inPeriod(e.date, "monthly")).reduce((s, e) => s + (Number(e.amount) || 0), 0) - rentExp);
  const pulseSum = Math.max(1, elecMonth + otherUtil + rentExp + opsExp);

  const topUdhaar = state.customers
    .map(c => ({ c, bal: getCustomerStats(state, c.id).balance }))
    .filter(x => x.bal > 0)
    .sort((a, b) => b.bal - a.bal)
    .slice(0, 5);

  const activity = [
    ...state.bills.slice(-4).map(b => ({ key: b.id, date: b.date, title: b.customerName, sub: `${b.invoiceNo} · ${b.date}`, amt: "+" + formatMoney(b.total, cur), due: b.balanceDue > 0 ? `Due ${formatMoney(b.balanceDue, cur)}` : "Paid", cls: b.balanceDue > 0 ? "due" : "" })),
    ...state.payments.slice(-3).map(x => {
      const c = state.customers.find(k => k.id === x.customerId);
      return { key: x.id, date: x.date, title: c?.name || "Customer", sub: `Payment · ${x.mode}`, amt: "+" + formatMoney(x.amount, cur), due: "Collected", cls: "" };
    })
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <div className="dash-grid">
      <div className="dash-left">
        <div className="glass hero-panel">
          <div>
            <div className="sec-head" style={{ marginBottom: 6 }}>
              <div>
                <div className="hero-amount num">{formatMoney(sales, cur)}</div>
                <div className="tiny">Sales ({period === "7d" ? "Last 7 days" : "Last 30 days"}) · Net profit: <strong className="num text-blue">{formatMoney(netProfit, cur)}</strong></div>
              </div>
              <div className="seg">
                <button type="button" className={`seg-btn ${period === "7d" ? "active" : ""}`} onClick={() => setPeriod("7d")}>7d</button>
                <button type="button" className={`seg-btn ${period === "30d" ? "active" : ""}`} onClick={() => setPeriod("30d")}>30d</button>
              </div>
            </div>
            <SalesChart bills={state.bills} expenses={state.expenses} period={period} currency={cur} />
          </div>

          <div className="hero-stats">
            <div>
              <div className="h-stat-label">Cash collected</div>
              <div className="h-stat-val num">{formatMoney(collected, cur)}</div>
              <div className="h-stat-sub">{pBills.length} bills</div>
            </div>
            <div>
              <div className="h-stat-label">Expenses</div>
              <div className="h-stat-val num">{formatMoney(expTotal, cur)}</div>
              <div className="h-stat-sub" style={{ color: "var(--text-muted)" }}>{pExps.length} entries</div>
            </div>
            <div>
              <div className="h-stat-label">Udhaar pending</div>
              <div className="h-stat-val num">{formatMoney(dueTotal, cur)}</div>
              <div className="h-stat-sub due">{getUdhaarCount(state)} customers</div>
            </div>
          </div>
        </div>

        <div className="glass">
          <div className="sec-head" style={{ marginBottom: 4 }}>
            <div>
              <h3 className="sec-title">Monthly bills &amp; expenses</h3>
              <div className="tiny">{monthLabel(curMonth)}</div>
            </div>
            <button type="button" className="btn btn-glass btn-sm" onClick={() => onNavigate("utilities")}>Utility Bills</button>
          </div>
          <div className="hero-amount num" style={{ fontSize: 25 }}>{formatMoney(elecMonth + otherUtil + rentExp + opsExp, cur)}</div>
          <div className="pulse-bar">
            <div className="pulse-seg" style={{ width: `${(elecMonth / pulseSum) * 100}%`, background: "#1d4ed8" }} />
            <div className="pulse-seg" style={{ width: `${(otherUtil / pulseSum) * 100}%`, background: "#60a5fa" }} />
            <div className="pulse-seg" style={{ width: `${(rentExp / pulseSum) * 100}%`, background: "#93c5fd" }} />
            <div className="pulse-seg" style={{ width: `${(opsExp / pulseSum) * 100}%`, background: "#cbd5e1" }} />
          </div>
          <div className="pulse-legend">
            <div className="pl-item"><span><span className="pl-swatch" style={{ background: "#1d4ed8" }} />Electricity</span><strong className="num">{formatMoney(elecMonth, cur)}</strong></div>
            <div className="pl-item"><span><span className="pl-swatch" style={{ background: "#60a5fa" }} />Other Bills</span><strong className="num">{formatMoney(otherUtil, cur)}</strong></div>
            <div className="pl-item"><span><span className="pl-swatch" style={{ background: "#93c5fd" }} />Rent</span><strong className="num">{formatMoney(rentExp, cur)}</strong></div>
            <div className="pl-item"><span><span className="pl-swatch" style={{ background: "#cbd5e1" }} />Daily Ops</span><strong className="num">{formatMoney(opsExp, cur)}</strong></div>
          </div>
        </div>
      </div>

      <div className="dash-right">
        <div className="glass">
          <div className="shop-card-3d">
            <div className="sc-top">
              <span className="flex-gap"><img src="./icon.png" alt="" style={{ width: 22, height: 22, borderRadius: 6 }} />{state.settings.shopName}</span>
              <span>Cash today</span>
            </div>
            <div className="sc-bal num">{formatMoney(todayCash, cur)}</div>
            <div className="sc-bot">
              <span>Udhaar receivable<br /><strong className="num">{formatMoney(dueTotal, cur)}</strong></span>
              <button type="button" onClick={() => onNavigate("stock")} style={{ border: 0, background: "rgba(255,255,255,0.22)", color: "#fff", padding: "4px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
                {lowCount} low stock
              </button>
            </div>
          </div>

          <div className="qa-row">
            <button type="button" className="qa-tile" onClick={() => onNavigate("pos")}><Icon name="pos" size={16} /><span>Bill</span></button>
            <button type="button" className="qa-tile" onClick={() => onNavigate("customers")}><Icon name="wallet" size={16} /><span>Collect</span></button>
            <button type="button" className="qa-tile" onClick={() => onNavigate("utilities")}><Icon name="utilities" size={16} /><span>Utility</span></button>
            <button type="button" className="qa-tile" onClick={() => onNavigate("expenses")}><Icon name="expenses" size={16} /><span>Expense</span></button>
          </div>

          {topUdhaar.length > 0 && (
            <>
              <div className="tiny" style={{ marginTop: 14 }}>Quick WhatsApp reminder</div>
              <div className="avatar-row">
                {topUdhaar.map(({ c, bal }) => (
                  <button key={c.id} type="button" className="av-chip" onClick={() => onOpenWhatsApp(c, null, bal)} title={`${c.name} — ${formatMoney(bal, cur)}`}>
                    <div className="av-circle">{initials(c.name)}<span className="av-wa-dot"><Icon name="whatsapp" size={8} /></span></div>
                    <span className="av-name">{c.name.split(" ")[0]}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="glass">
          <div className="sec-head" style={{ marginBottom: 6 }}>
            <h3 className="sec-title">Recent activity</h3>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => onNavigate("bills")}>All</button>
          </div>
          {activity.length === 0 ? (
            <div className="empty"><strong>No activity yet</strong></div>
          ) : (
            <div className="clean-list">
              {activity.map(a => (
                <div key={a.key} className="clean-row">
                  <div className="row-left">
                    <div className={`dot-ico ${a.cls}`}>{initials(a.title)}</div>
                    <div><div className="row-title">{a.title}</div><div className="row-sub">{a.sub}</div></div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="num fw-700" style={{ fontSize: 12.5 }}>{a.amt}</div>
                    <div className={`tiny ${a.cls === "due" ? "text-danger" : ""}`}>{a.due}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
