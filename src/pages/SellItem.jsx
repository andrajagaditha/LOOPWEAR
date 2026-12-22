import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, X } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, getDefaultSize, isValidSize } from '../lib/catalog';
import SizeOptions from '../components/SizeOptions';

export default function SellItem() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [meetingPoints, setMeetingPoints] = useState([]);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    category: 'atasan',
    size: 'M',
    condition: 'baik',
    price: '',
    description: '',
    meeting_point_id: '',
  });

  // Ganti kategori → ukuran ikut menyesuaikan (mis. sepatu: 35–46)
  const handleCategoryChange = (category) => {
    setForm((prev) => ({ ...prev, category, size: getDefaultSize(category) }));
  };

  useEffect(() => {
    supabase
      .from('meeting_points')
      .select('*')
      .then(({ data }) => {
        setMeetingPoints(data || []);
        if (data?.length) {
          setForm((prev) => ({ ...prev, meeting_point_id: data[0].id }));
        }
      });
  }, []);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    if (files.length + selected.length > 4) {
      setError('Maksimal 4 foto per produk.');
      return;
    }
    setError('');
    const updatedFiles = [...files, ...selected];
    setFiles(updatedFiles);
    setPreviews(updatedFiles.map((file) => URL.createObjectURL(file)));
  };

  const removeImage = (index) => {
    const updatedFiles = files.filter((_, i) => i !== index);
    setFiles(updatedFiles);
    setPreviews(updatedFiles.map((file) => URL.createObjectURL(file)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!profile?.whatsapp_number) {
      setError('Isi nomor WhatsApp Anda terlebih dahulu di halaman Profil sebelum menjual barang.');
      return;
    }

    if (!isValidSize(form.category, form.size)) {
      setError('Ukuran tidak sesuai dengan kategori yang dipilih.');
      return;
    }

    if (Number(form.price) < 1000) {
      setError('Harga minimal Rp 1.000.');
      return;
    }

    if (files.length < 1 || files.length > 4) {
      setError('Unggah minimal 1 dan maksimal 4 foto pakaian.');
      return;
    }

    setSubmitting(true);
    try {
      // 1. Insert data item
      const { data: newItem, error: itemError } = await supabase
        .from('items')
        .insert({
          seller_id: user.id,
          title: form.title.trim(),
          category: form.category,
          size: form.size,
          condition: form.condition,
          price: Number(form.price),
          description: form.description.trim(),
          meeting_point_id: Number(form.meeting_point_id),
        })
        .select()
        .single();

      if (itemError) throw itemError;

      // 2. Upload foto ke Supabase Storage & simpan URL
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split('.').pop();
        const filePath = `${user.id}/${newItem.id}-${i}-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('item-images')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('item-images')
          .getPublicUrl(filePath);

        await supabase.from('item_images').insert({
          item_id: newItem.id,
          image_url: publicUrlData.publicUrl,
          sort_order: i,
        });
      }

      navigate('/barang-saya');
    } catch (err) {
      setError(err.message || 'Gagal mengunggah barang.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-sm">
      <h1 className="text-2xl font-extrabold text-stone-900">Jual Pakaian Preloved</h1>
      <p className="text-sm text-stone-500 mt-1">
        Lengkapi detail pakaian dan tentukan titik temu COD di kampus.
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {/* Upload Foto */}
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-2">
            Foto Pakaian (1–4 gambar)
          </label>
          <div className="grid grid-cols-4 gap-2.5">
            {previews.map((src, idx) => (
              <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-stone-200">
                <img src={src} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute top-1 right-1 bg-black/70 text-white p-1 rounded-full"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {files.length < 4 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-stone-300 hover:border-[#F26A2A] flex flex-col items-center justify-center cursor-pointer text-stone-500 hover:text-[#F26A2A] transition">
                <ImagePlus className="w-6 h-6" />
                <span className="text-[11px] mt-1 font-medium">Tambah</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Judul Pakaian</label>
          <input
            type="text"
            required
            placeholder="Contoh: Kemeja Flanel Uniqlo Kotak Merah"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Kategori</label>
            <select
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white"
              value={form.category}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Ukuran</label>
            <select
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white"
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
            >
              <SizeOptions category={form.category} />
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Kondisi</label>
            <select
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
            >
              <option value="seperti baru">Seperti Baru</option>
              <option value="baik">Baik</option>
              <option value="cukup">Cukup</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Harga (Rp)</label>
            <input
              type="number"
              required
              min={1000}
              placeholder="55000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Titik Temu COD</label>
            <select
              required
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white"
              value={form.meeting_point_id}
              onChange={(e) => setForm({ ...form, meeting_point_id: e.target.value })}
            >
              {meetingPoints.map((mp) => (
                <option key={mp.id} value={mp.id}>{mp.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Deskripsi</label>
          <textarea
            rows={3}
            required
            placeholder="Ceritakan detail bahan, minus pemakaian (jika ada), atau alasan dijual..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#C00000] hover:bg-[#a30000] text-white font-bold py-3 rounded-xl transition disabled:opacity-50"
        >
          {submitting ? 'Mengunggah Pakaian...' : 'Tayangkan di Katalog'}
        </button>
      </form>
    </div>
  );
}
