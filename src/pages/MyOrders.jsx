import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

const STATUS_STYLE = {
  pending: { label: 'Menunggu Pembayaran', cls: 'bg-orange-100 text-[#F26A2A]' },
  paid: { label: 'Lunas', cls: 'bg-emerald-100 text-emerald-700' },
  expired: { label: 'Kedaluwarsa', cls: 'bg-stone-200 text-stone-600' },
  failed: { label: 'Gagal', cls: 'bg-red-100 text-red-600' },
};

export default function MyOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('orders')
      .select(
        '*, buyer:profiles!orders_buyer_id_fkey(full_name, whatsapp_number), seller:profiles!orders_seller_id_fkey(full_name, whatsapp_number)'
      )
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders(data || []);
        setLoading(false);
      });
  }, [user]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900">Pesanan</h1>
        <p className="text-sm text-stone-500">Riwayat pembelian dan penjualan lewat QRIS.</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-stone-500">Memuat pesanan...</div>
      ) : orders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-stone-200 text-center">
          <p className="font-bold text-stone-800">Belum ada pesanan</p>
          <p className="text-sm text-stone-500 mt-1">Pesanan akan muncul di sini setelah ada pembelian.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const isBuyer = o.buyer_id === user.id;
            const other = isBuyer ? o.seller : o.buyer;
            const style = STATUS_STYLE[o.status] || STATUS_STYLE.pending;
            const phone = (other?.whatsapp_number || '').replace(/\D/g, '');

            return (
              <div key={o.id} className="bg-white p-4 rounded-2xl border border-stone-200 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                      {isBuyer ? 'Pembelian' : 'Penjualan'}
                    </p>
                    <h3 className="font-bold text-stone-900 truncate">{o.item_title}</h3>
                    <p className="text-sm font-extrabold text-[#C00000]">
                      Rp {Number(o.amount).toLocaleString('id-ID')}
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {isBuyer ? 'Penjual' : 'Pembeli'}: {other?.full_name || '-'} •{' '}
                      {new Date(o.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full ${style.cls}`}>
                    {style.label}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {isBuyer && o.status === 'pending' && (
                    <Link
                      to={`/bayar/${o.id}`}
                      className="text-xs font-semibold bg-[#C00000] text-white px-3.5 py-2 rounded-xl"
                    >
                      Bayar Sekarang
                    </Link>
                  )}
                  {isBuyer && o.status === 'paid' && (
                    <Link
                      to={`/bayar/${o.id}`}
                      className="text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 px-3.5 py-2 rounded-xl"
                    >
                      Lihat Detail
                    </Link>
                  )}
                  {o.status === 'paid' && phone && (
                    <a
                      href={`https://wa.me/${phone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-3.5 py-2 rounded-xl"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Hubungi {isBuyer ? 'Penjual' : 'Pembeli'}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
