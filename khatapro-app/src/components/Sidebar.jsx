import React from "react";
import { Icon } from "./Icons.jsx";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", short: "Home", icon: "dashboard" },
  { id: "pos", label: "New Bill", short: "Bill", icon: "pos" },
  { id: "customers", label: "Khata", short: "Khata", icon: "customers", badgeKey: "udhaar" },
  { id: "stock", label: "Stock", short: "Stock", icon: "stock" },
  { id: "suppliers", label: "Suppliers", short: "Suppliers", icon: "suppliers" },
  { id: "utilities", label: "Utility Bills", short: "Bills", icon: "utilities", badgeKey: "utilities" },
  { id: "expenses", label: "Expenses", short: "Expenses", icon: "expenses" },
  { id: "bills", label: "Sales History", short: "Sales", icon: "bills" },
  { id: "settings", label: "Settings", short: "Settings", icon: "settings" }
];

export function Sidebar({ view, onNavigate, shopName, itemCount, custCount, udhaarCount, unpaidUtilCount }) {
  const counts = { udhaar: udhaarCount, utilities: unpaidUtilCount };
  const mobIds = ["dashboard", "pos", "customers", "utilities", "stock", "settings"];

  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <img src="./icon.png" alt="KhataPro" className="brand-mark" />
          <div className="brand-name">KhataPro</div>
        </div>
        <nav className="nav-list">
          {NAV_ITEMS.map(n => {
            const c = n.badgeKey ? counts[n.badgeKey] : 0;
            return (
              <button key={n.id} type="button" className={`nav-btn ${view === n.id ? "active" : ""}`} onClick={() => onNavigate(n.id)}>
                <Icon name={n.icon} />
                <span>{n.label}</span>
                {c > 0 && <span className={`nav-count num ${n.badgeKey === "udhaar" ? "warn" : ""}`}>{c}</span>}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <div className="sidebar-shop">{shopName || "My Shop"}</div>
          <div className="tiny">{itemCount} items · {custCount} customers</div>
        </div>
      </aside>

      <nav className="mob-nav">
        {mobIds.map(id => {
          const n = NAV_ITEMS.find(x => x.id === id);
          return (
            <button key={id} type="button" className={`mob-btn ${view === id ? "active" : ""}`} onClick={() => onNavigate(id)}>
              <Icon name={n.icon} size={18} />
              <span>{n.short}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
