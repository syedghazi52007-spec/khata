import React, { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { Modal } from "../components/Modal.jsx";
import { formatMoney, productMatches, uid } from "../utils/format.js";

export function StockPage({ state, getCatName, getSupName, onUpdateState, onToast, onOpenNewItemModal }) {
  const [cat, setCat] = useState("all");
  const [search, setSearch] = useState("");
  const [catModal, setCatModal] = useState(false);
  const [newCat, setNewCat] = useState("");
  const cur = state.settings.currency;

  const list = state.products.filter(p => (cat === "all" || p.categoryId === cat) && productMatches(p, search, getCatName));
  const costVal = state.products.reduce((s, p) => s + (Number(p.buyPrice) || 0) * Math.max(0, Number(p.stock) || 0), 0);
  const saleVal = state.products.reduce((s, p) => s + (Number(p.sellPrice) || 0) * Math.max(0, Number(p.stock) || 0), 0);

  function addCat() {
    if (!newCat.trim()) return;
    onUpdateState(prev => ({ ...prev, categories: [...prev.categories, { id: uid("cat"), name: newCat.trim() }] }));
    setNewCat(""); onToast("Category added", "ok");
  }

  return (
    <>
      <div className="kpi-strip">
        <div className="kpi-lite"><div className="tiny">Stock cost</div><div className="kpi-lite-val num">{formatMoney(costVal, cur)}</div></div>
        <div className="kpi-lite"><div className="tiny">Sale value</div><div className="kpi-lite-val num text-blue">{formatMoney(saleVal, cur)}</div></div>
        <div className="kpi-lite"><div className="tiny">Low stock items</div><div className="kpi-lite-val num">{state.products.filter(p => p.stock <= p.lowStock).length}</div></div>
      </div>

      <div className="glass mb-4" style={{ padding: "14px 18px" }}>
        <div className="flex-between">
          <div className="chips">
            <button type="button" className={`chip ${cat === "all" ? "active" : ""}`} onClick={() => setCat("all")}>All</button>
            {state.categories.map(c => <button key={c.id} type="button" className={`chip ${cat === c.id ? "active" : ""}`} onClick={() => setCat(c.id)}>{c.name}</button>)}
          </div>
          <div className="flex-gap">
            <input className="input" style={{ maxWidth: 200 }} placeholder="Search EN / اردو..." value={search} onChange={e => setSearch(e.target.value)} />
            <button type="button" className="btn btn-glass btn-sm" onClick={() => setCatModal(true)}>Categories</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenNewItemModal()}><Icon name="plus" size={14} /> Add Item</button>
          </div>
        </div>
      </div>

      <div className="glass" style={{ padding: "6px 10px" }}>
        {list.length === 0 ? <div className="empty"><strong>No stock items yet</strong>Click Add Item to start your inventory.</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Item</th><th>Category</th><th>Supplier</th><th className="td-r">Buy</th><th className="td-r">Sell</th><th className="td-r">Qty</th></tr></thead>
              <tbody>
                {list.map(p => (
                  <tr key={p.id}>
                    <td><div className="row-title">{p.name}</div>{p.nameUr && <div className="row-sub" dir="rtl" style={{ textAlign: "left" }}>{p.nameUr}</div>}</td>
                    <td><span className="pill pill-blue">{getCatName(p.categoryId)}</span></td>
                    <td className="text-muted">{getSupName(p.supplierId)}</td>
                    <td className="td-r num">{formatMoney(p.buyPrice, cur)}</td>
                    <td className="td-r num fw-700">{formatMoney(p.sellPrice, cur)}</td>
                    <td className="td-r"><span className={`pill ${p.stock <= p.lowStock ? "pill-red" : "pill-slate"} num`}>{p.stock} {p.unit}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {catModal && (
        <Modal title="Categories" onClose={() => setCatModal(false)} footer={<button type="button" className="btn btn-glass" onClick={() => setCatModal(false)}>Done</button>}>
          <div className="flex-gap mb-3">
            <input className="input" style={{ flex: 1 }} placeholder="New category" value={newCat} onChange={e => setNewCat(e.target.value)} />
            <button type="button" className="btn btn-primary btn-sm" onClick={addCat}>Add</button>
          </div>
          <div className="clean-list">
            {state.categories.map(c => <div key={c.id} className="clean-row"><strong>{c.name}</strong></div>)}
          </div>
        </Modal>
      )}
    </>
  );
}
