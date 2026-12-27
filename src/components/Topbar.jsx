import React, { useState } from "react";
import { Icon } from "./Icons.jsx";
import { formatMoney, productLabel, productMatches } from "../utils/format.js";
import { getCustomerStats } from "../utils/ledger.js";

export function Topbar({ state, getCatName, onNavigate, onOpenLedger, onActionClick, actionLabel }) {
  const [query, setQuery] = useState("");
  const q = query.trim();
  const hits = [];

  if (q) {
    state.customers
      .filter(c => c.name.toLowerCase().includes(q.toLowerCase()) || (c.phone || "").includes(q))
      .slice(0, 4)
      .forEach(c => hits.push({ key: "c_" + c.id, title: c.name, sub: `Customer · ${c.phone}`, right: formatMoney(getCustomerStats(state, c.id).balance, state.settings.currency), go: () => { setQuery(""); onOpenLedger(c.id); } }));

    state.products
      .filter(p => productMatches(p, q, getCatName))
      .slice(0, 4)
      .forEach(p => hits.push({ key: "p_" + p.id, title: productLabel(p), sub: `Stock · ${p.stock} ${p.unit}`, right: formatMoney(p.sellPrice, state.settings.currency), go: () => { setQuery(""); onNavigate("stock"); } }));

    state.bills
      .filter(b => b.invoiceNo.toLowerCase().includes(q.toLowerCase()) || b.customerName.toLowerCase().includes(q.toLowerCase()))
      .slice(0, 3)
      .forEach(b => hits.push({ key: "b_" + b.id, title: b.invoiceNo, sub: `Bill · ${b.customerName}`, right: formatMoney(b.total, state.settings.currency), go: () => { setQuery(""); onNavigate("bills"); } }));
  }

  return (
    <header className="topbar">
      <div className="quick-search">
        <Icon name="search" size={15} />
        <input placeholder="Quick search customers, stock (EN / اردو), bills..." value={query} onChange={e => setQuery(e.target.value)} />
        {q && (
          <div className="search-results">
            {hits.length === 0 ? (
              <div className="tiny" style={{ padding: 10 }}>No matches found</div>
            ) : (
              hits.map(h => (
                <button key={h.key} type="button" className="sr-item" onClick={h.go}>
                  <div><div className="row-title">{h.title}</div><div className="row-sub">{h.sub}</div></div>
                  <span className="num fw-700" style={{ fontSize: 12 }}>{h.right}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
      <button type="button" className="btn btn-primary btn-sm" onClick={onActionClick}>
        <Icon name="plus" size={14} /> {actionLabel}
      </button>
    </header>
  );
}
