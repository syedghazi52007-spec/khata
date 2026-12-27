import React, { useState } from "react";
import { Modal } from "./Modal.jsx";
import { Icon } from "./Icons.jsx";
import { fillWaTemplate, formatWaPhone, openWhatsAppChat } from "../utils/whatsapp.js";
import { DEFAULT_WA_TEMPLATE } from "../data/constants.js";
import { formatMoney } from "../utils/format.js";

export function WhatsAppModal({ customer, bill, balance, settings, onSaveDefaultTemplate, onClose, onToast }) {
  const name = customer?.name || bill?.customerName || "Customer";
  const [phone, setPhone] = useState(customer?.phone || bill?.customerPhone || "");
  const tplPolite = settings.waTemplate || DEFAULT_WA_TEMPLATE;
  const tplUrgent = "Assalam-o-Alaikum {name}, aapka {shop} ka udhaar balance {amount} kafi time se pending hai. Baraye meherbani aaj clear karwa dein. Shukriya.";
  const tplBill = bill
    ? `${settings.shopName} — ${bill.invoiceNo} (${bill.date})\nCustomer: ${name}\nTotal: ${formatMoney(bill.total, settings.currency)}\nPaid: ${formatMoney(bill.paid, settings.currency)}\nDue: ${formatMoney(bill.balanceDue, settings.currency)}\nShukriya!`
    : fillWaTemplate(tplPolite, { name, shop: settings.shopName, amount: balance, currency: settings.currency });

  const [msg, setMsg] = useState(bill ? tplBill : fillWaTemplate(tplPolite, { name, shop: settings.shopName, amount: balance, currency: settings.currency }));
  const [saveDefault, setSaveDefault] = useState(false);

  const clean = formatWaPhone(phone);

  function handleSend() {
    if (!clean || clean.length < 10) { onToast("Enter a valid WhatsApp phone number", "err"); return; }
    if (!msg.trim()) { onToast("Type a message first", "err"); return; }
    if (saveDefault) onSaveDefaultTemplate(msg.trim());
    openWhatsAppChat(phone, msg.trim());
    onToast("Opening WhatsApp...", "ok");
  }

  function handleCopy() {
    navigator.clipboard?.writeText(msg).then(() => onToast("Message copied", "ok")).catch(() => onToast("Copy failed", "err"));
  }

  return (
    <Modal
      title={`WhatsApp · ${name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-glass btn-sm" onClick={handleCopy}><Icon name="copy" size={14} /> Copy</button>
          <button type="button" className="btn btn-wa btn-sm" onClick={handleSend}><Icon name="whatsapp" size={14} /> Open WhatsApp</button>
          <button type="button" className="btn btn-glass btn-sm" onClick={onClose}>Close</button>
        </>
      }
    >
      <div className="stack">
        <div className="field">
          <label>WhatsApp Number (Pakistan auto-format)</label>
          <input className="input num" value={phone} onChange={e => setPhone(e.target.value)} placeholder="03xx-xxxxxxx" />
          <div className="tiny">{clean ? `Target: +${clean}` : "Enter a valid number"}</div>
        </div>
        <div className="chips">
          <button type="button" className="chip" onClick={() => setMsg(fillWaTemplate(tplPolite, { name, shop: settings.shopName, amount: balance, currency: settings.currency }))}>Polite Reminder</button>
          <button type="button" className="chip" onClick={() => setMsg(fillWaTemplate(tplUrgent, { name, shop: settings.shopName, amount: balance, currency: settings.currency }))}>Urgent Due</button>
          {bill && <button type="button" className="chip" onClick={() => setMsg(tplBill)}>Bill Summary</button>}
          <button type="button" className="chip" onClick={() => setMsg("")}>Custom Blank</button>
        </div>
        <div className="field">
          <label>Custom Message</label>
          <textarea className="textarea" style={{ minHeight: 110 }} value={msg} onChange={e => setMsg(e.target.value)} />
        </div>
        <label className="flex-gap" style={{ fontSize: 12, cursor: "pointer" }}>
          <input type="checkbox" checked={saveDefault} onChange={e => setSaveDefault(e.target.checked)} />
          Save as my default reminder template
        </label>
      </div>
    </Modal>
  );
}
