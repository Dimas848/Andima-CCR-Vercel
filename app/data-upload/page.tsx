"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import Link from "next/link";
import { UploadCloud, X } from "lucide-react";
import {
  Workspace,
  Filters,
  Card,
  LoadState,
  Notice,
  SalesTable,
  HistoryTable,
  Modal,
  Status,
  countRecordsIssues,
  buttonClass,
  secondaryClass,
  fieldClass,
} from "@/components/c2-workspace";
import {
  api,
  amount,
  money,
  number,
  query,
  useApi,
  usePeriod,
  type Evidence,
  type SalesRecord,
  type ValidationData,
  type UserInfo,
} from "@/lib/c2-client";
import { formatPeriodLabel, useLang } from "@/lib/c2-i18n";

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function getCurrentMaxMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function formatToIndonesianPeriod(val: string): string {
  if (!val) return "";
  const iso = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(val.trim());
  if (iso) {
    const monthIdx = Number(iso[2]) - 1;
    return `${MONTHS_ID[monthIdx]} ${iso[1]}`;
  }
  return val;
}

function toMonthInputValue(periodStr: string): string {
  if (!periodStr) return "";
  const parts = periodStr.trim().split(" ");
  if (parts.length === 2) {
    const idx = MONTHS_ID.findIndex((m) => m.toLowerCase() === parts[0].toLowerCase());
    if (idx >= 0) {
      const monthNum = String(idx + 1).padStart(2, "0");
      return `${parts[1]}-${monthNum}`;
    }
  }
  if (/^\d{4}-\d{2}$/.test(periodStr)) return periodStr;
  return "";
}

function isFuturePeriod(periodStr: string): boolean {
  const ym = toMonthInputValue(periodStr);
  if (!ym) return false;
  const maxYm = getCurrentMaxMonth();
  return ym > maxYm;
}

function translateServerError(text: string, isEn: boolean): string {
  if (!isEn) return text;
  return text
    .replace(/Baris\s+(\d+)\s*:\s*Header harus tepat (\d+) kolom/gi, "Row $1: Header must contain exactly $2 columns")
    .replace(/Header harus tepat (\d+) kolom/gi, "Header must contain exactly $1 columns")
    .replace(/Periode harus menjadi kolom pada setiap baris\.?/gi, "Periode must be included as a column on every row.")
    .replace(/Berkas yang sama sudah disimpan untuk periode ini\.?/gi, "The same file has already been saved for this period.")
    .replace(/Periode sudah divalidasi dan tidak dapat dimutasi\.?/gi, "This period has been validated and cannot be modified.")
    .replace(/Hanya CSV atau XLSX dengan tipe berkas yang sesuai dapat diunggah\.?/gi, "Only CSV or XLSX files with a valid file type can be uploaded.")
    .replace(/Isi Company Sales Report tidak valid\.?/gi, "Company Sales Report content is invalid.")
    .replace(/Ukuran berkas maksimum 25 MB\.?/gi, "Maximum file size is 25 MB.")
    .replace(/Berkas wajib dilampirkan\.?/gi, "A file attachment is required.")
    .replace(/\bBaris\s+(\d+)\s*:/gi, "Row $1:");
}

