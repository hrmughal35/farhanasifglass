import type { Quotation } from "./types";

const STORAGE_KEY = "farhanasif_quotations_v1";
const DRAFT_KEY = "farhanasif_quotation_draft_v1";
const MAX_SAVED = 200;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function normalizeQuotation(quotation: Quotation): Quotation {
  const status = quotation.status;
  return {
    ...quotation,
    status: status === "successful" || status === "unsuccessful" ? status : "pending",
    invoiceNo: quotation.invoiceNo ?? "",
    invoiceDate: quotation.invoiceDate ?? "",
  };
}

export function loadQuotations(): Quotation[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Quotation[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeQuotation);
  } catch {
    return [];
  }
}

export function saveQuotation(quotation: Quotation): Quotation[] {
  const all = loadQuotations();
  const existingIndex = all.findIndex((q) => q.id === quotation.id);
  const updated = { ...quotation, updatedAt: Date.now() };

  if (existingIndex >= 0) {
    all[existingIndex] = updated;
  } else {
    all.unshift(updated);
  }

  const sorted = all
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_SAVED);

  if (isBrowser()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
  }
  return sorted;
}

export function saveDraft(quotation: Quotation): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(DRAFT_KEY, JSON.stringify(quotation));
}

export function loadDraft(): Quotation | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Quotation;
    if (!parsed || typeof parsed !== "object" || !parsed.id || !Array.isArray(parsed.items)) {
      return null;
    }
    return normalizeQuotation(parsed);
  } catch {
    return null;
  }
}

export function deleteQuotation(id: string): Quotation[] {
  const all = loadQuotations().filter((q) => q.id !== id);
  if (isBrowser()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }
  return all;
}

export function generateQuotationNumber(): string {
  const all = loadQuotations();
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const datePart = `${yyyy}-${mm}${dd}`;

  const todaysCount = all.filter((q) => q.quotationNo.includes(datePart)).length;
  const serial = String(todaysCount + 1).padStart(2, "0");

  return `QTN-${datePart}-${serial}`;
}

export function generateInvoiceNumber(): string {
  const all = loadQuotations();
  const year = String(new Date().getFullYear());
  const yearPrefix = `INV-${year}-`;
  const used = all
    .map((q) => q.invoiceNo)
    .filter((no) => no.startsWith(yearPrefix))
    .map((no) => parseInt(no.slice(yearPrefix.length), 10))
    .filter((n) => Number.isFinite(n));
  const next = (used.length ? Math.max(...used) : 0) + 1;
  return `${yearPrefix}${String(next).padStart(4, "0")}`;
}
