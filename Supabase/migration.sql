-- 1. TABEL PROFILES
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null default '',
  major text not null default '',
  whatsapp_number text not null default '',
  created_at timestamptz default now()
);

-- 2. TABEL MEETING_POINTS (Titik Temu COD Kampus)
create table public.meeting_points (
  id serial primary key,
  name text not null unique
);

-- 3. TABEL ITEMS (Produk Preloved)
create table public.items (
  id uuid default gen_random_uuid() primary key,
  seller_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  category text not null check (category in ('atasan', 'bawahan', 'jaket/outerwear', 'dress', 'aksesori')),
  size text not null check (size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  condition text not null check (condition in ('seperti baru', 'baik', 'cukup')),
  price integer not null check (price >= 0),
  description text not null default '',
  meeting_point_id integer references public.meeting_points(id) not null,
  status text not null default 'available' check (status in ('available', 'sold')),
  created_at timestamptz default now()
);

-- 4. TABEL ITEM_IMAGES (Foto Produk 1-4 Gambar)
create table public.item_images (
  id uuid default gen_random_uuid() primary key,
  item_id uuid references public.items(id) on delete cascade not null,
  image_url text not null,
  sort_order integer not null default 0
);

-- 5. TRIGGER PEMBUATAN PROFIL OTOMATIS SAAT REGISTRASI
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, major, whatsapp_number)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'major', ''),
    coalesce(new.raw_user_meta_data->>'whatsapp_number', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 6. AKTIFKAN ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.meeting_points enable row level security;
alter table public.items enable row level security;
alter table public.item_images enable row level security;

-- Policies Profiles
create policy "Profil dapat dilihat pengguna login"
  on public.profiles for select to authenticated using (true);

create policy "Pemilik dapat mengubah profilnya sendiri"
  on public.profiles for update to authenticated using (auth.uid() = id);

-- Policies Meeting Points
create policy "Titik temu dapat dibaca semua orang"
  on public.meeting_points for select using (true);

-- Policies Items
create policy "Pengguna login melihat item available atau miliknya"
  on public.items for select to authenticated
  using (status = 'available' or seller_id = auth.uid());

create policy "Pemilik dapat menambah item"
  on public.items for insert to authenticated
  with check (auth.uid() = seller_id);

create policy "Pemilik dapat mengubah item miliknya"
  on public.items for update to authenticated
  using (auth.uid() = seller_id);

create policy "Pemilik dapat menghapus item miliknya"
  on public.items for delete to authenticated
  using (auth.uid() = seller_id);

-- Policies Item Images
create policy "Gambar item dapat dilihat pengguna login"
  on public.item_images for select to authenticated using (true);

create policy "Pemilik item dapat menambah gambar"
  on public.item_images for insert to authenticated
  with check (
    exists (
      select 1 from public.items
      where items.id = item_images.item_id and items.seller_id = auth.uid()
    )
  );

create policy "Pemilik item dapat menghapus gambar"
  on public.item_images for delete to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id = item_images.item_id and items.seller_id = auth.uid()
    )
  );

-- 7. STORAGE BUCKET PUBLIK "item-images"
insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', true)
on conflict (id) do nothing;

create policy "Gambar produk dapat diakses publik"
  on storage.objects for select using (bucket_id = 'item-images');

create policy "Pengguna login dapat upload gambar produk"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'item-images');

create policy "Pemilik dapat menghapus gambar produknya"
  on storage.objects for delete to authenticated
  using (bucket_id = 'item-images' and auth.uid() = owner);

-- 8. SEED DATA TITIK TEMU COD KAMPUS
insert into public.meeting_points (name) values
  ('Gerbang Utama Kampus'),
  ('Perpustakaan Pusat'),
  ('Kantin Utama'),
  ('Lobi Fakultas Ekonomi & Bisnis'),
  ('Student Center / Masjid Kampus')
on conflict (name) do nothing;
