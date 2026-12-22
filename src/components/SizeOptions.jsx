import { getSizeGroups } from '../lib/catalog';

// Isi <select> ukuran. Pakai <optgroup> kalau kategori punya lebih dari satu jenis ukuran.
export default function SizeOptions({ category }) {
  const groups = getSizeGroups(category);

  if (groups.length === 1) {
    return groups[0].sizes.map((s) => (
      <option key={s} value={s}>{s}</option>
    ));
  }

  return groups.map((g) => (
    <optgroup key={g.label} label={g.label}>
      {g.sizes.map((s) => (
        <option key={`${g.label}-${s}`} value={s}>{s}</option>
      ))}
    </optgroup>
  ));
}
