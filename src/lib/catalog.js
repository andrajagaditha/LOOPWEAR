// Sumber tunggal kategori & ukuran. Dipakai oleh halaman Jual dan filter di Katalog.

export const CATEGORIES = [
  { value: 'atasan', label: 'Atasan' },
  { value: 'bawahan', label: 'Bawahan / Celana' },
  { value: 'jaket/outerwear', label: 'Jaket / Outerwear' },
  { value: 'dress', label: 'Dress' },
  { value: 'sepatu', label: 'Sepatu' },
  { value: 'aksesori', label: 'Aksesori' },
];

const range = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));

const LETTER_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const GROUP_LETTER = { label: 'Ukuran Huruf', sizes: LETTER_SIZES };
const GROUP_WAIST = { label: 'Ukuran Pinggang (inci)', sizes: range(27, 38) };
const GROUP_SHOE = { label: 'Ukuran Sepatu (EU)', sizes: range(35, 46) };
const GROUP_ONE = { label: 'Lainnya', sizes: ['All Size'] };

const SIZE_GROUPS = {
  atasan: [GROUP_LETTER],
  'jaket/outerwear': [GROUP_LETTER],
  dress: [GROUP_LETTER],
  bawahan: [GROUP_LETTER, GROUP_WAIST],
  sepatu: [GROUP_SHOE],
  aksesori: [GROUP_ONE, GROUP_LETTER],
};

const DEFAULT_SIZE = {
  atasan: 'M',
  'jaket/outerwear': 'M',
  dress: 'M',
  bawahan: 'M',
  sepatu: '40',
  aksesori: 'All Size',
};

// Kalau kategori kosong (filter "Semua Kategori"), tampilkan semua ukuran.
export function getSizeGroups(category) {
  if (category && SIZE_GROUPS[category]) return SIZE_GROUPS[category];
  return [
    GROUP_LETTER,
    { label: 'Ukuran Angka (celana & sepatu)', sizes: range(27, 46) },
    GROUP_ONE,
  ];
}

export const getDefaultSize = (category) => DEFAULT_SIZE[category] || 'M';

export const isValidSize = (category, size) =>
  getSizeGroups(category).some((g) => g.sizes.includes(size));
