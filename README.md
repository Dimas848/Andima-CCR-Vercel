ANDIMA Logistics Suite — CCR Cost Control (Squad C2)Modul Cost Control & Reconciliation (CCR — Squad C2) untuk PT Andima TransportIndo. Aplikasi web berbasis Next.js ini digunakan untuk mengimpor laporan penjualan/biaya bulanan (Company Sales Report), memvalidasi nama perusahaan terhadap master data, menelusuri komponen pajak, mengunci data bulanan, serta mengekspor laporan Excel dan CSV untuk kebutuhan analisis dan audit.Demo Aplikasi: andima-ccr-vercel.vercel.appFitur UtamaDashboard: Menampilkan ringkasan 6 KPI pajak dan biaya bulanan (Tax Base (DPP), VAT (11% + 1.1%), WHT PPh 23 (2%), Others Tax, DIP IATA, dan Total Tax Paid) lengkap dengan filter periode serta pengalih bahasa EN / ID.Data Upload: Mendukung impor berkas Company Sales Report berformat .csv atau .xlsx (14 kolom baku, ukuran maksimal 25 MB) dengan validasi ketat terhadap master pelanggan aktif Squad A1 (public.a1_customers), proteksi duplikasi berkas per periode (period_month + file_sha256), penguncian unggahan bulan mendatang, serta pratinjau 14 kolom dan 6 kartu KPI sebelum simpan permanen.Tax Component Tracing: Menyediakan penelusuran komponen pajak dengan penyaring multi-kriteria (Period, Company, Destination), 6 kartu KPI, 3 tabel berpaginasi (Breakdown per Company, Company Sales Report Transaction Details, dan Tax Aggregation per Company), serta modal rincian per perusahaan.Evidence: Menampilkan riwayat dokumen bukti transaksi yang telah diunggah lengkap dengan stempel waktu (timestamp) dan pengunggah.Validation: Menyediakan verifikasi kelengkapan dokumen, pengesahan dan penguncian periode (Validate & Lock Data) berbasis peran (Manager of Accounting, Tax Manager, dan Director of Finance, Accounting & Digital Transformation), serta jejak audit (Validation Audit Trail).Report (Export): Menghasilkan laporan Excel 3 lembar (.xlsx) (Company Summary & Share, Customer Cost & Tax Breakdown, Evidence Timestamps & Validation Status) dan CSV rincian 14 kolom (.csv) untuk periode yang telah disahkan, disertai riwayat unduhan ulang.Arsitektur & Tech StackKomponenTeknologiFramework & UINext.js (App Router), React, TypeScript, Tailwind CSS, Lucide IconsDatabase Modul C2Neon PostgreSQL (neondb, schema public) via Prisma ORM (6.19.3)Autentikasi & StorageSupabase Auth (utils/supabase/) dan Supabase Storage (bucket c2-company-sales-reports)Master Data PelangganTabel public.a1_customers milik Squad A1 (read-only sebagai Single Source of Truth)Format Berkas Unggahan (14 Kolom Baku)Berkas CSV/XLSX yang diunggah melalui menu Data Upload harus memuat tepat 14 kolom berikut dengan urutan tetap:PeriodeJob NumberCompanyMAWB No.CWDESTInvoice NominalSub TotalVATCost PPH 23OthersDIP IATATotal CostProfitStruktur ProyekAndima-CCR/
├── app/
│   ├── dashboard/          # Ringkasan KPI bulanan
│   ├── data-upload/        # Impor & pratinjau CSV/XLSX 14 kolom
│   ├── tax-tracing/        # Penelusuran komponen pajak & 3 tabel berpaginasi
│   ├── evidence/           # Riwayat bukti dokumen unggahan
│   ├── validation/         # Pengesahan, penguncian periode, & audit trail
│   ├── export-report/      # Pratinjau & ekspor Excel (.xlsx) / CSV (.csv)
│   └── api/                # Route Handlers (/api/auth/me, /api/v1/cost-*)
├── components/
│   ├── sidebar.tsx         # Navigasi sidebar, topbar breadcrumb, toggle EN/ID, & notifikasi
│   └── c2-workspace.tsx    # Komponen UI bersama (Workspace, Card, Modal, Tabel)
├── lib/
│   ├── prisma.ts           # Prisma Client singleton (Neon PostgreSQL)
│   ├── c2-client.ts        # Helper fetch API, formatting mata uang, & tipe data
│   ├── c2-i18n.ts          # Utilitas dwibahasa EN / ID & format tanggal/periode
│   └── c2/                 # Logika backend (server.ts, parser.ts)
├── prisma/
│   └── schema.prisma       # Definisi model tabel c2_* (tanpa mengubah tabel squad lain)
└── utils/
    └── supabase/           # Konfigurasi Supabase Auth & Storage
Cara Menjalankan di Lokal1. PrasyaratNode.js versi 20 atau lebih barunpmAkses kredensial database Neon PostgreSQL dan proyek Supabase2. Instalasi Dependensinpm install
3. Konfigurasi Environment VariablesBuat file .env (untuk Prisma) dan .env.local (untuk Next.js) di folder root proyek dengan variabel berikut:# Neon PostgreSQL (Database C2)
DATABASE_URL="postgresql://USER:PASSWORD@HOST-POOLER/neondb?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@HOST-DIRECT/neondb?sslmode=require"

# Supabase (Auth & Storage)
NEXT_PUBLIC_SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR-SUPABASE-ANON-KEY"
SUPABASE_SERVICE_ROLE_KEY="YOUR-SUPABASE-SERVICE-ROLE-KEY"
Catatan Keamanan: Jangan pernah melakukan commit file .env atau .env.local ke repository Git.4. Generate Prisma Clientnpx prisma generate
Penting (Shared Database): Database Neon digunakan bersama lintas squad (a1_*, b1_*, c1_*, c2_*, d1_*). Jangan menjalankan npx prisma db push --force-reset atau npx prisma migrate reset. Tabel public.a1_customers hanya dibaca secara read-only.5. Jalankan Server Pengembangannpm run dev
Buka http://localhost:3000 di browser.Pemeriksaan & Deployment (Vercel)Sebelum melakukan deploy, jalankan pemeriksaan tipe TypeScript:npx tsc --noEmit
Untuk deployment di Vercel:Pastikan script "postinstall": "prisma generate" tersedia di package.json.Tambahkan seluruh variabel DATABASE_URL, DIRECT_URL, dan variabel Supabase ke Vercel Environment Variables.Pastikan folder utils/supabase/ tetap dipertahankan karena digunakan untuk proses login, registrasi, logout, dan penyimpanan berkas CSV/XLSX.