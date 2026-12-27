import React, { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { Modal } from "../components/Modal.jsx";
import { formatMoney, uid } from "../utils/format.js";
import { getTotalPayable } from "../utils/ledger.js";

export function SuppliersPage({ state, getCatName, onUpdateState, onToast }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [catId, setCatId] = useState(state.categories[0]?.id || "");
  const [payable, setPayable] = useState(0);
  const cur = state.settings.currency;

  function save() {
    if (!name.trim()) return;
    onUpdateState(prev => ({ ...prev, suppliers: [...prev.suppliers, { id: uid("sup"), name: name.trim(), phone: phone.trim() || "—", categoryId: catId || prev.categories[0]?.id, payable: Math.max(0, Number(payable) || 0), note: "" }] }));
    setOpen(false); setName(""); setPhone(""); setPayable(0);
    onToast("Supplier added", "ok");
  }

  return (
    <>
      <div className="glass mb-4" style={{ padding: "14px 18px" }}>
        <div className="flex-between">
          <span className="pill pill-red num">Total Payable {formatMoney(getTotalPayable(state), cur)}</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Icon name="plus" size={14} /> Add Supplier</button>
        </div>
      </div>
      <div className="glass" style={{ padding: "6px 10px" }}>
        {state.suppliers.length === 0 ? <div className="empty"><strong>No suppliers yet</strong></div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Provider</th><th>Category</th><th>Phone</th><th className="td-r">Payable</th></tr></thead>
              <tbody>{state.suppliers.map(s => <tr key={s.id}><td className="row-title">{s.name}</td><td><span className="pill pill-blue">{getCatName(s.categoryId)}</span></td><td className="num">{s.phone}</td><td className="td-r num fw-700">{formatMoney(s.payable, cur)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </div>
      {open && (
        <Modal title="Add Supplier" onClose={() => setOpen(false)} footer={<><button type="button" className="btn btn-glass" onClick={() => setOpen(false)}>Cancel</button><button type="button" className="btn btn-primary" onClick={save}>Save</button></>}>
          <div className="stack">
            <div className="field"><label>Name *</label><input className="input" value={name} onChange={e => setName(e.target.value)} /></div>
            <div className="form-row">
              <div className="field"><label>Phone</label><input className="input num" value={phone} onChange={e => setPhone(e.target.value)} /></div>
              <div className="field"><label>Category</label><select className="select" value={catId} onChange={e => setCatId(e.target.value)}>{state.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            </div>
            <div className="field"><label>Opening Payable</label><input className="input num" type="number" value={payable} onChange={e => setPayable(e.target.value)} /></div>
          </div>
        </Modal>
      )}
    </>
  );
}
