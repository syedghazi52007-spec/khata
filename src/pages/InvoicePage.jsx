import React, { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { formatMoney, productLabel, productMatches, todayStr, uid } from "../utils/format.js";
import { getCustomerStats } from "../utils/ledger.js";

export function InvoicePage({ state, getCatName, onUpdateState, onToast, onOpenNewItemModal, onOpenReceipt }) {
  const [search, setSearch] = useState("");
  const [selId, setSelId] = useState("");
  const [qty, setQty] = useState(1);
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [discount, setDiscount] = useState(0);
  const [paid, setPaid] = useState("");
  const [mode, setMode] = useState("Cash");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayStr(0));

  const cur = state.settings.currency;
  const filtered = state.products.filter(p => productMatches(p, search, getCatName));
  const activeSelId = selId && filtered.some(p => p.id === selId) ? selId : (filtered[0]?.id || "");
  const activeProd = state.products.find(p => p.id === activeSelId);

  const subtotal = cart.reduce((s, i) => s + i.sellPrice * i.qty, 0);
  const discNum = Math.max(0, Math.min(subtotal, Number(discount) || 0));
  const total = Math.max(0, subtotal - discNum);
  const paidNum = paid === "" ? total : Math.max(0, Number(paid) || 0);
  const due = Math.max(0, total - paidNum);

  const phoneNorm = newPhone.replace(/\D/g, "");
  const matchedCust = (!customerId && phoneNorm.length >= 7)
    ? state.customers.find(c => (c.phone || "").replace(/\D/g, "") === phoneNorm)
    : null;

  function addItem(targetId) {
    const id = targetId || activeSelId;
    const p = state.products.find(x => x.id === id);
    if (!p) { onToast("Select an item first", "err"); return; }
    const q = Number(qty) > 0 ? Number(qty) : 1;
    const ex = cart.find(x => x.productId === p.id);
    const nextQty = (ex ? ex.qty : 0) + q;
    if (p.stock <= 0 || nextQty > p.stock) onToast(`Low stock warning: only ${p.stock} ${p.unit} left`, "err");
    setCart(ex
      ? cart.map(x => x.productId === p.id ? { ...x, qty: nextQty } : x)
      : [...cart, { productId: p.id, name: productLabel(p), unit: p.unit, qty: q, buyPrice: p.buyPrice, sellPrice: p.sellPrice }]
    );
    setQty(1);
    setSearch("");
    onToast(`Added ${p.name}`, "ok");
  }

  function changeQty(id, delta) {
    setCart(prev => prev.map(i => i.productId === id ? { ...i, qty: i.qty + delta } : i).filter(i => i.qty > 0));
  }

  function saveBill() {
    if (!cart.length) { onToast("Add at least 1 item", "err"); return; }
    let cId = customerId, cName = "Walk-in", cPhone = "";
    const nextCustomers = [...state.customers];

    if (cId) {
      const c = nextCustomers.find(x => x.id === cId);
      if (c) { cName = c.name; cPhone = c.phone; }
    } else if (newName.trim() || newPhone.trim()) {
      if (matchedCust) {
        cId = matchedCust.id; cName = matchedCust.name; cPhone = matchedCust.phone;
      } else {
        cId = uid("cust"); cName = newName.trim() || "Customer"; cPhone = newPhone.trim() || "No Number";
        nextCustomers.push({ id: cId, name: cName, phone: cPhone, note: "", createdAt: date });
      }
    }

    if (due > 0 && !cId) { onToast("Enter customer Name & Phone for Udhaar", "err"); return; }

    const profit = cart.reduce((s, i) => s + (i.sellPrice - i.buyPrice) * i.qty, 0) - discNum;
    const nextProducts = state.products.map(p => {
      const line = cart.find(i => i.productId === p.id);
      return line ? { ...p, stock: Math.max(0, (Number(p.stock) || 0) - line.qty) } : p;
    });

    const bill = {
      id: uid("b"),
      invoiceNo: `${state.settings.invoicePrefix}-${state.settings.nextInvoiceNo}`,
      date, customerId: cId || "", customerName: cName, customerPhone: cPhone,
      items: cart, subtotal, discount: discNum, total, paid: paidNum, balanceDue: due,
      profit, paymentMode: due === total ? "Udhaar" : mode, note: note.trim()
    };

    onUpdateState(prev => ({
      ...prev,
      settings: { ...prev.settings, nextInvoiceNo: prev.settings.nextInvoiceNo + 1 },
      customers: nextCustomers,
      products: nextProducts,
      bills: [...prev.bills, bill]
    }));

    setCart([]); setCustomerId(""); setNewName(""); setNewPhone(""); setDiscount(0); setPaid(""); setNote("");
    onToast(`Saved ${bill.invoiceNo}`, "ok");
    onOpenReceipt(bill);
  }

  return (
    <div className="pos-grid">
      <div className="glass">
        <div className="flex-between mb-4" style={{ paddingBottom: 14, borderBottom: "1px solid var(--line)" }}>
          <div className="flex-gap">
            <img src="./icon.png" alt="Logo" style={{ width: 40, height: 40, borderRadius: 11 }} />
            <div>
              <div className="sec-title" style={{ fontSize: 17 }}>{state.settings.shopName}</div>
              <div className="tiny">Invoice {state.settings.invoicePrefix}-{state.settings.nextInvoiceNo}</div>
            </div>
          </div>
          <input className="input" type="date" style={{ maxWidth: 160 }} value={date} onChange={e => setDate(e.target.value)} />
        </div>

        <div style={{ background: "var(--blue-wash)", border: "1px solid rgba(37,99,235,0.16)", borderRadius: 16, padding: 14, marginBottom: 16 }}>
          <div className="flex-between mb-3">
            <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--blue-deep)" }}>Search &amp; Select Item (English / اردو)</span>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => onOpenNewItemModal(newId => setSelId(newId))}>
              <Icon name="plus" size={13} /> Add New Item
            </button>
          </div>
          <div className="field mb-3">
            <input className="input" placeholder="Type English or Urdu name (e.g. Sugar or چینی)..." value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addItem(); } }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 96px auto", gap: 8, alignItems: "end" }}>
            <div className="field">
              <label>Matching Items ({filtered.length})</label>
              <select className="select" value={activeSelId} onChange={e => setSelId(e.target.value)}>
                <option value="">— Choose item —</option>
                {filtered.map(p => (
                  <option key={p.id} value={p.id}>{productLabel(p)} — {formatMoney(p.sellPrice, cur)}/{p.unit} (Stock: {p.stock})</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Qty{activeProd ? ` (${activeProd.unit})` : ""}</label>
              <input className="input num" type="number" min="0.1" step="any" value={qty} onChange={e => setQty(e.target.value)} />
            </div>
            <button type="button" className="btn btn-primary" onClick={() => addItem()}>Add</button>
          </div>
        </div>

        <div className="flex-between mb-3">
          <h3 className="sec-title">Invoice Items ({cart.length})</h3>
          {cart.length > 0 && <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => setCart([])}>Clear</button>}
        </div>

        {cart.length === 0 ? (
          <div className="empty" style={{ border: "1px dashed var(--line-strong)", borderRadius: 14 }}><strong>No items added yet</strong>Search or choose an item above.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Item</th><th className="td-r">Rate</th><th style={{ textAlign: "center" }}>Qty</th><th className="td-r">Total</th><th className="td-r"></th></tr></thead>
              <tbody>
                {cart.map(i => (
                  <tr key={i.productId}>
                    <td><div className="row-title">{i.name}</div><div className="row-sub">{i.unit}</div></td>
                    <td className="td-r num">{formatMoney(i.sellPrice, cur)}</td>
                    <td style={{ textAlign: "center" }}>
                      <div className="qty-box">
                        <button type="button" onClick={() => changeQty(i.productId, -1)}>−</button>
                        <span className="num">{i.qty}</span>
                        <button type="button" onClick={() => changeQty(i.productId, 1)}>+</button>
                      </div>
                    </td>
                    <td className="td-r num fw-700">{formatMoney(i.sellPrice * i.qty, cur)}</td>
                    <td className="td-r"><button type="button" className="btn-icon" onClick={() => setCart(cart.filter(x => x.productId !== i.productId))}><Icon name="trash" size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="glass">
        <h3 className="sec-title mb-3">Customer &amp; Payment</h3>
        <div className="stack">
          <div className="field">
            <label>Customer</label>
            <select className="select" value={customerId} onChange={e => setCustomerId(e.target.value)}>
              <option value="">+ New / Walk-in Customer</option>
              {state.customers.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
              ))}
            </select>
          </div>

          {!customerId ? (
            <>
              <div className="form-row">
                <div className="field"><label>Name</label><input className="input" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Customer name" /></div>
                <div className="field"><label>Phone</label><input className="input num" type="tel" value={newPhone} onChange={e => setNewPhone(e.target.value)} placeholder="03xx-xxxxxxx" /></div>
              </div>
              <div className="tiny text-blue">{matchedCust ? `Matches existing: ${matchedCust.name}` : "Auto-saves to Customers & Khata when bill is saved."}</div>
            </>
          ) : (
            <div className="tiny text-blue">Current Khata Due: {formatMoney(getCustomerStats(state, customerId).balance, cur)}</div>
          )}

          <div className="form-row">
            <div className="field"><label>Discount ({cur})</label><input className="input num" type="number" min="0" value={discount} onChange={e => setDiscount(e.target.value)} /></div>
            <div className="field"><label>Mode</label>
              <select className="select" value={mode} onChange={e => setMode(e.target.value)}>
                <option>Cash</option><option>Udhaar</option><option>EasyPaisa</option><option>JazzCash</option><option>Bank</option>
              </select>
            </div>
          </div>

          <div className="field"><label>Paid Now (blank = full paid, 0 = Udhaar)</label><input className="input num" type="number" min="0" placeholder={String(total)} value={paid} onChange={e => setPaid(e.target.value)} /></div>
          <div className="field"><label>Note</label><input className="input" value={note} onChange={e => setNote(e.target.value)} placeholder="Optional" /></div>

          <div style={{ background: "var(--glass-soft)", borderRadius: 14, padding: "12px 14px" }}>
            <div className="sum-line"><span>Subtotal</span><span className="num">{formatMoney(subtotal, cur)}</span></div>
            <div className="sum-line"><span>Discount</span><span className="num">− {formatMoney(discNum, cur)}</span></div>
            <div className="sum-line total"><span>Net Total</span><span className="num">{formatMoney(total, cur)}</span></div>
            <div className="sum-line"><span>Udhaar Due</span><span className={`num fw-700 ${due > 0 ? "text-danger" : "text-blue"}`}>{formatMoney(due, cur)}</span></div>
          </div>

          <button type="button" className="btn btn-primary" style={{ width: "100%", padding: 12 }} onClick={saveBill}>Save Invoice &amp; Receipt</button>
        </div>
      </div>
    </div>
  );
}
