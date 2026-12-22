import { send, readBody, isUuid } from './_lib/http.js';
import { getAdmin, getUserFromRequest } from './_lib/supabaseAdmin.js';
import { chargeQris } from './_lib/midtrans.js';

// POST /api/create-order   body: { itemId }   header: Authorization: Bearer <token>
// Membuat order + transaksi QRIS, mengembalikan { orderId }.
export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method tidak diizinkan.' });

  try {
    if (!(req.headers.authorization || '').startsWith('Bearer ')) {
      return send(res, 401, { error: 'Silakan login terlebih dahulu.' });
    }

    const admin = getAdmin();
    const user = await getUserFromRequest(req, admin);
    if (!user) return send(res, 401, { error: 'Sesi login tidak valid. Silakan login ulang.' });

    const { itemId } = readBody(req);
    if (!isUuid(itemId)) return send(res, 400, { error: 'ID barang tidak valid.' });

    // Harga SELALU diambil dari database, bukan dari klien
    const { data: item } = await admin
      .from('items')
      .select('id, seller_id, title, price, status, meeting_points(name)')
      .eq('id', itemId)
      .maybeSingle();

    if (!item) return send(res, 404, { error: 'Barang tidak ditemukan.' });
    if (item.status !== 'available') return send(res, 409, { error: 'Barang ini sudah terjual.' });
    if (item.seller_id === user.id) {
      return send(res, 400, { error: 'Anda tidak bisa membeli barang milik sendiri.' });
    }
    if (!Number.isInteger(item.price) || item.price <= 0) {
      return send(res, 400, { error: 'Harga barang tidak valid untuk pembayaran.' });
    }

    // Bersihkan order pending yang sudah lewat batas waktu
    await admin
      .from('orders')
      .update({ status: 'expired' })
      .eq('item_id', item.id)
      .eq('status', 'pending')
      .lt('expires_at', new Date().toISOString());

    // Sudah ada order pending untuk barang ini?
    const { data: pending } = await admin
      .from('orders')
      .select('id, buyer_id, qr_string, qr_url')
      .eq('item_id', item.id)
      .eq('status', 'pending')
      .maybeSingle();

    if (pending) {
      if (pending.buyer_id === user.id && (pending.qr_string || pending.qr_url)) {
        return send(res, 200, { orderId: pending.id });
      }
      return send(res, 409, {
        error: 'Barang ini sedang dalam proses pembayaran oleh pembeli lain. Coba lagi beberapa menit lagi.',
      });
    }

    // Buat order dulu (unique index mencegah dua order pending untuk barang yang sama)
    const { data: order, error: insertError } = await admin
      .from('orders')
      .insert({
        item_id: item.id,
        buyer_id: user.id,
        seller_id: item.seller_id,
        item_title: item.title,
        meeting_point_name: item.meeting_points?.name || null,
        amount: item.price,
        status: 'pending',
      })
      .select()
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return send(res, 409, { error: 'Barang ini sedang dalam proses pembayaran pembeli lain.' });
      }
      throw insertError;
    }

    // Buat transaksi QRIS di Midtrans
    try {
      const { data: profile } = await admin
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle();

      const qris = await chargeQris({
        orderId: order.id,
        amount: item.price,
        itemName: item.title,
        buyerName: profile?.full_name,
        buyerEmail: user.email,
      });

      await admin
        .from('orders')
        .update({
          qr_string: qris.qrString,
          qr_url: qris.qrUrl,
          midtrans_transaction_id: qris.transactionId,
          expires_at: qris.expiresAt.toISOString(),
        })
        .eq('id', order.id);

      return send(res, 200, { orderId: order.id });
    } catch (chargeError) {
      await admin.from('orders').update({ status: 'failed' }).eq('id', order.id);
      console.error('Midtrans charge error:', chargeError);
      return send(res, 502, { error: `Gagal membuat QRIS: ${chargeError.message}` });
    }
  } catch (err) {
    console.error('create-order error:', err);
    return send(res, 500, { error: err.message || 'Terjadi kesalahan pada server.' });
  }
}
