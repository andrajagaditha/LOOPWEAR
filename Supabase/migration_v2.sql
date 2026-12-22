-- =====================================================================
-- LOOPWEAR — MIGRATION V2
-- Jalankan SETELAH migration.sql, di Supabase → SQL Editor → Run.
-- Isi: (1) ukuran & kategori baru (sepatu, celana angka, dll)
--      (2) tabel orders untuk pembayaran QRIS Midtrans
-- =====================================================================

-- 1. KATEGORI BARU (tambah 'sepatu') & UKURAN FLEKSIBEL ----------------
alter table public.items drop constraint if exists items_category_check;
alter table public.items drop constraint if exists items_size_check;

alter table public.items add constraint items_category_check
  check (category in ('atasan', 'bawahan', 'jaket/outerwear', 'dress', 'sepatu', 'aksesori'));

-- Ukuran sekarang bisa huruf (S, M, L), angka (30, 42), atau 'All Size'.
-- Daftar pilihan yang valid dikontrol dari dropdown di frontend (src/lib/catalog.js).
alter table public.items add constraint items_size_check
  check (char_length(size) between 1 and 12);

-- 2. TABEL ORDERS ------------------------------------------------------
create table if not exists public.orders (
  id uuid default gen_random_uuid() primary key,      -- dipakai juga sebagai order_id di Midtrans
  item_id uuid references public.items(id) on delete set null,
  buyer_id uuid references public.profiles(id) on delete cascade not null,
  seller_id uuid references public.profiles(id) on delete cascade not null,
  item_title text not null,                           -- snapshot, karena item 'sold' tidak terlihat pembeli
  meeting_point_name text,
  amount integer not null check (amount > 0),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'expired', 'failed')),
  qr_string text,
  qr_url text,
  midtrans_transaction_id text,
  expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz default now()
);

-- Satu barang hanya boleh punya SATU order pending (mencegah 2 pembeli membayar barang yang sama)
create unique index if not exists orders_one_pending_per_item
  on public.orders (item_id) where status = 'pending';

create index if not exists orders_buyer_idx on public.orders (buyer_id, created_at desc);
create index if not exists orders_seller_idx on public.orders (seller_id, created_at desc);

-- 3. RLS ORDERS --------------------------------------------------------
-- Klien hanya boleh MEMBACA order miliknya. Insert/update dilakukan server
-- (api/*.js) memakai service role key, sehingga status pembayaran tidak bisa dipalsukan dari browser.
alter table public.orders enable row level security;

drop policy if exists "Pembeli dan penjual dapat melihat order miliknya" on public.orders;
create policy "Pembeli dan penjual dapat melihat order miliknya"
  on public.orders for select to authenticated
  using (auth.uid() = buyer_id or auth.uid() = seller_id);
