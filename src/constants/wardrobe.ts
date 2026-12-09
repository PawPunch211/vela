import type { WardrobeCategory } from '@/lib/types';

export const CATEGORY_LABELS: Record<WardrobeCategory, string> = {
  top: 'Tops',
  bottom: 'Broeken & rokken',
  dress: 'Jurken',
  outerwear: 'Jassen',
  shoes: 'Schoenen',
  bag: 'Tassen',
  accessory: 'Accessoires',
  jewelry: 'Sieraden',
  swimwear: 'Badmode',
  activewear: 'Sport',
  other: 'Overig',
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as WardrobeCategory[];
