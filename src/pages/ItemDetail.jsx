import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, MapPin, MessageCircle, QrCode, UserCheck } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { apiPost } from '../lib/api';
import ChatModal from '../components/ChatModal';

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [item, setItem] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      const { data } = await supabase
        .from('items')
        .select('*, profiles(full_name, major), meeting_points(name), item_images(image_url, sort_order)')
        .eq('id', id)
        .single();

      if (data?.item_images) {
        data.item_images.sort((a, b) => a.sort_order - b.sort_order);
      }
      setItem(data);
      setLoading(false);
    };

    fetchDetail();
  }, [id]);

  const handleBuy = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setPayError('');
    setPaying(true);
    try {
      const { orderId } = await apiPost('/api/create-order', { itemId: item.id });
      navigate(`/bayar/${orderId}`);
    } catch (err) {
      setPayError(err.message);
      setPaying(false);
    }
  };

  if (loading) return <div className="py-16 text-center text-stone-500">Memuat detail produk...</div>;
  if (!item) return <div className="py-16 text-center text-stone-500">Produk tidak ditemukan.</div>;

  const images = item.item_images?.length
    ? item.item_images
    : [{ image_url: 'https://placehold.co/600x700?text=LOOPWEAR' }];

  const formattedPrice = `Rp ${Number(item.price).toLocaleString('id-ID')}`;

  return (
    <div className="max-w-4xl mx-auto">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-[#C00000] mb-4">
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Katalog
      </Link>

      <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-2">
        {/* Galeri Foto */}
        <div className="p-4 sm:p-6 bg-stone-50">
          <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-stone-200">
            <img
              src={images[activeImage]?.image_url}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 mt-3">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition ${
                    activeImage === idx ? 'border-[#C00000]' : 'border-transparent opacity-70'
                  }`}
                >
                  <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Informasi Produk & Penjual */}
        <div className="p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F26A2A]">
              <span>{item.category}</span>
              <span>•</span>
              <span>Ukuran {item.size}</span>
              <span>•</span>
              <span>Kondisi {item.condition}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-2">
              {item.title}
            </h1>

            <p className="text-2xl sm:text-3xl font-extrabold text-[#C00000] mt-3">
              {formattedPrice}
            </p>

            <div className="mt-5 p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200 flex items-center gap-2.5 text-sm">
              <MapPin className="w-5 h-5 text-[#F26A2A] shrink-0" />
              <div>
                <p className="text-xs text-stone-500">Titik Temu COD Kampus</p>
                <p className="font-bold text-stone-800">{item.meeting_points?.name}</p>
              </div>
            </div>

            <div className="mt-5">
              <h2 className="text-sm font-bold text-stone-800">Deskripsi Barang</h2>
              <p className="text-sm text-stone-600 mt-1.5 whitespace-pre-line leading-relaxed">
                {item.description}
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-stone-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-orange-100 text-[#C00000] flex items-center justify-center font-bold">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900">{item.profiles?.full_name}</p>
                <p className="text-xs text-stone-500">Mahasiswa • {item.profiles?.major || 'Kampus'}</p>
              </div>
            </div>
          </div>

          <div className="mt-8">
            {item.status === 'sold' ? (
              <div className="w-full py-3.5 rounded-xl bg-stone-200 text-stone-600 font-bold text-center">
                Barang Sudah Terjual
              </div>
            ) : (
              <div className="space-y-2.5">
                {payError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                    {payError}
                  </div>
                )}

                {user && item.seller_id === user.id ? (
                  <div className="w-full py-3.5 rounded-xl bg-stone-100 text-stone-600 font-semibold text-center text-sm">
                    Ini barang milik Anda
                  </div>
                ) : (
                  <>
                    <button
                      onClick={handleBuy}
                      disabled={paying}
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#C00000] hover:bg-[#a30000] text-white font-bold py-3.5 px-6 rounded-xl shadow-sm transition disabled:opacity-60"
                    >
                      {paying ? <Loader2 className="w-5 h-5 animate-spin" /> : <QrCode className="w-5 h-5" />}
                      {paying ? 'Membuat QRIS...' : 'Bayar dengan QRIS'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          navigate('/login');
                          return;
                        }
                        setIsChatOpen(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-stone-300 bg-white text-stone-800 font-semibold hover:bg-stone-50 transition"
                    >
                      <MessageCircle className="w-5 h-5" />
                      Chat Penjual
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <ChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        item={item}
        receiverId={item.seller_id}
        receiverName={item.profiles?.full_name}
      />
    </div>
  );
}
