export type Language = 'en' | 'bn';

export interface LocalizedText {
  en: string;
  bn: string;
}

export type ProductAvailability =
  | 'available'
  | 'ready_stock'
  | 'made_to_order'
  | 'preorder'
  | 'custom_only'
  | 'inquire';

export interface ProductColorOption {
  name: LocalizedText;
  hex: string;
}

export interface ProductVariant {
  id: number;
  sku: string;
  color_name: string;
  color_hex: string;
  size_name: string;
  design_variation: string;
  price_override: number | null;
  stock_quantity: number;
}

export interface Product {
  id: string;
  numericId?: number;
  sku?: string;
  slug: string;
  name: LocalizedText;
  shortDescription: LocalizedText;
  description: LocalizedText;
  categorySlug: string;
  categoryId?: number;
  price: number;
  salePrice?: number;
  stockQuantity?: number;
  images: string[];
  colors: ProductColorOption[];
  sizes: LocalizedText[];
  variants?: ProductVariant[];
  availability: ProductAvailability;
  featured: boolean;
  isNewArrival?: boolean;
  customizable: boolean;
  customizationHint?: LocalizedText;
  materials?: string;
  productionTime?: string;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  isDemo: boolean;
}

export type CategorySlug = string;

export interface Category {
  id?: number;
  slug: CategorySlug;
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  isPrimary: boolean;
  sortOrder: number;
  seoTitle?: string;
  seoDescription?: string;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  numericProductId?: number;
  slug: string;
  name: LocalizedText;
  price: number;
  image: string;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  customNote?: string;
}

export interface GalleryItem {
  id: string;
  image: string;
  caption: LocalizedText;
  altText?: string;
  categorySlug: CategorySlug;
  linkUrl?: string;
  isSamplePreview: boolean;
}

export interface FaqItem {
  id: string;
  category?: string;
  question: LocalizedText;
  answer: LocalizedText;
}

export interface TestimonialItem {
  id: string;
  customerName: string;
  location?: string;
  quote: LocalizedText;
  verified: boolean;
}

export interface ShippingZone {
  id: string;
  numericId?: number;
  label: LocalizedText;
  charge: number;
  freeThreshold?: number | null;
  estimatedDays?: string;
  enabled: boolean;
}

export interface PaymentMethod {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
  instructions?: string;
  requiresReference?: boolean;
  enabled: boolean;
}
