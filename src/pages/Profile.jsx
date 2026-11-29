import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    full_name: '',
    major: '',
    whatsapp_number: '',
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        major: profile.major || '',
        whatsapp_number: profile.whatsapp_number || '',
      });
    }
  }, [profile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaved(false);
    await supabase
      .from('profiles')
      .update({
        full_name: form.full_name.trim(),
        major: form.major.trim(),
        whatsapp_number: form.whatsapp_number.trim(),
      })
      .eq('id', user.id);

    await refreshProfile();
    setSaved(true);
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-sm mt-4">
      <h1 className="text-2xl font-extrabold text-stone-900">Profil Mahasiswa</h1>
      <p className="text-sm text-stone-500 mt-1">{user?.email}</p>

      {saved && (
        <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          Profil berhasil diperbarui!
        </div>
      )}

      <form onSubmit={handleSave} className="mt-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Nama Lengkap</label>
          <input
            type="text"
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Jurusan / Fakultas</label>
          <input
            type="text"
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300"
            value={form.major}
            onChange={(e) => setForm({ ...form, major: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">
            Nomor WhatsApp (Format 628...)
          </label>
          <input
            type="tel"
            required
            placeholder="6281234567890"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300"
            value={form.whatsapp_number}
            onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
          />
          <p className="text-xs text-stone-500 mt-1">
            Nomor ini digunakan otomatis saat pembeli menekan tombol Chat WhatsApp.
          </p>
        </div>

        <button
          type="submit"
          className="w-full bg-[#C00000] hover:bg-[#a30000] text-white font-bold py-3 rounded-xl transition"
        >
          Simpan Profil
        </button>
      </form>
    </div>
  );
}
