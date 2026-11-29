import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import ItemCard from '../components/ItemCard';

export default function Home() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // State Filter & Pencarian
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [size, setSize] = useState('');
  const [condition, setCondition] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchItems = async () => {
      setLoading(true);
      let query = supabase
        .from('items')
        .select('*, meeting_points(name), item_images(image_url, sort_order)')
        .eq('status', 'available');

      if (search.trim()) query = query.ilike('title', `%${search.trim()}%`);
      if (category) query = query.eq('category', category);
      if (size) query = query.eq('size', size);
      if (condition) query = query.eq('condition', condition);
      if (maxPrice) query = query.lte('price', Number(maxPrice));

      if (sortBy === 'cheapest') {
        query = query.order('price', { ascending: true });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      const { data } = await query;
      setItems(data || []);
      setLoading(false);
    };

    fetchItems();
  }, [user, search, category, size, condition, maxPrice, sortBy]);

  if (!user) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200 p-8 sm:p-14 text-center max-w-2xl mx-auto mt-8 shadow-sm">
        <span className="inline-block bg-orange-100 text-[#F26A2A] text-xs font-bold px-3 py-1 rounded-full mb-3">
          KHUSUS MAHASISWA SATU KAMPUS
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 leading-tight">
          Tukar Gaya, Hemat Biaya dengan <span className="text-[#C00000]">LOOPWEAR</span>
        </h1>
        <p className="text-stone-600 mt-3 text-sm sm:text-base">
          Jual beli pakaian preloved aman sesama mahasiswa. Tanpa ongkir, langsung COD di area kampus!
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/register"
            className="bg-[#C00000] hover:bg-[#a30000] text-white font-bold px-6 py-3 rounded-full transition"
          >
            Daftar Pakai Email Kampus
          </Link>
          <Link
            to="/login"
            className="bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold px-6 py-3 rounded-full transition"
          >
            Sudah Punya Akun
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pencarian & Filter */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari kemeja, jaket, hoodie, dress..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#C00000]"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-sm">
          <select
            className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Semua Kategori</option>
            <option value="atasan">Atasan</option>
            <option value="bawahan">Bawahan</option>
            <option value="jaket/outerwear">Jaket / Outerwear</option>
            <option value="dress">Dress</option>
            <option value="aksesori">Aksesori</option>
          </select>

          <select
            className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
            value={size}
            onChange={(e) => setSize(e.target.value)}
          >
            <option value="">Semua Ukuran</option>
            {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
          >
            <option value="">Semua Kondisi</option>
            <option value="seperti baru">Seperti Baru</option>
            <option value="baik">Baik</option>
            <option value="cukup">Cukup</option>
          </select>

          <input
            type="number"
            placeholder="Maks. Harga (Rp)"
            className="px-3 py-2 rounded-xl border border-stone-200"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />

          <select
            className="col-span-2 sm:col-span-1 px-3 py-2 rounded-xl border border-stone-200 bg-white font-medium"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Urut: Terbaru</option>
            <option value="cheapest">Urut: Termurah</option>
          </select>
        </div>
      </div>

      {/* Grid Produk */}
      {loading ? (
        <div className="text-center py-16 text-stone-500">Memuat katalog pakaian...</div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <SlidersHorizontal className="w-8 h-8 text-stone-400 mx-auto mb-2" />
          <p className="font-bold text-stone-800">Belum ada barang</p>
          <p className="text-sm text-stone-500 mt-1">
            Coba ubah filter pencarian atau jadilah yang pertama mengunggah pakaian!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
