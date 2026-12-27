import { DEFAULT_WA_TEMPLATE } from "./constants.js";
import { todayStr, monthStr } from "../utils/format.js";

export function makeEmptyState() {
  return {
    settings: {
      shopName: "My Shop",
      phone: "",
      address: "",
      currency: "Rs.",
      invoicePrefix: "INV",
      nextInvoiceNo: 1001,
      lastBackupAt: null,
      waTemplate: DEFAULT_WA_TEMPLATE
    },
    categories: [{ id: "cat_general", name: "General" }],
    suppliers: [],
    products: [],
    customers: [],
    bills: [],
    payments: [],
    supplierTxns: [],
    expenses: [],
    utilityBills: []
  };
}

export function makeSampleState() {
  const catG = "cat_grocery", catB = "cat_bev";
  const s1 = "sup_1", c1 = "cust_1", c2 = "cust_2";
  return {
    settings: { ...makeEmptyState().settings, shopName: "Demo General Store", phone: "0300-1234567", address: "Main Bazar", nextInvoiceNo: 1003 },
    categories: [{ id: catG, name: "Grocery" }, { id: catB, name: "Beverages" }],
    suppliers: [{ id: s1, name: "Rehman Traders", phone: "0321-5551101", categoryId: catG, payable: 8000, note: "Weekly supply" }],
    products: [
      { id: "p_1", name: "Sugar", nameUr: "چینی", categoryId: catG, supplierId: s1, unit: "kg", buyPrice: 135, sellPrice: 150, stock: 40, lowStock: 10 },
      { id: "p_2", name: "Basmati Rice", nameUr: "باسمتی چاول", categoryId: catG, supplierId: s1, unit: "kg", buyPrice: 280, sellPrice: 320, stock: 25, lowStock: 8 },
      { id: "p_3", name: "Tapal Tea 450g", nameUr: "ٹپال چائے", categoryId: catB, supplierId: s1, unit: "pack", buyPrice: 680, sellPrice: 760, stock: 4, lowStock: 5 }
    ],
    customers: [
      { id: c1, name: "Muhammad Ali", phone: "0300-7711223", note: "Monthly khata", createdAt: todayStr(-10) },
      { id: c2, name: "Usman Tariq", phone: "0322-9988441", note: "Pays Friday", createdAt: todayStr(-6) }
    ],
    bills: [
      { id: "b_1", invoiceNo: "INV-1001", date: todayStr(-2), customerId: c1, customerName: "Muhammad Ali", customerPhone: "0300-7711223", items: [{ productId: "p_1", name: "Sugar (چینی)", unit: "kg", qty: 4, buyPrice: 135, sellPrice: 150 }], subtotal: 600, discount: 0, total: 600, paid: 0, balanceDue: 600, profit: 60, paymentMode: "Udhaar", note: "" },
      { id: "b_2", invoiceNo: "INV-1002", date: todayStr(0), customerId: c2, customerName: "Usman Tariq", customerPhone: "0322-9988441", items: [{ productId: "p_2", name: "Basmati Rice (باسمتی چاول)", unit: "kg", qty: 5, buyPrice: 280, sellPrice: 320 }], subtotal: 1600, discount: 0, total: 1600, paid: 1000, balanceDue: 600, profit: 200, paymentMode: "Cash", note: "" }
    ],
    payments: [],
    supplierTxns: [],
    expenses: [{ id: "ex_1", date: todayStr(0), category: "Tea & Food", amount: 250, mode: "Cash", note: "Counter tea" }],
    utilityBills: [{ id: "ub_1", type: "Electricity", month: monthStr(0), units: 240, rate: 44, amount: 10560, dueDate: todayStr(7), status: "Unpaid", note: "Shop meter", imageData: "" }]
  };
}
