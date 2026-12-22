import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle, Package, Receipt, MessageCircle, User, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [hasUnread, setHasUnread] = useState(false);

  useEffect(() => {
    if (!user) {
      setHasUnread(false);
      return;
    }

    const checkUnread = async () => {
      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .eq('is_read', false);

      setHasUnread((count || 0) > 0);
    };

    checkUnread();

    const channel = supabase
      .channel(`navbar-unread-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `receiver_id=eq.${user.id}` },
        () => checkUnread()
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [user]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-1.5">
          <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#C00000]">
            LOOP<span className="text-[#F26A2A]">WEAR</span>
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <Link
                to="/jual"
                className="inline-flex items-center gap-1.5 bg-[#C00000] hover:bg-[#a30000] text-white text-sm font-semibold px-3.5 py-2 rounded-full transition"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Jual</span>
              </Link>
              <Link
                to="/barang-saya"
                className="p-2 text-stone-700 hover:text-[#C00000] rounded-lg transition text-sm font-medium flex items-center gap-1"
                title="Barang Saya"
              >
                <Package className="w-4 h-4" />
                <span className="hidden sm:inline">Barang Saya</span>
              </Link>
              <Link
                to="/pesanan"
                className="p-2 text-stone-700 hover:text-[#C00000] rounded-lg transition text-sm font-medium flex items-center gap-1"
                title="Pesanan"
              >
                <Receipt className="w-4 h-4" />
                <span className="hidden sm:inline">Pesanan</span>
              </Link>
              <Link
                to="/chat"
                className="relative p-2 text-stone-700 hover:text-[#C00000] rounded-lg transition text-sm font-medium flex items-center gap-1"
                title="Chat"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Chat</span>
                {hasUnread && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C00000]" />
                )}
              </Link>
              <Link
                to="/profil"
                className="p-2 text-stone-700 hover:text-[#C00000] rounded-lg transition text-sm font-medium flex items-center gap-1"
                title="Profil"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Profil</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 text-stone-500 hover:text-red-600 rounded-lg transition"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-semibold text-stone-700 hover:text-[#C00000] px-3 py-2"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="text-sm font-semibold bg-[#F26A2A] hover:bg-[#d9581c] text-white px-4 py-2 rounded-full transition"
              >
                Daftar
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
