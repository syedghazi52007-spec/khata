import { todayStr } from "./format.js";

export function getCustomerStats(state, custId) {
  const bills = state.bills.filter(b => b.customerId === custId);
  const payments = state.payments.filter(p => p.customerId === custId);
  const totalBilled = bills.reduce((s, b) => s + (Number(b.total) || 0), 0);
  const paidOnBills = bills.reduce((s, b) => s + (Number(b.paid) || 0), 0);
  const recoveredLater = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalPaid = paidOnBills + recoveredLater;
  return {
    billCount: bills.length,
    totalBilled,
    totalPaid,
    balance: Math.max(0, totalBilled - totalPaid),
    bills,
    payments
  };
}

export function getTotalReceivable(state) {
  return state.customers.reduce((sum, c) => sum + getCustomerStats(state, c.id).balance, 0);
}

export function getUdhaarCount(state) {
  return state.customers.filter(c => getCustomerStats(state, c.id).balance > 0).length;
}

export function getTotalPayable(state) {
  return state.suppliers.reduce((sum, s) => sum + Math.max(0, Number(s.payable) || 0), 0);
}

export function inPeriod(dateStr, period) {
  if (period === "all") return true;
  const today = new Date(todayStr(0) + "T00:00:00");
  const target = new Date((dateStr || todayStr(0)) + "T00:00:00");
  const diff = Math.round((today - target) / 86400000);
  if (period === "daily") return diff === 0;
  if (period === "weekly" || period === "7d") return diff >= 0 && diff <= 6;
  if (period === "monthly" || period === "30d") return diff >= 0 && diff <= 29;
  return true;
}
