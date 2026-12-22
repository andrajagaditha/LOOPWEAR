import { mapStatus } from './midtrans.js';

// Menerapkan status dari Midtrans ke tabel orders (idempotent).
// Order yang sudah 'paid' tidak akan pernah diubah lagi.
export async function applyMidtransStatus(admin, order, midtrans) {
  if (order.status === 'paid') return { status: 'paid', paid_at: order.paid_at };

  const next = mapStatus(midtrans);
  if (next === order.status) return { status: next, paid_at: order.paid_at };

  const patch = { status: next };
  if (midtrans.transaction_id) patch.midtrans_transaction_id = midtrans.transaction_id;
  if (next === 'paid') patch.paid_at = new Date().toISOString();

  const { error } = await admin
    .from('orders')
    .update(patch)
    .eq('id', order.id)
    .neq('status', 'paid');
  if (error) throw error;

  // Pembayaran berhasil → tandai barang terjual
  if (next === 'paid' && order.item_id) {
    const { error: itemError } = await admin
      .from('items')
      .update({ status: 'sold' })
      .eq('id', order.item_id);
    if (itemError) throw itemError;
  }

  return { status: next, paid_at: patch.paid_at || null };
}
