import React, { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { Modal } from "../components/Modal.jsx";
import { UTIL_TYPES } from "../data/constants.js";
import { formatMoney, monthLabel, monthStr, todayStr, uid } from "../utils/format.js";
import { parseUtilityBillText } from "../utils/whatsapp.js";

export function UtilitiesPage({ state, onUpdateState, onToast }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("Electricity");
  const [month, setMonth] = useState(monthStr(0));
  const [units, setUnits] = useState("");
  const [rate, setRate] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(todayStr(7));
  const [status, setStatus] = useState("Unpaid");
  const [note, setNote] = useState("");
  const [rawText, setRawText] = useState("");
  const [imageData, setImageData] = useState("");
  const cur = state.settings.currency;

  const list = [...(state.utilityBills || [])].sort((a, b) => (b.month || "").localeCompare(a.month || ""));

  function onImage(e) {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        const sc = img.width > 720 ? 720 / img.width : 1;
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        setImageData(c.toDataURL("image/jpeg", 0.68));
      };
      img.src = String(ev.target.result);
    };
    r.readAsDataURL(f);
  }

  function autoFill() {
    const p = parseUtilityBillText(rawText);
    if (p.units) setUnits(String(p.units));
    if (p.amount) setAmount(String(p.amount));
    if (p.dueDate) setDueDate(p.dueDate);
    onToast(Object.keys(p).length ? "Auto-filled from bill text" : "No units/amount found", Object.keys(p).length ? "ok" : "err");
  }

  function save() {
    const amt = Math.max(0, Number(amount) || 0);
    if (amt <= 0) { onToast("Enter bill amount", "err"); return; }
    onUpdateState(prev => ({
      ...prev,
      utilityBills: [...(prev.utilityBills || []), { id: uid("ub"), type, month, units: Number(units) || 0, rate: Number(rate) || 0, amount: amt, dueDate, status, note, imageData }]
    }));
    setOpen(false); setUnits(""); setRate(""); setAmount(""); setNote(""); setRawText(""); setImageData("");
    onToast("Utility bill saved", "ok");
  }

  function toggleStatus(id) {
    onUpdateState(prev => ({
      ...prev,
      utilityBills: (prev.utilityBills || []).map(u => u.id === id ? { ...u, status: u.status === "Paid" ? "Unpaid" : "Paid" } : u)
    }));
  }

  return (
    <>
      <div className="glass mb-4" style={{ padding: "14px 18px" }}>
        <div className="flex-between">
          <div className="sec-title">Utility Bills (Electricity, Gas, Water, Rent)</div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Icon name="plus" size={14} /> Add Utility Bill</button>
        </div>
      </div>

      <div className="glass" style={{ padding: "6px 10px" }}>
        {list.length === 0 ? <div className="empty"><strong>No utility bills added</strong>Track monthly units, amounts &amp; bill photos.</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Bill</th><th>Month</th><th className="td-r">Units</th><th className="td-r">Amount</th><th>Due</th><th>Status</th></tr></thead>
              <tbody>
                {list.map(u => (
                  <tr key={u.id}>
                    <td><div className="row-title">{u.type}</div><div className="row-sub">{u.note}</div></td>
                    <td>{monthLabel(u.month)}</td>
                    <td className="td-r num">{u.units ? `${u.units} kWh` : "—"}</td>
                    <td className="td-r num fw-700">{formatMoney(u.amount, cur)}</td>
                    <td className="num text-muted">{u.dueDate}</td>
                    <td><button type="button" className={`pill ${u.status === "Paid" ? "pill-blue" : "pill-red"}`} style={{ border: 0, cursor: "pointer" }} onClick={() => toggleStatus(u.id)}>{u.status}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && (
        <Modal title="Add Utility Bill" onClose={() => setOpen(false)} footer={<><button type="button" className="btn btn-glass" onClick={() => setOpen(false)}>Cancel</button><button type="button" className="btn btn-primary" onClick={save}>Save</button></>}>
          <div className="stack">
            <div className="form-row">
              <div className="field"><label>Type</label><select className="select" value={type} onChange={e => setType(e.target.value)}>{UTIL_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
              <div className="field"><label>Month</label><input className="input" type="month" value={month} onChange={e => setMonth(e.target.value)} /></div>
            </div>
            <div className="form-row-3">
              <div className="field"><label>Units (kWh)</label><input className="input num" type="number" value={units} onChange={e => { setUnits(e.target.value); if (Number(e.target.value) && Number(rate)) setAmount(String(Math.round(Number(e.target.value) * Number(rate)))); }} /></div>
              <div className="field"><label>Rate / Unit</label><input className="input num" type="number" value={rate} onChange={e => { setRate(e.target.value); if (Number(units) && Number(e.target.value)) setAmount(String(Math.round(Number(units) * Number(e.target.value)))); }} /></div>
              <div className="field"><label>Amount *</label><input className="input num" type="number" value={amount} onChange={e => setAmount(e.target.value)} /></div>
            </div>
            <div className="form-row">
              <div className="field"><label>Due Date</label><input className="input" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} /></div>
              <div className="field"><label>Status</label><select className="select" value={status} onChange={e => setStatus(e.target.value)}><option>Unpaid</option><option>Paid</option></select></div>
            </div>
            <label className="img-drop">
              <span className="tiny text-blue">Attach bill photo (stored offline)</span>
              <input type="file" accept="image/*" style={{ display: "none" }} onChange={onImage} />
              {imageData && <img src={imageData} alt="Bill" className="img-preview" />}
            </label>
            <div className="flex-gap">
              <input className="input" style={{ flex: 1 }} placeholder="Paste bill text (Google Lens / SMS)..." value={rawText} onChange={e => setRawText(e.target.value)} />
              <button type="button" className="btn btn-soft btn-sm" onClick={autoFill}>Auto-Fill</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
