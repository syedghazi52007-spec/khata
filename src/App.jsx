import React, { useEffect, useState } from "react";
import { loadState, saveState } from "./data/storage.js";
import { checkSavedLicense } from "./utils/license.js";
import { getUdhaarCount } from "./utils/ledger.js";
import { formatMoney, uid } from "./utils/format.js";
import { Sidebar } from "./components/Sidebar.jsx";
import { Topbar } from "./components/Topbar.jsx";
import { Modal } from "./components/Modal.jsx";
import { ToastStack } from "./components/Toast.jsx";
import { WhatsAppModal } from "./components/WhatsAppModal.jsx";
import { ActivationScreen } from "./components/ActivationScreen.jsx";
import { Icon } from "./components/Icons.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { InvoicePage } from "./pages/InvoicePage.jsx";
import { CustomersPage } from "./pages/CustomersPage.jsx";
import { StockPage } from "./pages/StockPage.jsx";
import { SuppliersPage } from "./pages/SuppliersPage.jsx";
import { UtilitiesPage } from "./pages/UtilitiesPage.jsx";
import { ExpensesPage } from "./pages/ExpensesPage.jsx";
import { BillsHistoryPage } from "./pages/BillsHistoryPage.jsx";
import { SettingsPage } from "./pages/SettingsPage.jsx";

