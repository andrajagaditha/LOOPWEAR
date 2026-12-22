import { useState } from 'react';
import { QrCode } from 'lucide-react';
// Sesuaikan path ini dengan lokasi file supabase client di folder src/ proyekmu
import { supabase } from '@supabase/supabase-js'; 

export default function QrisPayButton({ product, buyer }) {
  const [loading, setLoading] = useState(false);

  const handlePayQris = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/create-qris', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: `LW-${product.id}-${Date.now()}`,
          amount: product.price,
          itemName: product.title,
          buyerName: buyer?.full_name || 'Mahasiswa',
          buyerEmail: buyer?.email,
        }),
      });

      const data = await response.json();
      if (!data.token) throw new Error(data.error);

      window.snap.pay(data.token, {
        onSuccess: async function (result) {
          // Langsung update status produk di Supabase milikmu
          const { error } = await supabase
            .from('products') // Sesuaikan dengan nama tabel di migration.sql
            .update({ status: 'sold' }) // Sesuaikan dengan nama kolom statusmu
            .eq('id', product.id);

          if (error) {
            console.error('Gagal update Supabase:', error.message);
          } else {
            alert('Pembayaran berhasil & status barang diperbarui!');
          }
        },
        onPending: function () {
          alert('Menunggu pembayaran QRIS diselesaikan.');
        },
        onError: function () {
          alert('Pembayaran gagal.');
        },
      });
    } catch (error) {
      alert('Terjadi kesalahan: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handlePayQris} disabled={loading}>
      <QrCode className="w-5 h-5" />
      {loading ? 'Memproses...' : 'Bayar via QRIS'}
    </button>
  );
}