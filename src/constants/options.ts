// Choices used in onboarding and the profile editor.

export const STYLES = [
  'Old Money', 'Elegant', 'Casual Chic', 'Minimalist', 'Streetwear',
  'Feminine', 'Bohemian', 'Classic', 'Sporty', 'Trendy',
] as const;

export const STYLE_IMAGES: Record<(typeof STYLES)[number], string> = {
  'Old Money': '#D9CBB3',
  Elegant: '#3B2A20',
  'Casual Chic': '#EAD9BC',
  Minimalist: '#F1ECE4',
  Streetwear: '#6E6259',
  Feminine: '#EBCFC4',
  Bohemian: '#C9A27E',
  Classic: '#2F3B4C',
  Sporty: '#B8C4BB',
  Trendy: '#C47D6A',
};

export const COLORS: { name: string; hex: string }[] = [
  { name: 'Black', hex: '#111111' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Ivory', hex: '#FAF6EE' },
  { name: 'Beige', hex: '#E5D3B3' },
  { name: 'Camel', hex: '#B58B5A' },
  { name: 'Brown', hex: '#5C4033' },
  { name: 'Grey', hex: '#9A9A9A' },
  { name: 'Navy', hex: '#1F2A44' },
  { name: 'Blue', hex: '#6A8CC7' },
  { name: 'Green', hex: '#5E7A4E' },
  { name: 'Olive', hex: '#7A7A3A' },
  { name: 'Red', hex: '#A8262B' },
  { name: 'Burgundy', hex: '#6B1E2E' },
  { name: 'Pink', hex: '#E8B4BC' },
  { name: 'Lilac', hex: '#C3B1D9' },
  { name: 'Yellow', hex: '#E8CF6A' },
  { name: 'Gold', hex: '#C9A24A' },
  { name: 'Silver', hex: '#C0C0C0' },
];

export const FITS = ['Fitted', 'Relaxed', 'Oversized', 'High-waisted', 'Cropped', 'Flowy', 'Tailored', 'Petite', 'Tall', 'Curvy'] as const;

export const BUDGETS = [
  { value: 'low', label: 'Smart & affordable', hint: '€' },
  { value: 'medium', label: 'Mid-range', hint: '€€' },
  { value: 'high', label: 'Premium', hint: '€€€' },
  { value: 'luxury', label: 'Luxury', hint: '€€€€' },
] as const;

export const AGE_RANGES = ['18-24', '25-34', '35-44', '45-54', '55+'] as const;

export const COUNTRIES = [
  'Nederland', 'België', 'Duitsland', 'Frankrijk', 'Verenigd Koninkrijk', 'Spanje', 'Italië',
  'Verenigde Staten', 'Anders',
] as const;

export const LANGUAGES = [
  { value: 'nl', label: 'Nederlands' },
  { value: 'en', label: 'English' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
  { value: 'es', label: 'Español' },
] as const;

// Suggestions only — users can add any brand they like.
export const BRAND_SUGGESTIONS = [
  'Zara', 'COS', '& Other Stories', 'Mango', 'Massimo Dutti', 'H&M', 'Arket', 'Sézane',
  'Toteme', 'Ralph Lauren', 'Max Mara', 'Nike', 'Adidas', 'Levi’s', 'Reformation', 'Ganni',
] as const;

export const INTERESTS = [
  'Fashion trends', 'Sustainable fashion', 'Vintage', 'Beauty', 'Hair', 'Skincare', 'Make-up',
  'Lifestyle', 'Travel', 'Workwear', 'Wedding guest', 'Fitness', 'Interior',
] as const;

export const OCCASIONS = [
  'Werk', 'Weekend', 'Date night', 'Diner', 'Feest', 'Bruiloft', 'Vakantie', 'Sporten', 'Sollicitatie', 'Brunch',
] as const;
