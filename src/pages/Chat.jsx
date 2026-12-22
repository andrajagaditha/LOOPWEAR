import { useEffect, useState, useRef } from 'react';
import { MessageCircle, Send, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function Chat() {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  // 1. Ambil daftar percakapan (Inbox) user
  useEffect(() => {
    if (!user) return;

    const fetchThreads = async () => {
      const { data } = await supabase
        .from('messages')
        .select(`
          *,
          items (id, title, price, item_images (image_url, sort_order)),
          sender:profiles!messages_sender_id_fkey (id, full_name, major),
          receiver:profiles!messages_receiver_id_fkey (id, full_name, major)
        `)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (data) {
        const map = new Map();
        data.forEach((msg) => {
          const otherUser = msg.sender_id === user.id ? msg.receiver : msg.sender;
          if (!otherUser || !msg.items) return;
          const key = `${msg.item_id}_${otherUser.id}`;
          if (!map.has(key)) {
            map.set(key, {
              key,
              item: msg.items,
              otherUser,
              lastMessage: msg.content,
              lastTime: msg.created_at,
              unread: msg.receiver_id === user.id && !msg.is_read,
            });
          }
        });
        setThreads(Array.from(map.values()));
      }
      setLoading(false);
    };

    fetchThreads();

    // Realtime update daftar inbox saat ada pesan baru masuk
    const channel = supabase
      .channel('inbox-updates')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => {
        fetchThreads();
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [user]);

  // 2. Ambil isi chat untuk percakapan yang dipilih
  useEffect(() => {
    if (!selectedThread || !user) return;

    const { item, otherUser } = selectedThread;

    const fetchChat = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('item_id', item.id)
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherUser.id}),and(sender_id.eq.${otherUser.id},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true });

      if (data) setMessages(data);

      // Tandai pesan dari lawan bicara sudah dibaca
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('item_id', item.id)
        .eq('sender_id', otherUser.id)
        .eq('receiver_id', user.id)
        .eq('is_read', false);
    };

    fetchChat();

    const channel = supabase
      .channel(`thread-${item.id}-${otherUser.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `item_id=eq.${item.id}` },
        (payload) => {
          const msg = payload.new;
          const isMatch =
            (msg.sender_id === user.id && msg.receiver_id === otherUser.id) ||
            (msg.sender_id === otherUser.id && msg.receiver_id === user.id);

          if (isMatch) {
            setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          }
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [selectedThread, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending || !selectedThread || !user) return;

    const text = newMessage.trim();
    setNewMessage('');
    setSending(true);

    const { error } = await supabase.from('messages').insert({
      item_id: selectedThread.item.id,
      sender_id: user.id,
      receiver_id: selectedThread.otherUser.id,
      content: text,
    });

    if (error) {
      alert('Gagal mengirim pesan: ' + error.message);
      setNewMessage(text);
    }
    setSending(false);
  };

  if (loading) return <div className="py-16 text-center text-stone-500">Memuat percakapan...</div>;

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-stone-900 mb-4">Pesan</h1>

      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-3 h-[72vh]">
        {/* Kolom Kiri: Daftar Chat */}
        <div className={`border-r border-stone-200 overflow-y-auto ${selectedThread ? 'hidden md:block' : 'block'}`}>
          {threads.length === 0 ? (
            <div className="p-8 text-center text-stone-400 text-sm">
              <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
              Belum ada riwayat chat.
            </div>
          ) : (
            threads.map((t) => {
              const active = selectedThread?.key === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setSelectedThread(t)}
                  className={`w-full text-left p-4 border-b border-stone-100 hover:bg-stone-50 transition flex items-start gap-3 ${
                    active ? 'bg-red-50/60' : ''
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-stone-900 truncate">{t.otherUser.full_name}</p>
                      {t.unread && <span className="w-2.5 h-2.5 rounded-full bg-[#C80000] shrink-0" />}
                    </div>
                    <p className="text-xs font-medium text-[#C80000] truncate mt-0.5">{t.item.title}</p>
                    <p className="text-xs text-stone-500 truncate mt-1">{t.lastMessage}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Kolom Kanan: Ruang Obrolan */}
        <div className={`md:col-span-2 flex flex-col h-full ${!selectedThread ? 'hidden md:flex' : 'flex'}`}>
          {!selectedThread ? (
            <div className="flex-1 flex items-center justify-center text-stone-400 text-sm">
              Pilih percakapan di sebelah kiri untuk mulai membalas
            </div>
          ) : (
            <>
              {/* Header Chat */}
              <div className="px-4 py-3 border-b border-stone-200 bg-stone-50 flex items-center gap-3">
                <button
                  onClick={() => setSelectedThread(null)}
                  className="md:hidden p-1.5 rounded-lg hover:bg-stone-200 text-stone-600"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <p className="font-bold text-stone-900 text-sm">{selectedThread.otherUser.full_name}</p>
                  <p className="text-xs text-stone-500">Produk: {selectedThread.item.title}</p>
                </div>
              </div>

              {/* Isi Pesan */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50/40">
                {messages.map((msg) => {
                  const isMe = msg.sender_id === user?.id;
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                          isMe
                            ? 'bg-[#C80000] text-white rounded-br-sm'
                            : 'bg-white border border-stone-200 text-stone-800 rounded-bl-sm'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                        <span
                          className={`block text-[10px] mt-1 ${
                            isMe ? 'text-red-200 text-right' : 'text-stone-400'
                          }`}
                        >
                          {new Date(msg.created_at).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* Form Balas */}
              <form onSubmit={handleSend} className="p-3 border-t border-stone-200 bg-white flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Tulis balasan..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#C80000]"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || sending}
                  className="px-4 py-2.5 rounded-xl bg-[#C80000] text-white font-medium hover:bg-red-800 disabled:opacity-50 transition"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
