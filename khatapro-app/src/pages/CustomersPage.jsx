import React, { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { Modal } from "../components/Modal.jsx";
import { formatMoney, todayStr, uid } from "../utils/format.js";
import { getCustomerStats, getTotalReceivable, getUdhaarCount } from "../utils/ledger.js";

export function CustomersPage({ state, onUpdateState, onToast, onOpenWhatsApp }) {
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [addModal, setAddModal] = useState(false);
  const [payCust, setPayCust] = useState(null);
  const [cName, setCName] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cNote, setCNote] = useState("");
  const [payAmt, setPayAmt] = useState("");
  const [payMode, setPayMode] = useState("Cash");
  const cur = state.settings.currency;

  const q = search.trim().toLowerCase();
  const rows = state.customers
    .map(c => ({ c, st: getCustomerStats(state, c.id) }))
    .filter(({ c, st }) => (tab === "all" || st.balance > 0) && (!q || c.name.toLowerCase().includes(q) || (c.phone || "").includes(q)))
    .sort((a, b) => b.st.balance - a.st.balance);

  function saveCustomer() {
    if (!cName.trim() || !cPhone.trim()) { onToast("Name & phone required", "err"); return; }
    const norm = cPhone.replace(/\D/g, "");
    if (norm && state.customers.some(x => (x.phone || "").replace(/\D/g, "") === norm)) {
      onToast("Phone already exists in Khata", "err"); return;
    }
    onUpdateState(prev => ({ ...prev, customers: [...prev.customers, { id: uid("cust"), name: cName.trim(), phone: cPhone.trim(), note: cNote.trim(), createdAt: todayStr(0) }] }));
    setAddModal(false); setCName(""); setCPhone(""); setCNote("");
    onToast("Customer added", "ok");
  }

  function savePayment() {
    const amt = Math.max(0, Number(payAmt) || 0);
    if (!payCust || amt <= 0) { onToast("Enter valid amount", "err"); return; }
    onUpdateState(prev => ({ ...prev, payments: [...prev.payments, { id: uid("pay"), date: todayStr(0), customerId: payCust.id, amount: amt, mode: payMode, note: "" }] }));
    setPayCust(null); setPayAmt("");
    onToast("Payment collected", "ok");
  }

  return (
    <>
      <div className="glass mb-4" style={{ padding: "14px 18px" }}>
        <div className="flex-between">
          <div className="flex-gap">
            <div className="seg">
              <button type="button" className={`seg-btn ${tab === "all" ? "active" : ""}`} onClick={() => setTab("all")}>All ({state.customers.length})</button>
              <button type="button" className={`seg-btn ${tab === "udhaar" ? "active" : ""}`} onClick={() => setTab("udhaar")}>Udhaar ({getUdhaarCount(state)})</button>
            </div>
            <span className="pill pill-red num">Pending {formatMoney(getTotalReceivable(state), cur)}</span>
          </div>
          <div className="flex-gap">
            <input className="input" style={{ maxWidth: 210 }} placeholder="Search name or phone..." value={search} onChange={e => setSearch(e.target.value)} />
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setAddModal(true)}><Icon name="plus" size={14} /> Add</button>
          </div>
        </div>
      </div>

      <div className="glass" style={{ padding: "6px 10px" }}>
        {rows.length === 0 ? <div className="empty"><strong>No customers found</strong></div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Customer</th><th>Phone</th><th className="td-r">Billed</th><th className="td-r">Paid</th><th className="td-r">Due</th><th className="td-r">Actions</th></tr></thead>
              <tbody>
                {rows.map(({ c, st }) => (
                  <tr key={c.id}>
                    <td><div className="row-title">{c.name}</div><div className="row-sub">{c.note || ""}</div></td>
                    <td className="num">{c.phone}</td>
                    <td className="td-r num">{formatMoney(st.totalBilled, cur)}</td>
                    <td className="td-r num">{formatMoney(st.totalPaid, cur)}</td>
                    <td className="td-r">{st.balance > 0 ? <span className="pill pill-red num">{formatMoney(st.balance, cur)}</span> : <span className="pill pill-blue">Clear</span>}</td>
                    <td className="td-r">
                      <div className="actions">
                        {st.balance > 0 && <button type="button" className="btn btn-wa-soft btn-sm" onClick={() => onOpenWhatsApp(c, null, st.balance)}><Icon name="whatsapp" size={13} /> WA</button>}
                        {st.balance > 0 && <button type="button" className="btn btn-soft btn-sm" onClick={() => { setPayCust(c); setPayAmt(String(st.balance)); }}>Collect</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {addModal && (
        <Modal title="Add Customer" onClose={() => setAddModal(false)} footer={<><button type="button" className="btn btn-glass" onClick={() => setAddModal(false)}>Cancel</button><button type="button" className="btn btn-primary" onClick={saveCustomer}>Save</button></>}>
          <div className="stack">
            <div className="field"><label>Name *</label><input className="input" value={cName} onChange={e => setCName(e.target.value)} /></div>
            <div className="field"><label>Phone *</label><input className="input num" type="tel" value={cPhone} onChange={e => setCPhone(e.target.value)} placeholder="03xx-xxxxxxx" /></div>
            <div className="field"><label>Note</label><input className="input" value={cNote} onChange={e => setCNote(e.target.value)} /></div>
          </div>
        </Modal>
      )}

      {payCust && (
        <Modal title={`Collect · ${payCust.name}`} onClose={() => setPayCust(null)} footer={<><button type="button" className="btn btn-glass" onClick={() => setPayCust(null)}>Cancel</button><button type="button" className="btn btn-primary" onClick={savePayment}>Save Payment</button></>}>
          <div className="stack">
            <div className="field"><label>Amount ({cur}) *</label><input className="input num" type="number" min="1" value={payAmt} onChange={e => setPayAmt(e.target.value)} /></div>
            <div className="field"><label>Mode</label><select className="select" value={payMode} onChange={e => setPayMode(e.target.value)}><option>Cash</option><option>EasyPaisa</option><option>JazzCash</option><option>Bank</option></select></div>
          </div>
        </Modal>
      )}
    </>
  );
}
