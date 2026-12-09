// Hand-written types for the tables the app uses. Keep in sync with
// supabase/migrations. (You can also generate them: see README.)

export type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_path: string | null;
  is_private: boolean;
  points: number;
  onboarding_completed: boolean;
  created_at: string;
};

export type Budget = 'low' | 'medium' | 'high' | 'luxury';

export type StyleProfile = {
  user_id: string;
  country: string | null;
  language: string | null;
  age_range: string | null;
  styles: string[];
  colors: string[];
  fit: string[];
  budget: Budget | null;
  brands: string[];
  interests: string[];
  allow_personalized_ai: boolean;
  allow_location_weather: boolean;
  marketing_opt_in: boolean;
};

export type WardrobeCategory =
  | 'top' | 'bottom' | 'dress' | 'outerwear' | 'shoes' | 'bag'
  | 'accessory' | 'jewelry' | 'swimwear' | 'activewear' | 'other';

export type WardrobeItem = {
  id: string;
  user_id: string;
  image_path: string;
  name: string | null;
  category: WardrobeCategory | null;
  subcategory: string | null;
  colors: string[];
  material: string | null;
  styles: string[];
  seasons: string[];
  brand: string | null;
  times_worn: number;
  last_worn_at: string | null;
  ai_status: 'pending' | 'done' | 'failed' | 'skipped';
  favorite: boolean;
  created_at: string;
};

export type Product = {
  id: string;
  name: string;
  brand: string;
  price: number;
  currency: string;
  image_url: string;
  product_url: string;
  shop_name: string;
  category: string | null;
};

export type OutfitItemRow = {
  id: string;
  slot: string | null;
  note: string | null;
  position: number;
  wardrobe_item: WardrobeItem | null;
  product: Product | null;
};

export type Outfit = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  occasion: string | null;
  style: string | null;
  budget: string | null;
  source: 'manual' | 'studio' | 'daily';
  saved: boolean;
  created_at: string;
  outfit_items?: OutfitItemRow[];
};

/** Columns to select for an outfit with its items (own wardrobe or feed products only). */
export const OUTFIT_SELECT =
  '*, outfit_items(id, slot, note, position, wardrobe_item:wardrobe_items(*), product:products(id, name, brand, price, currency, image_url, product_url, shop_name, category))';

export type Post = {
  id: string;
  user_id: string;
  outfit_id: string | null;
  image_path: string;
  caption: string | null;
  like_count: number;
  created_at: string;
  author?: Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_path'> | null;
};

export const POST_SELECT = '*, author:profiles!posts_user_id_fkey(id, username, display_name, avatar_path)';

export type Challenge = {
  id: string;
  title: string;
  description: string;
  kind: 'style' | 'wardrobe' | 'community' | 'style_this_item';
  image_url: string | null;
  points: number;
  ends_at: string | null;
};
