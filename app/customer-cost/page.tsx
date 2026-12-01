"use client";

import { useMemo, useState } from "react";
import {
  Workspace,
  Filters,
  LoadState,
  Card,
  Kpis,
  SummaryTable,
  SalesTable,
  Modal,
  Notice,
  countRecordsIssues,
} from "@/components/c2-workspace";
import {
  amount,
  money,
  number,
  query,
  useApi,
  useFilter,
  usePeriod,
  type CustomerData,
} from "@/lib/c2-client";
import { formatPeriodLabel, useLang } from "@/lib/c2-i18n";

function FullPageCustomerCostSkeleton() {
  const { isEn } = useLang();
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={isEn ? "Loading customer cost" : "Memuat biaya pelanggan"}
      className="-mt-4 space-y-6 animate-[pulse_1.2s_ease-in-out_infinite]"
    >
      {/* 1. Skeleton Judul & Subjudul */}
      <div className="space-y-2">
        <div className="h-8 w-52 rounded bg-slate-200" />
        <div className="h-4 w-56 rounded bg-slate-200/80" />
      </div>

      {/* 2. Skeleton Baris Filter (Periode, Perusahaan, Muat Ulang) */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="min-w-44 flex-1 space-y-2">
          <div className="h-3 w-16 rounded bg-slate-200" />
          <div className="h-[42px] w-full rounded-lg bg-slate-200/80" />
        </div>
        <div className="min-w-44 flex-1 space-y-2">
          <div className="h-3 w-20 rounded bg-slate-200" />
          <div className="h-[42px] w-full rounded-lg bg-slate-200/80" />
        </div>
        <div className="h-[42px] w-28 rounded-lg bg-slate-200/80" />
      </div>

      {/* 3. Skeleton 8 Tile KPI (Putih Bersih Tanpa Garis Biru di Atas) */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-100 bg-white px-5 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.05)]"
          >
            <div className="h-3.5 w-36 rounded bg-slate-200/80" />
            <div className="mt-3 h-7 w-40 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-28 rounded bg-slate-200/70" />
          </div>
        ))}
      </div>

      {/* 4. Skeleton Card Rincian Per Perusahaan */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 h-5 w-48 rounded bg-slate-200" />
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <div className="grid grid-cols-8 gap-4 bg-slate-50 px-4 py-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-3.5 rounded bg-slate-200" />
            ))}
          </div>
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 5 }).map((_, rowIdx) => (
              <div key={rowIdx} className="grid grid-cols-8 items-center gap-4 px-4 py-3.5">
                <div className="space-y-1.5">
                  <div className="h-3 w-16 rounded bg-slate-200/80" />
                  <div className="h-3.5 w-32 rounded bg-slate-200" />
                </div>
                {Array.from({ length: 7 }).map((__, colIdx) => (
                  <div key={colIdx} className="ml-auto h-3.5 w-20 rounded bg-slate-200/80" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Skeleton Card Rincian Transaksi */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 h-5 w-72 rounded bg-slate-200" />
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <div className="grid grid-cols-8 gap-4 bg-slate-50 px-4 py-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-3.5 rounded bg-slate-200" />
            ))}
          </div>
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 6 }).map((_, rowIdx) => (
              <div key={rowIdx} className="grid grid-cols-8 items-center gap-4 px-4 py-3.5">
                {Array.from({ length: 8 }).map((__, colIdx) => (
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

export default function CustomerCostPage() {
  const { lang, isEn } = useLang();
  const filter = usePeriod();
  const [company, setCompany] = useFilter("company");
  const [detail, setDetail] = useState<string | null>(null);

  const all = useApi<CustomerData>(
    filter.period ? query("/api/v1/cost-analytics/customers", { period: filter.period, company: "ALL" }) : null
  );

  const data = all.data;
  const isLoading = filter.loading || all.loading;
  const loadError = filter.error || all.error;

  const allCompanies = useMemo(() => data?.companies ?? [], [data?.companies]);
  const rows = useMemo(() => {
    if (company === "ALL") return allCompanies;
    return allCompanies.filter((row) => row.company_name === company);
  }, [allCompanies, company]);

  const records = useMemo(() => {
    const allRecords = data?.records ?? [];
    if (company === "ALL") return allRecords;
    return allRecords.filter((row) => row.company_name === company);
  }, [data?.records, company]);

  const sum = (
    key: "sum_sub_total" | "sum_vat" | "sum_pph23" | "sum_others" | "sum_dip_iata" | "sum_total_cost"
  ) => rows.reduce((total, row) => total + amount(row[key]), 0);

  const issueCount = useMemo(() => countRecordsIssues(records), [records]);

  return (
    <Workspace title="" description="">
      {isLoading && !loadError ? (
        <FullPageCustomerCostSkeleton />
      ) : (
        <>
          {/* Header Halaman (Rapat ke Atas, Tebal & Hitam, Sesuai Figma) */}
          <div className="-mt-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                {isEn ? "Customer Cost" : "Biaya Pelanggan"}
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-700">
                {isEn ? "Cost and transaction details" : "Detail biaya dan transaksi"}
              </p>
            </div>
          </div>

          <Filters
            {...filter}
            loading={isLoading}
            onPeriod={(value) => {
              filter.setPeriod(value);
              setDetail(null);
            }}
            company={company}
            companies={allCompanies}
            onCompany={(value) => {
              setCompany(value);
              setDetail(null);
            }}
            refresh={() => {
              filter.reload();
              all.reload();
            }}
          />

          {loadError && <LoadState loading={false} error={loadError} onRetry={all.reload} />}

          {!filter.period && !loadError && (
            <Notice>{isEn ? "No monthly cost data available yet." : "Belum ada data biaya bulanan."}</Notice>
          )}

          {!loadError && data && (
            <>
              <Kpis
                items={[
                  {
                    label: isEn ? "1. Total Companies" : "1. Total Perusahaan",
                    value: number(rows.length),
                    detail: isEn ? "Customers in period" : "Pelanggan dalam periode",
                  },
                  {
                    label: isEn ? "2. Tax Base (DPP)" : "2. DPP (Dasar Pengenaan Pajak)",
                    value: money(sum("sum_sub_total")),
                    detail: isEn ? "Tax calculation basis" : "Basis perhitungan pajak",
                  },
                  {
                    label: isEn ? "3. VAT (11%)" : "3. PPN (VAT 11%)",
                    value: money(sum("sum_vat")),
                    detail: isEn ? "Value-Added Tax" : "Pajak Pertambahan Nilai",
                  },
                  {
                    label: isEn ? "4. WHT PPh 23 (2%)" : "4. PPh 23 (2%)",
                    value: money(sum("sum_pph23")),
                    detail: isEn ? "Withheld by customer" : "Dipungut oleh pelanggan",
                  },
                  {
                    label: isEn ? "5. Others" : "5. Lain-lain",
                    value: money(sum("sum_others")),
                    detail: isEn ? "PPh 22 / PPh 26 / other costs" : "PPh 22 / PPh 26 / biaya lain",
                  },
                  {
                    label: "6. DIP IATA",
                    value: money(sum("sum_dip_iata")),
                    detail: isEn ? "IATA organization fees" : "Biaya organisasi IATA",
                  },
                  {
                    label: isEn ? "7. Total Monthly Cost" : "7. Total Biaya Bulanan",
                    value: money(sum("sum_total_cost")),
                    detail: isEn ? "Accumulation of all costs" : "Akumulasi seluruh biaya",
                  },
                  {
                    label: isEn ? "8. Total Issues" : "8. Total Kendala",
                    value: `${number(issueCount)} ${isEn ? "Issues" : "Kendala"}`,
                    detail:
                      issueCount > 0
                        ? isEn
                          ? "Review required in details"
                          : "Perlu pemeriksaan pada rincian"
                        : isEn
                        ? "All transactions valid"
                        : "Seluruh transaksi sesuai",
                    alert: issueCount > 0,
                  },
                ]}
              />

              <Card title={isEn ? "Breakdown per Company" : "Rincian Per Perusahaan"}>
                <SummaryTable rows={rows} detail={(row) => setDetail(row.company_name)} />
              </Card>

              <Card
                title={
                  isEn
                    ? "Company Sales Report Transaction Details"
                    : "Rincian Transaksi Laporan Penjualan Perusahaan"
                }
              >
                <SalesTable records={records} />
              </Card>
            </>
          )}

          {detail && data && (
            <Modal
              title={`${detail} · ${formatPeriodLabel(filter.period, lang)}`}
              onClose={() => setDetail(null)}
            >
              <SalesTable records={records.filter((row) => row.company_name === detail)} />
            </Modal>
          )}
        </>
      )}
    </Workspace>
  );
}