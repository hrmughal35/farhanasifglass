"use client";

import { useMemo, useState } from "react";
import type { Currency, Quotation, QuotationStatus } from "../../lib/quotations/types";
import { CURRENCY_SYMBOLS } from "../../lib/quotations/types";
import { calculateTotals, formatMoney } from "../../lib/quotations/calculations";

type StatusFilter = "all" | QuotationStatus;

type Props = {
  quotations: Quotation[];
  onOpen: (quotation: Quotation) => void;
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2fb8a6] focus:ring-1 focus:ring-[#2fb8a6]";

function invoiceAmount(quotation: Quotation): number {
  return calculateTotals(quotation).grandTotalA;
}

function statusLabel(status: QuotationStatus): string {
  if (status === "successful") return "Successful";
  if (status === "unsuccessful") return "Not successful";
  return "Pending";
}

export default function AccountsPanel({ quotations, onOpen }: Props) {
  const [status, setStatus] = useState<StatusFilter>("successful");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [customer, setCustomer] = useState("");
  const [reference, setReference] = useState("");
  const [currency, setCurrency] = useState<"all" | Currency>("all");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");

  const filtered = useMemo(() => {
    const customerQuery = customer.trim().toLowerCase();
    const referenceQuery = reference.trim().toLowerCase();
    const min = minAmount.trim() === "" ? null : Number(minAmount);
    const max = maxAmount.trim() === "" ? null : Number(maxAmount);

    return quotations.filter((quotation) => {
      if (status !== "all" && quotation.status !== status) return false;
      if (fromDate && quotation.date < fromDate) return false;
      if (toDate && quotation.date > toDate) return false;
      if (customerQuery && !quotation.clientName.toLowerCase().includes(customerQuery)) return false;
      if (referenceQuery && !quotation.projectRef.toLowerCase().includes(referenceQuery)) return false;
      if (currency !== "all" && quotation.currency !== currency) return false;

      const amount = invoiceAmount(quotation);
      if (min !== null && Number.isFinite(min) && amount < min) return false;
      if (max !== null && Number.isFinite(max) && amount > max) return false;
      return true;
    });
  }, [quotations, status, fromDate, toDate, customer, reference, currency, minAmount, maxAmount]);

  const totalsByCurrency = useMemo(() => {
    const totals: Partial<Record<Currency, { count: number; amount: number }>> = {};
    for (const quotation of filtered) {
      const current = totals[quotation.currency] ?? { count: 0, amount: 0 };
      current.count += 1;
      current.amount += invoiceAmount(quotation);
      totals[quotation.currency] = current;
    }
    return totals;
  }, [filtered]);

  function clearFilters() {
    setStatus("successful");
    setFromDate("");
    setToDate("");
    setCustomer("");
    setReference("");
    setCurrency("all");
    setMinAmount("");
    setMaxAmount("");
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Accounts</h2>
          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-medium text-[#2fb8a6] hover:underline"
          >
            Reset filters
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-medium text-slate-500">
            Status
            <select
              className={`${inputClass} mt-1`}
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusFilter)}
            >
              <option value="successful">Successful</option>
              <option value="unsuccessful">Not successful</option>
              <option value="pending">Pending</option>
              <option value="all">All</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-500">
            From date
            <input
              type="date"
              className={`${inputClass} mt-1`}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </label>
          <label className="text-xs font-medium text-slate-500">
            To date
            <input
              type="date"
              className={`${inputClass} mt-1`}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </label>
          <label className="text-xs font-medium text-slate-500">
            Currency
            <select
              className={`${inputClass} mt-1`}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as "all" | Currency)}
            >
              <option value="all">All currencies</option>
              <option value="AED">AED</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-500">
            Customer
            <input
              className={`${inputClass} mt-1`}
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="Customer name"
            />
          </label>
          <label className="text-xs font-medium text-slate-500">
            Reference
            <input
              className={`${inputClass} mt-1`}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Project reference"
            />
          </label>
          <label className="text-xs font-medium text-slate-500">
            Amount from
            <input
              type="number"
              min="0"
              className={`${inputClass} mt-1`}
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              placeholder="0"
            />
          </label>
          <label className="text-xs font-medium text-slate-500">
            Amount to
            <input
              type="number"
              min="0"
              className={`${inputClass} mt-1`}
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
              placeholder="Any"
            />
          </label>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Invoices</p>
          <p className="mt-1 text-2xl font-semibold text-[#0a1628]">{filtered.length}</p>
        </div>
        {(Object.keys(totalsByCurrency) as Currency[]).map((code) => {
          const row = totalsByCurrency[code];
          if (!row) return null;
          return (
            <div key={code} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total {code}
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#0a1628]">
                {CURRENCY_SYMBOLS[code]} {formatMoney(row.amount)}
              </p>
              <p className="mt-1 text-xs text-slate-400">{row.count} invoices</p>
            </div>
          );
        })}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Quotation</th>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No invoices match these filters.
                  </td>
                </tr>
              ) : (
                filtered.map((quotation) => (
                  <tr key={quotation.id} className="border-t border-slate-100">
                    <td className="px-4 py-3 text-slate-600">{quotation.date}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onOpen(quotation)}
                        className="font-medium text-[#0a1628] hover:text-[#2fb8a6]"
                      >
                        {quotation.quotationNo}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{quotation.invoiceNo || "—"}</td>
                    <td className="px-4 py-3 text-slate-700">{quotation.clientName || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{quotation.projectRef || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{statusLabel(quotation.status)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#0a1628]">
                      {CURRENCY_SYMBOLS[quotation.currency]} {formatMoney(invoiceAmount(quotation))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
