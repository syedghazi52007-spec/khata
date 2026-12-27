import React from "react";
import { Icon } from "../components/Icons.jsx";
import { formatMoney } from "../utils/format.js";

export function BillsHistoryPage({ state, onOpenReceipt, onOpenWhatsApp }) {
  const cur = state.settings.currency;
  const list = [...state.bills].reverse();
  return (
    <div className="glass" style={{ padding: "6px 10px" }}>
      {list.length === 0 ? <div className="empty"><strong>No bills yet</strong></div> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th className="td-r">Total</th><th className="td-r">Due</th><th className="td-r">Actions</th></tr></thead>
            <tbody>
              {list.map(b => (
                <tr key={b.id}>
                  <td className="num fw-700">{b.invoiceNo}</td>
                  <td className="num">{b.date}</td>
                  <td>{b.customerName}</td>
                  <td className="td-r num fw-700">{formatMoney(b.total, cur)}</td>
                  <td className="td-r">{b.balanceDue > 0 ? <span className="pill pill-red num">{formatMoney(b.balanceDue, cur)}</span> : <span className="pill pill-blue">Paid</span>}</td>
                  <td className="td-r">
                    <div className="actions">
                      <button type="button" className="btn btn-wa-soft btn-sm" onClick={() => onOpenWhatsApp(null, b, b.balanceDue)}><Icon name="whatsapp" size={13} /> WA</button>
                      <button type="button" className="btn btn-glass btn-sm" onClick={() => onOpenReceipt(b)}>Receipt</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
