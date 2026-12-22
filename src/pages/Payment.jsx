import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  XCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { apiPost } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const POLL_MS = 4000;

const formatRp = (n) => `Rp ${Number(n).toLocaleString('id-ID')}`;

function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function Payment() {
  const { orderId } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());
  const [syncError, setSyncError] = useState('');

  // Ambil data order (RLS: hanya pembeli/penjual order ini yang bisa melihat)
  useEffect(() => {
    supabase
      .from('orders')
      .select('*, seller:profiles!orders_seller_id_fkey(full_name, whatsapp_number)')
      .eq('id', orderId)
      .maybeSingle()
      .then(({ data }) => {
        setOrder(data);
        setLoading(false);
      });
  }, [orderId]);

  const status = order?.status;

  // Cek status pembayaran ke server tiap beberapa detik selama masih pending
  useEffect(() => {
    if (status !== 'pending') return undefined;

    let cancelled = false;
    const check = async () => {
      try {
        const result = await apiPost('/api/sync-order', { orderId });
        if (cancelled) return;
        setSyncError('');
        setOrder((prev) =>
          prev && prev.status !== result.status
            ? { ...prev, status: result.status, paid_at: result.paid_at }
            : prev
        );
      } catch (err) {
        if (!cancelled) setSyncError(err.message);
      }
    };

    check();
    const poll = setInterval(check, POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      cancelled = true;
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [status, orderId]);

  if (loading) return <div className="py-16 text-center text-stone-500">Memuat pembayaran...</div>;

  if (!order || order.buyer_id !== user?.id) {
    return (
      <div className="py-16 text-center text-stone-500">
        <p>Pesanan tidak ditemukan.</p>
        <Link to="/pesanan" className="text-[#C00000] font-semibold text-sm mt-2 inline-block">
          Lihat pesanan saya
        </Link>
      </div>
    );
  }

  const remaining = order.expires_at ? new Date(order.expires_at).getTime() - now : 0;
  const cleanPhone = (order.seller?.whatsapp_number || '').replace(/\D/g, '');
  const waText = encodeURIComponent(
    `Halo Kak ${order.seller?.full_name || ''}, saya sudah membayar "${order.item_title}" (${formatRp(order.amount)}) via QRIS di LOOPWEAR. Kapan bisa ketemu${order.meeting_point_name ? ` di ${order.meeting_point_name}` : ''} untuk ambil barangnya?`
  );

  return (
    <div className="max-w-md mx-auto">
      <Link
        to="/pesanan"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-[#C00000] mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Pesanan Saya
      </Link>

      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 sm:p-8 text-center">
        <p className="text-sm text-stone-500">Total Pembayaran</p>
        <p className="text-3xl font-extrabold text-[#C00000] mt-1">{formatRp(order.amount)}</p>
        <p className="text-sm text-stone-700 font-medium mt-1 line-clamp-2">{order.item_title}</p>

        {/* ---------------- PENDING ---------------- */}
        {order.status === 'pending' && (
          <div className="mt-5">
            <div className="inline-block bg-white p-3 rounded-2xl border border-stone-200">
              {order.qr_string ? (
                <QRCodeSVG value={order.qr_string} size={240} level="M" />
              ) : order.qr_url ? (
                <img src={order.qr_url} alt="QRIS" className="w-60 h-60" />
              ) : (
                <div className="w-60 h-60 flex items-center justify-center text-stone-400">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              )}
            </div>

            <p className="mt-3 text-sm text-stone-600">
              Scan dengan GoPay, OVO, DANA, ShopeePay, m-banking, atau aplikasi pembayaran QRIS lainnya.
            </p>

            <div className="mt-3 inline-flex items-center gap-1.5 bg-orange-50 text-[#F26A2A] font-bold text-sm px-3.5 py-1.5 rounded-full">
              <Clock className="w-4 h-4" />
              {remaining > 0 ? `Bayar dalam ${formatCountdown(remaining)}` : 'Memeriksa pembayaran...'}
            </div>

            <p className="mt-3 text-xs text-stone-500 flex items-center justify-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Menunggu pembayaran, halaman ini otomatis diperbarui.
            </p>

            {syncError && <p className="mt-2 text-xs text-red-600">{syncError}</p>}

            {import.meta.env.DEV && (
              <p className="mt-4 text-[11px] text-stone-400">
                Mode pengembangan (sandbox): bayar lewat{' '}
                <a
                  href="https://simulator.sandbox.midtrans.com/qris/index"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  simulator QRIS Midtrans
                </a>
                .
              </p>
            )}
          </div>
        )}

        {/* ---------------- PAID ---------------- */}
        {order.status === 'paid' && (
          <div className="mt-6">
            <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
            <p className="font-extrabold text-stone-900 text-lg mt-2">Pembayaran Berhasil!</p>
            <p className="text-sm text-stone-600 mt-1">
              Hubungi penjual untuk mengatur waktu pengambilan barang.
            </p>

            {order.meeting_point_name && (
              <div className="mt-4 p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200 flex items-center gap-2.5 text-sm text-left">
                <MapPin className="w-5 h-5 text-[#F26A2A] shrink-0" />
                <div>
                  <p className="text-xs text-stone-500">Titik Temu Kampus</p>
                  <p className="font-bold text-stone-800">{order.meeting_point_name}</p>
                </div>
              </div>
            )}

            {cleanPhone && (
              <a
                href={`https://wa.me/${cleanPhone}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold py-3.5 px-6 rounded-xl shadow-sm transition"
              >
                <MessageCircle className="w-5 h-5" />
                Hubungi Penjual via WhatsApp
              </a>
            )}
          </div>
        )}

        {/* ---------------- EXPIRED / FAILED ---------------- */}
        {(order.status === 'expired' || order.status === 'failed') && (
          <div className="mt-6">
            <XCircle className="w-14 h-14 text-red-400 mx-auto" />
            <p className="font-extrabold text-stone-900 text-lg mt-2">
              {order.status === 'expired' ? 'QRIS Kedaluwarsa' : 'Pembayaran Gagal'}
            </p>
            <p className="text-sm text-stone-600 mt-1">
              Silakan ulangi pembelian dari halaman produk untuk membuat QRIS baru.
            </p>
            {order.item_id && (
              <Link
                to={`/item/${order.item_id}`}
                className="mt-4 inline-block bg-[#C00000] hover:bg-[#a30000] text-white font-bold py-3 px-6 rounded-xl transition"
              >
                Kembali ke Produk
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