export default function App() {
  const [licenseChecked, setLicenseChecked] = useState(false);
  const [licenseStatus, setLicenseStatus] = useState(null);

  const [state, setState] = useState(loadState);
  const [view, setView] = useState("dashboard");
  const [toasts, setToasts] = useState([]);
  const [waTarget, setWaTarget] = useState(null);
  const [receiptBill, setReceiptBill] = useState(null);
  const [newItemCb, setNewItemCb] = useState(null);
  const [itemForm, setItemForm] = useState({ name: "", nameUr: "", buyPrice: "", sellPrice: "", unit: "kg", stock: 0, lowStock: 5, categoryId: "", supplierId: "" });

  useEffect(() => {
    let active = true;
    checkSavedLicense().then(status => {
      if (!active) return;
      setLicenseStatus(status);
      setLicenseChecked(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (licenseStatus?.valid) saveState(state);
  }, [state, licenseStatus]);

  function onToast(msg, type = "ok") {
    const id = uid("t");
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== id)), 2600);
  }

  function updateState(updater) { setState(prev => updater(prev)); }
  const getCatName = id => state.categories.find(c => c.id === id)?.name || "General";
  const getSupName = id => state.suppliers.find(s => s.id === id)?.name || "—";

  function openNewItemModal(cb) {
    setItemForm({ name: "", nameUr: "", buyPrice: "", sellPrice: "", unit: "kg", stock: 0, lowStock: 5, categoryId: state.categories[0]?.id || "", supplierId: "" });
    setNewItemCb(() => cb || null);
  }

  function saveNewItem() {
    if (!itemForm.name.trim() || Number(itemForm.sellPrice) <= 0) { onToast("Name & Sell price required", "err"); return; }
    const newId = uid("p");
    const prod = {
      id: newId,
      name: itemForm.name.trim(),
      nameUr: itemForm.nameUr.trim(),
      categoryId: itemForm.categoryId || state.categories[0]?.id,
      supplierId: itemForm.supplierId,
      buyPrice: Math.max(0, Number(itemForm.buyPrice) || 0),
      sellPrice: Math.max(0, Number(itemForm.sellPrice) || 0),
      unit: itemForm.unit.trim() || "pcs",
      stock: Math.max(0, Number(itemForm.stock) || 0),
      lowStock: Math.max(0, Number(itemForm.lowStock) || 0)
    };
    updateState(prev => ({ ...prev, products: [...prev.products, prod] }));
    if (newItemCb) newItemCb(newId);
    setNewItemCb(null);
    onToast("Item saved to stock", "ok");
  }

  if (!licenseChecked) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="glass" style={{ padding: "22px 28px", fontWeight: 700, color: "#1e3a8a" }}>
          Verifying device license...
        </div>
      </div>
    );
  }

  if (!licenseStatus?.valid) {
    return (
      <ActivationScreen
        deviceId={licenseStatus?.deviceId || ""}
        reason={licenseStatus?.reason || ""}
        onActivated={status => {
          setLicenseStatus(status);
          onToast("Device activated! App now works 100% offline.", "ok");
        }}
      />
    );
  }

  return (
    <div className="shell">
      <Sidebar
        view={view}
        onNavigate={setView}
        shopName={state.settings.shopName}
        itemCount={state.products.length}
        custCount={state.customers.length}
        udhaarCount={getUdhaarCount(state)}
        unpaidUtilCount={(state.utilityBills || []).filter(u => u.status !== "Paid").length}
      />

      <main className="main">
        <Topbar
          state={state}
          getCatName={getCatName}
          onNavigate={setView}
          onOpenLedger={() => setView("customers")}
          onActionClick={() => setView("pos")}
          actionLabel="New Bill"
        />

        {view === "dashboard" && <DashboardPage state={state} onNavigate={setView} onOpenWhatsApp={(c, b, bal) => setWaTarget({ c, b, bal })} />}
        {view === "pos" && <InvoicePage state={state} getCatName={getCatName} onUpdateState={updateState} onToast={onToast} onOpenNewItemModal={openNewItemModal} onOpenReceipt={setReceiptBill} />}
        {view === "customers" && <CustomersPage state={state} onUpdateState={updateState} onToast={onToast} onOpenWhatsApp={(c, b, bal) => setWaTarget({ c, b, bal })} />}
        {view === "stock" && <StockPage state={state} getCatName={getCatName} getSupName={getSupName} onUpdateState={updateState} onToast={onToast} onOpenNewItemModal={openNewItemModal} />}
        {view === "suppliers" && <SuppliersPage state={state} getCatName={getCatName} onUpdateState={updateState} onToast={onToast} />}
        {view === "utilities" && <UtilitiesPage state={state} onUpdateState={updateState} onToast={onToast} />}
        {view === "expenses" && <ExpensesPage state={state} onUpdateState={updateState} onToast={onToast} />}
        {view === "bills" && <BillsHistoryPage state={state} onOpenReceipt={setReceiptBill} onOpenWhatsApp={(c, b, bal) => setWaTarget({ c, b, bal })} />}
        {view === "settings" && <SettingsPage state={state} licenseStatus={licenseStatus} onUpdateState={updateState} onToast={onToast} />}
      </main>

      {newItemCb !== null && (
        <Modal title="Add New Item" onClose={() => setNewItemCb(null)} footer={<><button type="button" className="btn btn-glass" onClick={() => setNewItemCb(null)}>Cancel</button><button type="button" className="btn btn-primary" onClick={saveNewItem}>Save Item</button></>}>
          <div className="stack">
            <div className="form-row">
              <div className="field"><label>Name (English) *</label><input className="input" value={itemForm.name} onChange={e => setItemForm({ ...itemForm, name: e.target.value })} /></div>
              <div className="field"><label>Name (اردو — optional)</label><input className="input" dir="rtl" value={itemForm.nameUr} onChange={e => setItemForm({ ...itemForm, nameUr: e.target.value })} /></div>
            </div>
            <div className="form-row-3">
              <div className="field"><label>Buy (Kharid)</label><input className="input num" type="number" value={itemForm.buyPrice} onChange={e => setItemForm({ ...itemForm, buyPrice: e.target.value })} /></div>
              <div className="field"><label>Sell (Farokht) *</label><input className="input num" type="number" value={itemForm.sellPrice} onChange={e => setItemForm({ ...itemForm, sellPrice: e.target.value })} /></div>
              <div className="field"><label>Unit</label><input className="input" value={itemForm.unit} onChange={e => setItemForm({ ...itemForm, unit: e.target.value })} /></div>
            </div>
            <div className="tiny text-blue">Profit / unit: {formatMoney((Number(itemForm.sellPrice) || 0) - (Number(itemForm.buyPrice) || 0), state.settings.currency)}</div>
            <div className="form-row">
              <div className="field"><label>Opening Stock</label><input className="input num" type="number" value={itemForm.stock} onChange={e => setItemForm({ ...itemForm, stock: e.target.value })} /></div>
              <div className="field"><label>Category</label><select className="select" value={itemForm.categoryId} onChange={e => setItemForm({ ...itemForm, categoryId: e.target.value })}>{state.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            </div>
          </div>
        </Modal>
      )}

      {receiptBill && (
        <Modal
          title={receiptBill.invoiceNo}
          onClose={() => setReceiptBill(null)}
          footer={
            <>
              <button type="button" className="btn btn-wa btn-sm no-print" onClick={() => setWaTarget({ c: null, b: receiptBill, bal: receiptBill.balanceDue })}><Icon name="whatsapp" size={14} /> WhatsApp</button>
              <button type="button" className="btn btn-primary btn-sm no-print" onClick={() => window.print()}><Icon name="printer" size={14} /> Print</button>
              <button type="button" className="btn btn-glass btn-sm no-print" onClick={() => setReceiptBill(null)}>Close</button>
            </>
          }
        >
          <div className="receipt">
            <div className="receipt-head"><img src="./icon.png" alt="Logo" style={{ width: 42, height: 42, borderRadius: 10 }} /><div className="sec-title">{state.settings.shopName}</div><div className="tiny">{state.settings.address} · {state.settings.phone}</div></div>
            <div className="flex-between mb-3"><span>{receiptBill.invoiceNo} · {receiptBill.date}</span><strong>{receiptBill.customerName}</strong></div>
            <table style={{ minWidth: 0 }}><thead><tr><th>Item</th><th className="td-r">Qty</th><th className="td-r">Amt</th></tr></thead>
            <tbody>{receiptBill.items.map(i => <tr key={i.productId}><td>{i.name}</td><td className="td-r num">{i.qty} {i.unit}</td><td className="td-r num">{formatMoney(i.sellPrice * i.qty, state.settings.currency)}</td></tr>)}</tbody></table>
            <div className="sum-line total"><span>Total</span><span className="num">{formatMoney(receiptBill.total, state.settings.currency)}</span></div>
            <div className="sum-line"><span>Paid</span><span className="num">{formatMoney(receiptBill.paid, state.settings.currency)}</span></div>
            <div className="sum-line"><span>Due</span><span className={`num ${receiptBill.balanceDue > 0 ? "text-danger" : "text-blue"}`}>{formatMoney(receiptBill.balanceDue, state.settings.currency)}</span></div>
          </div>
        </Modal>
      )}

      {waTarget && (
        <WhatsAppModal
          customer={waTarget.c}
          bill={waTarget.b}
          balance={waTarget.bal}
          settings={state.settings}
          onSaveDefaultTemplate={tpl => updateState(prev => ({ ...prev, settings: { ...prev.settings, waTemplate: tpl } }))}
          onClose={() => setWaTarget(null)}
          onToast={onToast}
        />
      )}

      <ToastStack toasts={toasts} />
    </div>
  );
}
