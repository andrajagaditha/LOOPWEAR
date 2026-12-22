import { send, readBody, isUuid } from './_lib/http.js';
import { getAdmin, getUserFromRequest } from './_lib/supabaseAdmin.js';
import { getTransactionStatus } from './_lib/midtrans.js';
import { applyMidtransStatus } from './_lib/orders.js';

// POST /api/sync-order   body: { orderId }
// Mengecek status pembayaran ke Midtrans lalu memperbarui database.
// Dipanggil berkala oleh halaman pembayaran, jadi tetap jalan walau webhook belum terpasang (mis. di localhost).
export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method tidak diizinkan.' });

  try {
    if (!(req.headers.authorization || '').startsWith('Bearer ')) {
      return send(res, 401, { error: 'Silakan login terlebih dahulu.' });
    }

    const admin = getAdmin();
    const user = await getUserFromRequest(req, admin);
    if (!user) return send(res, 401, { error: 'Sesi login tidak valid.' });

    const { orderId } = readBody(req);
    if (!isUuid(orderId)) return send(res, 400, { error: 'ID order tidak valid.' });

    const { data: order } = await admin.from('orders').select('*').eq('id', orderId).maybeSingle();
    if (!order || (order.buyer_id !== user.id && order.seller_id !== user.id)) {
      return send(res, 404, { error: 'Order tidak ditemukan.' });
    }

    if (order.status !== 'pending') {
      return send(res, 200, { status: order.status, paid_at: order.paid_at });
    }

    const midtrans = await getTransactionStatus(order.id);
    if (!midtrans) return send(res, 200, { status: order.status, paid_at: null });

    const result = await applyMidtransStatus(admin, order, midtrans);
    return send(res, 200, result);
  } catch (err) {
    console.error('sync-order error:', err);
    return send(res, 500, { error: err.message || 'Terjadi kesalahan pada server.' });
  }
}
