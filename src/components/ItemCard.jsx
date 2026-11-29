import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';

export default function ItemCard({ item }) {
  const coverImage =
    item.item_images?.sort((a, b) => a.sort_order - b.sort_order)[0]
      ?.image_url || 'https://placehold.co/400x500?text=LOOPWEAR';

  return (
    <Link
      to={`/item/${item.id}`}
      className="group bg-white rounded-2xl border border-stone-200 overflow-hidden hover:shadow-md transition flex flex-col"
    >
      <div className="relative aspect-[4/5] bg-stone-100 overflow-hidden">
        <img
          src={coverImage}
          alt={item.title}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
        />
        <span className="absolute top-2.5 left-2.5 bg-white/95 text-stone-800 text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
          {item.size}
        </span>
        <span className="absolute top-2.5 right-2.5 bg-stone-900/80 text-white text-[11px] font-medium px-2.5 py-1 rounded-full capitalize">
          {item.condition}
        </span>
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#F26A2A] font-semibold">
            {item.category}
          </p>
          <h3 className="font-semibold text-stone-900 text-sm sm:text-base line-clamp-1 mt-0.5">
            {item.title}
          </h3>
        </div>

        <div className="mt-3">
          <p className="text-base sm:text-lg font-extrabold text-[#C00000]">
            Rp {Number(item.price).toLocaleString('id-ID')}
          </p>
          {item.meeting_points?.name && (
            <p className="text-xs text-stone-500 flex items-center gap-1 mt-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#F26A2A] shrink-0" />
              <span>COD: {item.meeting_points.name}</span>
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
