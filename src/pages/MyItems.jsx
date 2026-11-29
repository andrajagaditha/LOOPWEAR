import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Trash2, Edit3, PlusCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function MyItems() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState(null);

  const fetchMyItems = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('items')
      .select('*, meeting_points(name), item_images(image_url, sort_order)')
      .eq('seller_id', user.id)
      .order('created_at', { ascending: false });

    setItems(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchMyItems();
  }, [user]);

  const markAsSold = async (id) => {
    await supabase.from('items').update({ status: 'sold' }).eq('id', id);
    fetchMyItems();
  };

  const deleteItem = async (id) => {
    if (!window.confirm('Yakin ingin menghapus pakaian ini?')) return;
    await supabase.from('items').delete().eq('id', id);
    fetchMyItems();
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    await supabase
      .from('items')
      .update({
        title: editingItem.title,
        price: Number(editingItem.price),
        description: editingItem.description,
      })
      .eq('id', editingItem.id);
    setEditingItem(null);
    fetchMyItems();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Barang Saya</h1>
          <p className="text-sm text-stone-500">Kelola daftar pakaian preloved yang Anda jual.</p>
        </div>
        <Link
          to="/jual"
          className="inline-flex items-center gap-1.5 bg-[#C00000] text-white text-sm font-semibold px-4 py-2.5 rounded-full"
        >
          <PlusCircle className="w-4 h-4" />
          Tambah Barang
        </Link>
      </div>

      {/* Modal Edit Singkat */}
      {editingItem && (
        <form onSubmit={saveEdit} className="bg-white p-5 rounded-2xl border-2 border-[#F26A2A] space-y-3">
          <h2 className="font-bold text-stone-900">Edit Detail Barang</h2>
          <input
            type="text"
            required
            className="w-full px-3 py-2 rounded-xl border border-stone-300"
            value={editingItem.title}
            onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
          />
          <input
            type="number"
            required
            className="w-full px-3 py-2 rounded-xl border border-stone-300"
            value={editingItem.price}
            onChange={(e) => setEditingItem({ ...editingItem, price: e.target.value })}
          />
          <textarea
            rows={2}
            className="w-full px-3 py-2 rounded-xl border border-stone-300"
            value={editingItem.description}
            onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
          />
          <div className="flex gap-2">
            <button type="submit" className="bg-[#C00000] text-white text-sm font-semibold px-4 py-2 rounded-xl">
              Simpan Perubahan
            </button>
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="bg-stone-100 text-stone-700 text-sm font-semibold px-4 py-2 rounded-xl"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-12 text-center text-stone-500">Memuat barang Anda...</div>
      ) : items.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-stone-200 text-center">
          <p className="font-bold text-stone-800">Belum ada barang yang dijual</p>
          <p className="text-sm text-stone-500 mt-1">Mulai unggah pakaian yang sudah jarang dipakai.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const thumb = item.item_images?.[0]?.image_url || 'https://placehold.co/200x200?text=LOOPWEAR';
            return (
              <div
                key={item.id}
                className="bg-white p-4 rounded-2xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <img src={thumb} alt={item.title} className="w-16 h-16 rounded-xl object-cover bg-stone-100" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-stone-900">{item.title}</h3>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          item.status === 'sold'
                            ? 'bg-stone-200 text-stone-600'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {item.status === 'sold' ? 'Terjual' : 'Tersedia'}
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-[#C00000]">
                      Rp {Number(item.price).toLocaleString('id-ID')}
                    </p>
                    <p className="text-xs text-stone-500">Ukuran {item.size} • COD {item.meeting_points?.name}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.status === 'available' && (
                    <>
                      <button
                        onClick={() => markAsSold(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-3 py-2 rounded-xl"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Tandai Terjual
                      </button>
                      <button
                        onClick={() => setEditingItem(item)}
                        className="inline-flex items-center gap-1 text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 px-3 py-2 rounded-xl"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 px-3 py-2 rounded-xl"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
