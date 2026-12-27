import React, { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { downloadFile, csvEscape } from "../data/storage.js";
import { makeEmptyState, makeSampleState } from "../data/schema.js";
import { todayStr } from "../utils/format.js";
import { maskLicenseKey } from "../utils/license.js";

export function SettingsPage({ state, licenseStatus, onUpdateState, onToast }) {
  const [shopName, setShopName] = useState(state.settings.shopName);
  const [phone, setPhone] = useState(state.settings.phone);
  const [address, setAddress] = useState(state.settings.address);
  const [currency, setCurrency] = useState(state.settings.currency);
  const [waTpl, setWaTpl] = useState(state.settings.waTemplate || "");

  function save() {
    onUpdateState(prev => ({ ...prev, settings: { ...prev.settings, shopName, phone, address, currency, waTemplate: waTpl } }));
    onToast("Settings saved", "ok");
  }

  function exportJson() {
    downloadFile(JSON.stringify(state, null, 2), `khatapro-backup-${todayStr(0)}.json`, "application/json");
    onToast("Backup downloaded", "ok");
  }

  function importJson(e) {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(String(r.result));
        if (parsed?.settings && Array.isArray(parsed.products)) {
          onUpdateState(() => parsed);
          onToast("Backup restored", "ok");
        }
      } catch { onToast("Invalid JSON", "err"); }
    };
    r.readAsText(f);
  }

  function exportStockCsv() {
    const rows = [["Item (EN)", "Item (UR)", "Unit", "Buy", "Sell", "Stock"]];
    state.products.forEach(p => rows.push([p.name, p.nameUr || "", p.unit, p.buyPrice, p.sellPrice, p.stock]));
    downloadFile(rows.map(r => r.map(csvEscape).join(",")).join("\n"), `stock-${todayStr(0)}.csv`, "text/csv");
  }

  const expiryText = licenseStatus?.payload?.expiresAt
    ? new Date(licenseStatus.payload.expiresAt).toLocaleDateString()
    : "Lifetime";

  return (
    <div className="form-row" style={{ alignItems: "start" }}>
      <div className="glass">
        <h3 className="sec-title mb-3">Shop Profile</h3>
        <div className="stack">
          <div className="field"><label>Shop Name</label><input className="input" value={shopName} onChange={e => setShopName(e.target.value)} /></div>
          <div className="form-row">
            <div className="field"><label>Phone</label><input className="input" value={phone} onChange={e => setPhone(e.target.value)} /></div>
            <div className="field"><label>Currency</label><input className="input" value={currency} onChange={e => setCurrency(e.target.value)} /></div>
          </div>
          <div className="field"><label>Address</label><input className="input" value={address} onChange={e => setAddress(e.target.value)} /></div>
          <div className="field"><label>Default WhatsApp Template ({`{name}, {shop}, {amount}`})</label><textarea className="textarea" value={waTpl} onChange={e => setWaTpl(e.target.value)} /></div>
          <button type="button" className="btn btn-primary" onClick={save}>Save Settings</button>
        </div>
      </div>

      <div className="stack">
        <div className="glass">
          <div className="flex-gap mb-3" style={{ alignItems: "center" }}>
            <Icon name="shield" size={18} />
            <h3 className="sec-title" style={{ margin: 0 }}>License &amp; Device Lock</h3>
          </div>
          <div className="stack" style={{ gap: 8, fontSize: 13 }}>
            <div className="flex-between">
              <span className="tiny">Status</span>
              <strong className="text-blue">{licenseStatus?.bypass ? "Unlocked (Dev Mode)" : "Active & Verified (Offline)"}</strong>
            </div>
            <div className="flex-between">
              <span className="tiny">License Key</span>
              <strong className="num">{maskLicenseKey(licenseStatus?.payload?.key)}</strong>
            </div>
            <div className="flex-between">
              <span className="tiny">Validity</span>
              <strong>{expiryText}</strong>
            </div>
            <div className="field" style={{ marginTop: 4 }}>
              <label>Bound Device ID</label>
              <div className="input num" style={{ fontSize: 11.5, background: "rgba(37,99,235,0.06)", color: "#1e3a8a", wordBreak: "break-all" }}>
                {licenseStatus?.deviceId || "—"}
              </div>
            </div>
          </div>
        </div>

        <div className="glass">
          <h3 className="sec-title mb-3">Offline Backup &amp; Reset</h3>
          <div className="stack">
            <button type="button" className="btn btn-primary" onClick={exportJson}><Icon name="download" size={14} /> Download JSON Backup</button>
            <label className="btn btn-glass" style={{ cursor: "pointer" }}><Icon name="upload" size={14} /> Restore JSON Backup<input type="file" accept=".json" style={{ display: "none" }} onChange={importJson} /></label>
            <button type="button" className="btn btn-soft btn-sm" onClick={exportStockCsv}>Export Stock CSV (EN + اردو)</button>
            <div className="flex-gap mt-3">
              <button type="button" className="btn btn-glass btn-sm" onClick={() => { onUpdateState(() => makeSampleState()); onToast("Demo data loaded", "ok"); }}>Load Demo</button>
              <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => { onUpdateState(() => makeEmptyState()); onToast("Cleared to empty", "ok"); }}>Start Fresh (Empty)</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
