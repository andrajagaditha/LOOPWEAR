import { send, readBody, isUuid } from './_lib/http.js';
import { getAdmin } from './_lib/supabaseAdmin.js';
import { verifySignature } from './_lib/midtrans.js';
import { applyMidtransStatus } from './_lib/orders.js';

// POST /api/midtrans-webhook  — URL ini diisi di Midtrans Dashboard → Settings → Configuration
// → Payment Notification URL. Midtrans memanggilnya otomatis saat status pembayaran berubah.
export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method tidak diizinkan.' });

  try {
    const notif = readBody(req);

    if (!verifySignature(notif)) {
      return send(res, 403, { error: 'Signature tidak valid.' });
    }

    // Tes notifikasi dari dashboard Midtrans memakai order_id palsu → balas 200 agar dianggap sukses
    if (!isUuid(notif.order_id)) return send(res, 200, { ok: true, ignored: true });

    const admin = getAdmin();
    const { data: order } = await admin
      .from('orders')
      .select('*')
      .eq('id', notif.order_id)
      .maybeSingle();

    if (!order) return send(res, 200, { ok: true, ignored: true });

    // Pastikan nominal cocok dengan order kita
    if (Number(notif.gross_amount) !== Number(order.amount)) {
      console.error('Nominal webhook tidak cocok', notif.order_id);
      return send(res, 400, { error: 'Nominal tidak cocok.' });
    }

    const result = await applyMidtransStatus(admin, order, notif);
    return send(res, 200, { ok: true, status: result.status });
  } catch (err) {
    console.error('midtrans-webhook error:', err);
    // 500 → Midtrans akan mencoba mengirim ulang notifikasi
    return send(res, 500, { error: err.message || 'Terjadi kesalahan pada server.' });
  }
}
