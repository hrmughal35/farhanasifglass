"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, FileDown, FilePlus2, FileText, Loader2, Receipt, Save } from "lucide-react";
import PinGate from "./components/pin-gate";
import QuotationForm from "./components/quotation-form";
import QuotationPreview from "./components/quotation-preview";
import RecentQuotations from "./components/recent-quotations";
import AccountsPanel from "./components/accounts-panel";
import type { QuotationStatus } from "../lib/quotations/types";
import { useQuotations } from "../lib/quotations/use-quotations";
import {
  createEmptyQuotation,
  quotationHasContent,
  type DocumentKind,
  type Quotation,
} from "../lib/quotations/types";
import {
  generateInvoiceNumber,
  generateQuotationNumber,
  loadDraft,
  saveDraft,
} from "../lib/quotations/storage";
import { downloadBlob, generateQuotationPdfBlob } from "../lib/quotations/pdf-generator";

export default function QuotationPage() {
  return (
    <PinGate>
      <QuotationWorkspace />
    </PinGate>
  );
}

function QuotationWorkspace() {
  const { quotations, hydrated, upsert, remove } = useQuotations();
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [saved, setSaved] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [view, setView] = useState<"quotations" | "accounts">("quotations");
  const [previewKind, setPreviewKind] = useState<DocumentKind>("quotation");
  const [invoiceDownloading, setInvoiceDownloading] = useState(false);

  useEffect(() => {
    if (!hydrated || quotation) return;
    const draft = loadDraft();
    const next = draft ?? createEmptyQuotation(generateQuotationNumber());
    setQuotation(next);
    setPreviewKind(next.invoiceNo ? "invoice" : "quotation");
  }, [hydrated, quotation]);

  useEffect(() => {
    if (!quotation) return;
    saveDraft(quotation);
    if (!quotationHasContent(quotation)) return;

    const timer = window.setTimeout(() => {
      upsert(quotation);
      setSaved(true);
    }, 500);

    return () => window.clearTimeout(timer);
  }, [quotation, upsert]);

  function handleNew() {
    if (quotation && quotationHasContent(quotation)) {
      upsert(quotation);
    }
    setQuotation(createEmptyQuotation(generateQuotationNumber()));
    setSaved(false);
    setView("quotations");
    setPreviewKind("quotation");
  }

  function handleSave() {
    if (!quotation) return;
    upsert(quotation);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleOpen(next: Quotation) {
    setQuotation(next);
    setSaved(false);
    setView("quotations");
    setPreviewKind(next.invoiceNo ? "invoice" : "quotation");
  }

  function handleStatus(status: QuotationStatus) {
    if (!quotation) return;
    setQuotation({ ...quotation, status });
  }

  function handleDuplicate(source: Quotation) {
    const duplicated: Quotation = {
      ...source,
      id: crypto.randomUUID(),
      quotationNo: generateQuotationNumber(),
      date: new Date().toISOString().slice(0, 10),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      items: source.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
      status: "pending",
      invoiceNo: "",
      invoiceDate: "",
    };
    setQuotation(duplicated);
    setSaved(false);
  }

  function handleDelete(id: string) {
    remove(id);
    if (quotation?.id === id) {
      setQuotation(createEmptyQuotation(generateQuotationNumber()));
      setPreviewKind("quotation");
    }
  }

  async function handleDownload() {
    if (!quotation) return;
    setDownloading(true);
    try {
      const blob = await generateQuotationPdfBlob(quotation, "quotation");
      downloadBlob(blob, `${quotation.quotationNo}.pdf`);
      upsert(quotation);
    } finally {
      setDownloading(false);
    }
  }

  function handleCreateInvoice() {
    if (!quotation) return;
    if (!quotationHasContent(quotation)) {
      window.alert("Add client details or line items before creating an invoice.");
      return;
    }
    const next: Quotation = {
      ...quotation,
      invoiceNo: quotation.invoiceNo || generateInvoiceNumber(),
      invoiceDate: quotation.invoiceDate || new Date().toISOString().slice(0, 10),
      status: "successful",
    };
    setQuotation(next);
    upsert(next);
    setPreviewKind("invoice");
    setSaved(true);
  }

  async function handleDownloadInvoice() {
    if (!quotation?.invoiceNo) return;
    setInvoiceDownloading(true);
    try {
      const blob = await generateQuotationPdfBlob(quotation, "invoice");
      downloadBlob(blob, `${quotation.invoiceNo}.pdf`);
      upsert(quotation);
    } finally {
      setInvoiceDownloading(false);
    }
  }

  if (!quotation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-6 w-6 animate-spin text-[#2fb8a6]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Image
              src="/gallery/logo.png"
              alt="Farhan Asif"
              width={38}
              height={38}
              className="rounded-md"
            />
            <div>
              <p className="text-sm font-semibold text-[#0a1628]">Quotation Builder</p>
              <p className="text-xs text-slate-400">Farhan Asif Aluminium and Glass Fixing L.L.C.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" /> Site
            </Link>
            <button
              type="button"
              onClick={() => setView("quotations")}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${
                view === "quotations" ? "bg-[#0a1628] text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Quotations
            </button>
            <button
              type="button"
              onClick={() => setView("accounts")}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${
                view === "accounts" ? "bg-[#0a1628] text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Accounts
            </button>
            <button
              type="button"
              onClick={handleNew}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <FilePlus2 className="h-4 w-4" /> New
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <Save className="h-4 w-4" /> {saved ? "Saved" : "Save"}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="flex items-center gap-1.5 rounded-lg bg-[#0a1628] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#132436] disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4" />
              )}
              Download PDF
            </button>
            {quotation.invoiceNo ? (
              <button
                type="button"
                onClick={handleDownloadInvoice}
                disabled={invoiceDownloading}
                className="flex items-center gap-1.5 rounded-lg border border-[#0a1628] px-4 py-2 text-sm font-semibold text-[#0a1628] transition hover:bg-slate-50 disabled:opacity-60"
              >
                {invoiceDownloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Receipt className="h-4 w-4" />
                )}
                Download Invoice
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {view === "accounts" ? (
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
          <AccountsPanel quotations={quotations} onOpen={handleOpen} />
        </div>
      ) : (
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[240px_1fr_1fr]">
        <aside className="order-3 lg:order-1">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Recent Quotations
          </h2>
          <RecentQuotations
            quotations={quotations}
            activeId={quotation.id}
            onOpen={handleOpen}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
          />
        </aside>

        <main className="order-1 space-y-4 lg:order-2">
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Invoice
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {quotation.invoiceNo
                    ? `Invoice ${quotation.invoiceNo} is ready.`
                    : "Create an invoice from this quotation."}
                </p>
              </div>
              {quotation.invoiceNo ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewKind("quotation")}
                    className={`rounded-lg px-3 py-2 text-sm font-medium ${
                      previewKind === "quotation"
                        ? "bg-[#0a1628] text-white"
                        : "border border-slate-200 text-slate-600"
                    }`}
                  >
                    Quotation
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewKind("invoice")}
                    className={`rounded-lg px-3 py-2 text-sm font-medium ${
                      previewKind === "invoice"
                        ? "bg-[#0a1628] text-white"
                        : "border border-slate-200 text-slate-600"
                    }`}
                  >
                    Invoice
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadInvoice}
                    disabled={invoiceDownloading}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#c9a24b] px-3 py-2 text-sm font-semibold text-[#0a1628] disabled:opacity-60"
                  >
                    {invoiceDownloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                    Download Invoice
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleCreateInvoice}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#c9a24b] px-4 py-2 text-sm font-semibold text-[#0a1628] hover:bg-[#e4c876]"
                >
                  <Receipt className="h-4 w-4" /> Create Invoice
                </button>
              )}
            </div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Quotation result
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["pending", "Pending"],
                  ["successful", "Successful"],
                  ["unsuccessful", "Not successful"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleStatus(value)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    quotation.status === value
                      ? value === "successful"
                        ? "bg-emerald-600 text-white"
                        : value === "unsuccessful"
                          ? "bg-red-600 text-white"
                          : "bg-[#0a1628] text-white"
                      : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>
          <QuotationForm quotation={quotation} onChange={setQuotation} />
        </main>

        <div className="order-2 h-[70vh] lg:order-3 lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] lg:self-start">
          <QuotationPreview quotation={quotation} documentKind={previewKind} />
        </div>
      </div>
      )}
    </div>
  );
}
