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