function UploadErrorNotice({ message, isEn }: { message: string; isEn: boolean }) {
  const headerMatch = message.match(/^(.*?kolom)\s*:\s*([\s\S]+)$/i);

  if (headerMatch) {
    const heading = translateServerError(headerMatch[1].trim(), isEn);
    const rest = headerMatch[2].trim();
    const sentenceSplit = rest.split(/(?<!No)\.\s+(?=[A-Z])/);
    const rawColumns = sentenceSplit[0] ?? "";
    const extraNotes = sentenceSplit
      .slice(1)
      .map((item) => translateServerError(item.trim(), isEn))
      .filter(Boolean);

    const columns = rawColumns
      .replace(/\.$/, "")
      .split(",")
      .map((col) => col.trim())
      .filter(Boolean);

    return (
      <Notice error>
        <div className="space-y-2.5">
          <p className="font-semibold">{heading}:</p>
          {columns.length > 0 && (
            <ol className="columns-1 gap-x-8 space-y-1 sm:columns-2 lg:columns-3">
              {columns.map((col, idx) => (
                <li key={`${col}-${idx}`} className="flex items-baseline gap-2 break-inside-avoid">
                  <span className="w-6 shrink-0 text-right font-medium tabular-nums">{idx + 1}.</span>
                  <span>{col}</span>
                </li>
              ))}
            </ol>
          )}
          {extraNotes.length > 0 && (
            <ul className="list-disc space-y-1 border-t border-red-200/80 pl-5 pt-2">
              {extraNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      </Notice>
    );
  }

  const translated = translateServerError(message, isEn);
  const points = translated
    .split(/\n+|;\s+|(?<!No)\.\s+(?=[A-Z])/)
    .map((item) => item.trim().replace(/\.$/, ""))
    .filter(Boolean);

  if (points.length > 1) {
    return (
      <Notice error>
        <ul className="list-disc space-y-1 pl-5">
          {points.map((point, idx) => (
            <li key={idx}>{point}.</li>
          ))}
        </ul>
      </Notice>
    );
  }

  return <Notice error>{translated}</Notice>;
}

function SuccessToast({
  title,
  lines,
  onClose,
}: {
  title: string;
  lines: string[];
  onClose: () => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-6 top-20 z-50 w-[min(92vw,380px)] rounded-xl border border-[#74d6a8] bg-[#d6efe2] px-4 py-3.5 shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-[#064e3b]">{title}</p>
          <div className="mt-1 space-y-0.5 text-sm leading-snug text-[#047857]">
            {lines.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="rounded-md p-1 text-[#064e3b]/70 transition-colors hover:bg-emerald-200/60 hover:text-[#064e3b]"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}

function FullPageDataUploadSkeleton() {
  const { isEn } = useLang();
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={isEn ? "Loading data upload" : "Memuat unggah data"}
      className="-mt-4 space-y-6 animate-[pulse_1.2s_ease-in-out_infinite]"
    >
      {/* 1. Skeleton Judul, Keterangan & Tombol Aksi */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-44 rounded bg-slate-200" />
          <div className="h-4 w-72 max-w-full rounded bg-slate-200/80" />
        </div>
        <div className="h-10 w-44 rounded-lg bg-slate-200" />
      </div>

      {/* 2. Skeleton Baris Filter */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="min-w-44 flex-1 space-y-2">
          <div className="h-3 w-16 rounded bg-slate-200" />
          <div className="h-[42px] w-full rounded-lg bg-slate-200/80" />
        </div>
        <div className="h-[42px] w-28 rounded-lg bg-slate-200/80" />
      </div>

      {/* 3. Skeleton Card Unggah Kalender */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 h-5 w-28 rounded bg-slate-200" />
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="h-3.5 w-36 rounded bg-slate-200/80" />
            <div className="h-10 w-52 rounded-lg bg-slate-200/80" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-48 rounded bg-slate-200/80" />
            <div className="ml-auto h-6 w-28 rounded-full bg-slate-200" />
          </div>
        </div>
        <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center">
          <div className="mx-auto mb-3 h-9 w-9 rounded-full bg-slate-200" />
          <div className="mx-auto h-4 w-64 rounded bg-slate-200" />
          <div className="mx-auto mt-2 h-3.5 w-80 max-w-full rounded bg-slate-200/70" />
          <div className="mx-auto mt-4 h-10 w-32 rounded-lg bg-slate-200" />
        </div>
        <div className="mt-4 h-3.5 w-5/6 rounded bg-slate-200/70" />
      </div>

      {/* 4. Skeleton Card Riwayat Unggahan */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 h-5 w-52 rounded bg-slate-200" />
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <div className="grid grid-cols-7 gap-4 bg-slate-50 px-4 py-3">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-3.5 rounded bg-slate-200" />
            ))}
          </div>
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 4 }).map((_, rowIdx) => (
              <div key={rowIdx} className="grid grid-cols-7 items-center gap-4 px-4 py-3.5">
                {Array.from({ length: 7 }).map((__, colIdx) => (
                  <div key={colIdx} className="h-3.5 rounded bg-slate-200/80" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface Draft {
  draftId: string;
  upload_id: string;
  period: string;
  records: SalesRecord[];
  warnings: string[];
}

export default function DataUploadPage() {
  const { lang, isEn } = useLang();
  const filter = usePeriod();
  const user = useApi<UserInfo>("/api/auth/me");
  const history = useApi<Evidence[]>(
    filter.period ? query("/api/v1/cost-evidence/history", { period: filter.period }) : null
  );
  const status = useApi<ValidationData>(
    filter.period ? query("/api/v1/cost-validation/summary", { period: filter.period }) : null
  );

  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [toastLines, setToastLines] = useState<string[] | null>(null);

  useEffect(() => {
    if (!toastLines) return;
    const timer = window.setTimeout(() => setToastLines(null), 2000);
    return () => window.clearTimeout(timer);
  }, [toastLines]);

  const maxAllowedMonth = useMemo(() => getCurrentMaxMonth(), []);
  const maxAllowedLabel = useMemo(
    () => formatPeriodLabel(formatToIndonesianPeriod(maxAllowedMonth), lang),
    [maxAllowedMonth, lang]
  );
  const currentMonthValue = useMemo(() => toMonthInputValue(filter.period), [filter.period]);
  const futureBlocked = useMemo(() => isFuturePeriod(filter.period), [filter.period]);

  const locked = Boolean(status.data?.validation?.is_validated);
  const isInitialLoading = filter.loading || status.loading || user.loading;

  const disabled =
    busy ||
    locked ||
    futureBlocked ||
    !filter.period ||
    isInitialLoading ||
    Boolean(status.error) ||
    !user.data;

  function changePeriod(value: string) {
    if (busy) return;
    const formatted = formatToIndonesianPeriod(value);
    const displayLabel = formatPeriodLabel(formatted, lang);
    setDraft(null);
    setFileName("");
    setNotice(undefined);

    if (isFuturePeriod(formatted)) {
      filter.setPeriod(formatted);
      setError(
        isEn
          ? `Period ${displayLabel} has not started yet. Data uploads are only allowed up to the current month (${maxAllowedLabel}).`
          : `Kalender ${displayLabel} belum berjalan. Unggahan data hanya diizinkan maksimal sampai bulan berjalan (${maxAllowedLabel}).`
      );
      return;
    }

    setError(undefined);
    filter.setPeriod(formatted);
  }

  async function preview(file: File | undefined) {
    if (!file || disabled) return;
    if (isFuturePeriod(filter.period)) {
      const displayPeriod = formatPeriodLabel(filter.period, lang);
      setError(
        isEn
          ? `Cannot upload data for a future month (${displayPeriod}). Maximum allowed period is ${maxAllowedLabel}.`
          : `Tidak dapat mengunggah data untuk bulan mendatang (${displayPeriod}). Maksimal kalender yang diizinkan adalah ${maxAllowedLabel}.`
      );
      return;
    }

    setError(undefined);
    setNotice(undefined);
    setDraft(null);
    setFileName(file.name);

    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      setError(
        isEn
          ? "Please select a Company Sales Report file in .csv or .xlsx format."
          : "Pilih berkas Laporan Penjualan Perusahaan berformat .csv atau .xlsx."
      );
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError(isEn ? "Maximum file size is 25 MB." : "Ukuran berkas maksimal 25 MB.");
      return;
    }

    const form = new FormData();
    form.set("file", file);
    form.set("period", formatToIndonesianPeriod(filter.period));

    setBusy(true);
    try {
      const res = await api<Draft>("/api/v1/cost-ingestion/upload", {
        method: "POST",
        body: form,
      });
      if (isFuturePeriod(res.period)) {
        const resDisplay = formatPeriodLabel(res.period, lang);
        setError(
          isEn
            ? `File rejected: File contents indicate a future month (${resDisplay}). Maximum allowed period is ${maxAllowedLabel}.`
            : `Berkas ditolak: Isi berkas menunjukkan bulan mendatang (${resDisplay}). Maksimal kalender yang diizinkan adalah ${maxAllowedLabel}.`
        );
        return;
      }
      setDraft(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : isEn ? "Failed to generate preview." : "Pratinjau gagal dibuat.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function commit() {
    if (!draft || busy || isFuturePeriod(draft.period)) return;
    setBusy(true);
    setError(undefined);
    try {
      const saved = await api<{ upload_id: string; inserted_rows: number }>("/api/v1/cost-ingestion/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId: draft.draftId }),
      });
      const totalRows = saved.inserted_rows ?? draft.records.length;
      const periodLabel = formatPeriodLabel(draft.period, lang);
      setNotice(
        isEn
          ? `Saved successfully: ${totalRows} rows. Upload ID: ${saved.upload_id}. Upload timestamp is recorded in history.`
          : `Penyimpanan berhasil: ${totalRows} baris. ID unggahan: ${saved.upload_id}. Waktu unggah tersedia pada riwayat.`
      );
      setToastLines(
        isEn
          ? [
              `You have successfully uploaded ${totalRows} rows for ${periodLabel}!`,
              "Please check the upload history table for details.",
            ]
          : [
              `Data sebanyak ${totalRows} baris untuk ${periodLabel} berhasil diunggah!`,
              "Silakan periksa tabel riwayat unggahan untuk detailnya.",
            ]
      );
      setDraft(null);
      setConfirm(false);
      history.reload();
      status.reload();
      filter.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : isEn ? "Save failed." : "Penyimpanan gagal.");
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  }

  const draftSum = (
    key: "sub_total" | "vat_amount" | "pph23_amount" | "others_cost" | "dip_iata_cost" | "total_cost"
  ) => draft?.records.reduce((total, row) => total + amount(row[key]), 0) ?? 0;

  const draftIssueCount = draft ? countRecordsIssues(draft.records) : 0;

  const draftKpiItems = draft
    ? [
        {
          label: isEn ? "1. Total Companies" : "1. Total Perusahaan",
          value: number(new Set(draft.records.map((row) => row.company_name)).size),
          detail: isEn
            ? `${number(draft.records.length)} valid transaction rows`
            : `${number(draft.records.length)} baris transaksi valid`,
          alert: false,
        },
        {
          label: isEn ? "2. Tax Base (DPP)" : "2. DPP (Dasar Pengenaan Pajak)",
          value: money(draftSum("sub_total")),
          detail: isEn ? "Tax calculation basis" : "Basis perhitungan pajak",
          alert: false,
        },
        {
          label: isEn ? "3. VAT (11%)" : "3. PPN (VAT 11%)",
          value: money(draftSum("vat_amount")),
          detail: isEn ? "Value-Added Tax" : "Pajak Pertambahan Nilai",
          alert: false,
        },
        {
          label: isEn ? "4. WHT PPh 23 (2%)" : "4. PPh 23 (2%)",
          value: money(draftSum("pph23_amount")),
          detail: isEn ? "Withheld by customer" : "Dipungut oleh pelanggan",
          alert: false,
        },
        {
          label: isEn ? "5. Others" : "5. Lain-lain",
          value: money(draftSum("others_cost")),
          detail: isEn ? "PPh 22 / PPh 26 / other costs" : "PPh 22 / PPh 26 / biaya lain",
          alert: false,
        },
        {
          label: "6. DIP IATA",
          value: money(draftSum("dip_iata_cost")),
          detail: isEn ? "IATA organization fees" : "Biaya organisasi IATA",
          alert: false,
        },
        {
          label: isEn ? "7. Total Monthly Cost" : "7. Total Biaya Bulanan",
          value: money(draftSum("total_cost")),
          detail: isEn ? "Accumulation of all costs" : "Akumulasi seluruh biaya",
          alert: false,
        },
        {
          label: isEn ? "8. Total Issues" : "8. Total Kendala",
          value: `${number(draftIssueCount)} ${isEn ? "Issues" : "Kendala"}`,
          detail:
            draftIssueCount > 0
              ? isEn
                ? "Review required in details"
                : "Perlu pemeriksaan pada rincian"
              : isEn
              ? "All transactions valid"
              : "Seluruh transaksi sesuai",
          alert: draftIssueCount > 0,
        },
      ]
    : [];

  return (
    <Workspace title="" description="">
      {toastLines && (
        <SuccessToast
          title={isEn ? "SUCCEED" : "BERHASIL"}
          lines={toastLines}
          onClose={() => setToastLines(null)}
        />
      )}

      {isInitialLoading && !(filter.error || status.error || user.error) ? (
        <FullPageDataUploadSkeleton />
      ) : (
        <>
          {/* Header Halaman (Rapat ke Atas, Tebal & Hitam, Seragam dengan Dashboard) */}
          <div className="-mt-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                {isEn ? "Data Upload" : "Unggah Data"}
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-700">
                {isEn
                  ? "Import monthly cost data via CSV or Excel"
                  : "Impor data biaya bulanan melalui CSV atau Excel"}
              </p>
            </div>
            <Link href="/evidence" className={secondaryClass}>
              {isEn ? "View Evidence" : "Lihat Bukti Dokumen"}
            </Link>
          </div>

          <Filters
            {...filter}
            periods={filter.periods.filter((p) => !isFuturePeriod(p))}
            loading={isInitialLoading || history.loading}
            onPeriod={changePeriod}
            refresh={() => {
              filter.reload();
              history.reload();
              status.reload();
            }}
          />

          <Card title={isEn ? "Calendar" : "Kalender"}>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <label className="text-xs font-semibold text-slate-600">
                {isEn ? "Report calendar" : "Kalender laporan"}
                <input
                  type="month"
                  value={currentMonthValue}
                  max={maxAllowedMonth}
                  className={`${fieldClass} mt-1.5`}
                  disabled={busy}
                  onChange={(event) => {
                    if (event.target.value) changePeriod(event.target.value);
                  }}
                />
              </label>
              <div className="text-sm text-slate-500">
                {user.data && (
                  <p>
                    {user.data.name} · {user.data.role}
                  </p>
                )}
                {status.data && (
                  <div className="mt-2">
                    <Status validated={locked} />
                  </div>
                )}
              </div>
            </div>

            {(filter.error || status.error || user.error) && (
              <LoadState
                loading={false}
                error={filter.error || status.error || user.error}
                onRetry={() => {
                  status.reload();
                  user.reload();
                }}
              />
            )}

            {locked && (
              <Notice>
                {isEn
                  ? "This period has been validated and locked. New uploads cannot be saved to a locked period."
                  : "Kalender ini telah disahkan dan dikunci. Unggahan baru tidak dapat disimpan pada kalender yang sudah terkunci."}
              </Notice>
            )}

            {futureBlocked && (
              <Notice error>
                {isEn
                  ? `Period ${formatPeriodLabel(filter.period, lang)} has not started yet. Uploads for future months are locked (maximum allowed period: ${maxAllowedLabel}).`
                  : `Kalender ${formatPeriodLabel(filter.period, lang)} belum berjalan. Sistem mengunci unggahan untuk bulan mendatang (maksimal kalender yang diizinkan: ${maxAllowedLabel}).`}
              </Notice>
            )}

            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!disabled) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                if (event.dataTransfer.files.length > 1) {
                  setError(isEn ? "Upload one file at a time." : "Unggah satu berkas setiap kali.");
                } else {
                  void preview(event.dataTransfer.files[0]);
                }
              }}
              className={`mt-4 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                dragging
                  ? "border-sky-600 bg-sky-100"
                  : disabled
                  ? "border-slate-200 bg-slate-100/70 opacity-75"
                  : "border-slate-300 bg-slate-50"
              }`}
            >
              <UploadCloud className="mx-auto mb-3 text-sky-700" size={36} />
              <p className="font-semibold text-slate-800">
                {isEn
                  ? "Drag & drop your Company Sales Report file here"
                  : "Tarik berkas Laporan Penjualan Perusahaan ke sini"}
              </p>
              <p className="mb-4 mt-2 text-sm text-slate-500">
                {isEn
                  ? "CSV or XLSX · max 25 MB · current or past months only"
                  : "CSV atau XLSX · maksimal 25 MB · maksimal periode bulan ini"}
              </p>
              <input
                ref={input}
                type="file"
                className="sr-only"
                accept=".csv,.xlsx"
                aria-label={isEn ? "Select Company Sales Report" : "Pilih Laporan Penjualan Perusahaan"}
                disabled={disabled}
                onChange={(event) => void preview(event.target.files?.[0])}
              />
              <button
                type="button"
                className={buttonClass}
                disabled={disabled}
                onClick={() => input.current?.click()}
              >
                {busy ? (isEn ? "Processing…" : "Memproses…") : isEn ? "Choose file" : "Pilih berkas"}
              </button>
              {fileName && <p className="mt-3 break-all text-sm font-medium text-slate-700">{fileName}</p>}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              {isEn
                ? "Required columns: Period, Job Number, Company, MAWB No., CW, Destination, Invoice Nominal, Tax Base (Sub Total), VAT (11%), WHT PPh 23, Others, DIP IATA, Total Cost, and Profit."
                : "Kolom wajib: Kalender, Nomor Job, Perusahaan, No. MAWB, CW, Tujuan, Nominal Invoice, DPP (Sub Total), PPN (VAT 11%), PPh 23, Lain-lain, DIP IATA, Total Biaya, dan Keuntungan."}
            </p>
          </Card>

          {error && <UploadErrorNotice message={error} isEn={isEn} />}
          {notice && <Notice>{notice}</Notice>}

          {draft && (
            <>
              {/* 8 Tile KPI Pratinjau (Putih Bersih Tanpa Garis Biru di Atas) */}
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {draftKpiItems.map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-xl border bg-white px-5 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-shadow hover:shadow-[0_4px_14px_rgba(15,23,42,0.08)] ${
                      item.alert ? "border-rose-200 bg-rose-50/30" : "border-slate-100"
                    }`}
                  >
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                    <p
                      className={`mt-2 text-lg font-bold tracking-tight sm:text-xl ${
                        item.alert ? "text-rose-600" : "text-slate-900"
                      }`}
                    >
                      {item.value}
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-400">{item.detail}</p>
                  </div>
                ))}
              </div>

              {draft.warnings?.map((warning, index) => (
                <Notice key={index}>{warning}</Notice>
              ))}
              <Card
                title={
                  isEn
                    ? `14-Column Preview · ${formatPeriodLabel(draft.period, lang)}`
                    : `Pratinjau 14 Kolom · ${formatPeriodLabel(draft.period, lang)}`
                }
                action={
                  <button
                    type="button"
                    className={buttonClass}
                    disabled={busy || locked || futureBlocked}
                    onClick={() => setConfirm(true)}
                  >
                    {isEn ? "Confirm Save" : "Konfirmasi Penyimpanan"}
                  </button>
                }
              >
                <SalesTable records={draft.records} />
              </Card>
            </>
          )}

          <Card title={isEn ? "Calendar Upload History" : "Riwayat Unggahan Kalender"}>
            <LoadState
              loading={history.loading}
              error={history.error}
              onRetry={history.reload}
              variant="table-inner"
              rows={4}
            />
            {!history.loading && history.data && <HistoryTable rows={history.data} />}
          </Card>

          {confirm && draft && (
            <Modal
              title={
                isEn
                  ? "Confirm Company Sales Report Save"
                  : "Konfirmasi Penyimpanan Laporan Penjualan Perusahaan"
              }
              onClose={() => setConfirm(false)}
              busy={busy}
            >
              <p className="text-sm leading-relaxed text-slate-700">
                {isEn ? (
                  <>
                    Save <strong>{draft.records.length} rows</strong> from <strong>{fileName}</strong> for period{" "}
                    <strong>{formatPeriodLabel(draft.period, lang)}</strong>? Cost records and upload history will be
                    saved together.
                  </>
                ) : (
                  <>
                    Simpan <strong>{draft.records.length} baris</strong> dari <strong>{fileName}</strong> untuk
                    kalender <strong>{formatPeriodLabel(draft.period, lang)}</strong>? Data biaya dan riwayat unggahan
                    akan disimpan bersama.
                  </>
                )}
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" className={secondaryClass} disabled={busy} onClick={() => setConfirm(false)}>
                  {isEn ? "Back to preview" : "Kembali ke pratinjau"}
                </button>
                <button type="button" className={buttonClass} disabled={busy} onClick={() => void commit()}>
                  {busy ? (isEn ? "Saving…" : "Menyimpan…") : isEn ? "Save data" : "Simpan data"}
                </button>
              </div>
            </Modal>
          )}
        </>
      )}
    </Workspace>
  );
}