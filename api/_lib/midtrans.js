import crypto from 'node:crypto';

const isProduction = () =>
  String(process.env.MIDTRANS_IS_PRODUCTION || '').toLowerCase() === 'true';

const baseUrl = () =>
  isProduction() ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';

function serverKey() {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Error('Konfigurasi server belum lengkap: MIDTRANS_SERVER_KEY belum diisi.');
  return key;
}

const authHeader = () =>
  'Basic ' + Buffer.from(serverKey() + ':').toString('base64');

// Midtrans mengirim waktu dalam format "YYYY-MM-DD HH:mm:ss" zona WIB (GMT+7)
function parseMidtransTime(str) {
  if (!str) return null;
  const d = new Date(String(str).replace(' ', 'T') + '+07:00');
  return Number.isNaN(d.getTime()) ? null : d;
}

// Membuat transaksi QRIS (Core API)
export async function chargeQris({ orderId, amount, itemName, buyerName, buyerEmail }) {
  const res = await fetch(`${baseUrl()}/v2/charge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: authHeader(),
    },
    body: JSON.stringify({
      payment_type: 'qris',
      transaction_details: { order_id: orderId, gross_amount: amount },
      item_details: [
        { id: orderId.slice(0, 8), price: amount, quantity: 1, name: String(itemName).slice(0, 50) },
      ],
      customer_details: { first_name: buyerName || 'Pembeli', email: buyerEmail },
      qris: { acquirer: 'gopay' },
      custom_expiry: { expiry_duration: 15, unit: 'minute' },
    }),
  });

  const json = await res.json().catch(() => ({}));
  if (!String(json.status_code || '').startsWith('2')) {
    throw new Error(json.status_message || 'Gagal membuat transaksi QRIS di Midtrans.');
  }

  const qrAction = (json.actions || []).find((a) => String(a.name).startsWith('generate-qr-code'));
  return {
    transactionId: json.transaction_id,
    qrString: json.qr_string || null,
    qrUrl: qrAction?.url || null,
    expiresAt: parseMidtransTime(json.expiry_time) || new Date(Date.now() + 15 * 60 * 1000),
  };
}

// Cek status transaksi langsung ke Midtrans. Return null kalau transaksi belum ada.
export async function getTransactionStatus(orderId) {
  const res = await fetch(`${baseUrl()}/v2/${orderId}/status`, {
    headers: { Accept: 'application/json', Authorization: authHeader() },
  });
  const json = await res.json().catch(() => ({}));
  if (String(json.status_code) === '404') return null;
  if (!json.transaction_status) {
    throw new Error(json.status_message || 'Gagal mengecek status pembayaran.');
  }
  return json;
}

// Signature notifikasi = SHA512(order_id + status_code + gross_amount + serverKey)
export function verifySignature(n) {
  if (!n?.signature_key) return false;
  const expected = crypto
    .createHash('sha512')
    .update(`${n.order_id}${n.status_code}${n.gross_amount}${serverKey()}`)
    .digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(n.signature_key));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Status Midtrans → status order di database kita
export function mapStatus(n) {
  switch (n.transaction_status) {
    case 'settlement':
      return 'paid';
    case 'capture':
      return n.fraud_status === 'challenge' ? 'pending' : 'paid';
    case 'expire':
      return 'expired';
    case 'cancel':
    case 'deny':
    case 'failure':
      return 'failed';
    default:
      return 'pending';
  }
}
