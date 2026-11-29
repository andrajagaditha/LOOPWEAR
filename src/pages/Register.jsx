import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase, ALLOWED_DOMAIN } from '../lib/supabaseClient';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    major: '',
    whatsapp: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validasi domain email kampus
    const emailDomain = form.email.trim().toLowerCase().split('@')[1];
    if (emailDomain !== ALLOWED_DOMAIN.toLowerCase()) {
      setError(
        `Pendaftaran khusus mahasiswa! Gunakan email berakhiran @${ALLOWED_DOMAIN}`
      );
      return;
    }

    setLoading(true);
    const { error: signUpError } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          full_name: form.fullName.trim(),
          major: form.major.trim(),
          whatsapp_number: form.whatsapp.trim(),
        },
      },
    });

    setLoading(false);
    if (signUpError) {
      setError(signUpError.message);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-sm mt-4">
      <h1 className="text-2xl font-extrabold text-stone-900">Daftar Akun Kampus</h1>
      <p className="text-sm text-stone-500 mt-1">
        Wajib menggunakan email resmi <span className="font-semibold text-[#C00000]">@{ALLOWED_DOMAIN}</span>
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Nama Lengkap</label>
          <input
            type="text"
            required
            placeholder="Contoh: Nadya Putri"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#C00000]"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Jurusan / Fakultas</label>
          <input
            type="text"
            required
            placeholder="Contoh: Teknik Informatika"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#C00000]"
            value={form.major}
            onChange={(e) => setForm({ ...form, major: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Nomor WhatsApp (Format 628...)</label>
          <input
            type="tel"
            required
            placeholder="6281234567890"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#C00000]"
            value={form.whatsapp}
            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Email Kampus</label>
          <input
            type="email"
            required
            placeholder={`nama@${ALLOWED_DOMAIN}`}
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#C00000]"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Password (min. 6 karakter)</label>
          <input
            type="password"
            required
            minLength={6}
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#C00000]"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#C00000] hover:bg-[#a30000] text-white font-bold py-3 rounded-xl transition disabled:opacity-50"
        >
          {loading ? 'Mendaftarkan...' : 'Daftar Sekarang'}
        </button>
      </form>

      <p className="text-center text-sm text-stone-600 mt-5">
        Sudah punya akun?{' '}
        <Link to="/login" className="text-[#F26A2A] font-semibold hover:underline">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
