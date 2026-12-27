import React, { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { Modal } from "../components/Modal.jsx";
import { EXP_CATS } from "../data/constants.js";
import { formatMoney, todayStr, uid } from "../utils/format.js";
import { inPeriod } from "../utils/ledger.js";

export function ExpensesPage({ state, onUpdateState, onToast }) {
  const [period, setPeriod] = useState("all");
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState(EXP_CATS[0]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const cur = state.settings.currency;

  const list = state.expenses.filter(e => inPeriod(e.date, period)).sort((a, b) => b.date.localeCompare(a.date));

  function save() {
    const amt = Math.max(0, Number(amount) || 0);
    if (amt <= 0) return;
    onUpdateState(prev => ({ ...prev, expenses: [...prev.expenses, { id: uid("ex"), date: todayStr(0), category: cat, amount: amt, mode: "Cash", note: note.trim() }] }));
    setOpen(false); setAmount(""); setNote(""); onToast("Expense saved", "ok");
  }

  return (
    <>
      <div className="glass mb-4" style={{ padding: "14px 18px" }}>
        <div className="flex-between">
          <div className="seg">
            {["all", "daily", "weekly", "monthly"].map(p => <button key={p} type="button" className={`seg-btn ${period === p ? "active" : ""}`} onClick={() => setPeriod(p)}>{p[0].toUpperCase() + p.slice(1)}</button>)}
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Icon name="plus" size={14} /> Add Expense</button>
        </div>
      </div>
      <div className="glass" style={{ padding: "6px 10px" }}>
        {list.length === 0 ? <div className="empty"><strong>No expenses recorded</strong></div> : (
          <div className="table-wrap"><table><thead><tr><th>Date</th><th>Category</th><th>Note</th><th className="td-r">Amount</th></tr></thead>
          <tbody>{list.map(e => <tr key={e.id}><td className="num">{e.date}</td><td><span className="pill pill-slate">{e.category}</span></td><td>{e.note || "—"}</td><td className="td-r num fw-700">{formatMoney(e.amount, cur)}</td></tr>)}</tbody></table></div>
        )}
      </div>
      {open && (
        <Modal title="Add Expense" onClose={() => setOpen(false)} footer={<><button type="button" className="btn btn-glass" onClick={() => setOpen(false)}>Cancel</button><button type="button" className="btn btn-primary" onClick={save}>Save</button></>}>
          <div className="stack">
            <div className="field"><label>Category</label><select className="select" value={cat} onChange={e => setCat(e.target.value)}>{EXP_CATS.map(c => <option key={c}>{c}</option>)}</select></div>
            <div className="field"><label>Amount ({cur}) *</label><input className="input num" type="number" value={amount} onChange={e => setAmount(e.target.value)} /></div>
            <div className="field"><label>Note</label><input className="input" value={note} onChange={e => setNote(e.target.value)} /></div>
          </div>
        </Modal>
      )}
    </>
  );
}
