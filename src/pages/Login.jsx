import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);
    if (loginError) {
      setError('Email atau password salah. Pastikan akun kampus sudah terdaftar.');
    } else {
      navigate('/');
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-sm mt-6">
      <h1 className="text-2xl font-extrabold text-stone-900">Masuk ke LOOPWEAR</h1>
      <p className="text-sm text-stone-500 mt-1">
        Gunakan akun email mahasiswa Anda untuk melihat & menjual pakaian.
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="mt-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Email Kampus</label>
          <input
            type="email"
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#C00000]"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Password</label>
          <input
            type="password"
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#C00000]"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#C00000] hover:bg-[#a30000] text-white font-bold py-3 rounded-xl transition disabled:opacity-50"
        >
          {loading ? 'Memproses...' : 'Masuk'}
        </button>
      </form>

      <p className="text-center text-sm text-stone-600 mt-5">
        Belum punya akun kampus?{' '}
        <Link to="/register" className="text-[#F26A2A] font-semibold hover:underline">
          Daftar sekarang
        </Link>
      </p>
    </div>
  );
}
