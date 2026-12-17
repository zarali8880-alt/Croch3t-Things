import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { siteConfig } from '../config/siteConfig';
import { categories as fallbackCategories } from '../data/categories';
import { faqItems as fallbackFaqs, galleryItems as fallbackGallery, testimonials as fallbackTestimonials } from '../data/faq';
import { products as fallbackProducts } from '../data/products';
import type {
  Category,
  FaqItem,
  GalleryItem,
  LocalizedText,
  PaymentMethod,
  Product,
  ShippingZone,
  TestimonialItem,
} from '../types';

export interface HomepageBanner {
  id: number;
  title_en: string;
  title_bn: string;
  description_en: string;
  description_bn: string;
  image_url: string;
  cta_label_en: string;
  cta_label_bn: string;
  cta_url: string;
}

export interface StorefrontContent {
  announcement_bar?: {
    enabled: boolean;
    messages: LocalizedText[];
  };
  hero?: {
    headingEn: string;
    headingBn: string;
    subheadingEn: string;
    subheadingBn: string;
    imageUrl: string;
    primaryCtaEn: string;
    primaryCtaBn: string;
    primaryCtaUrl: string;
    secondaryCtaEn: string;
    secondaryCtaBn: string;
    secondaryCtaUrl: string;
  };
  brand_story?: {
    titleEn: string;
    titleBn: string;
    bodyEn: string;
    bodyBn: string;
    imageUrl: string;
    ctaEn: string;
    ctaBn: string;
  };
  custom_banner?: {
    titleEn: string;
    titleBn: string;
    bodyEn: string;
    bodyBn: string;
    ctaEn: string;
    ctaBn: string;
  };
  policies?: {
    shippingReturnsEn: string;
    shippingReturnsBn: string;
    privacyPolicyEn: string;
    privacyPolicyBn: string;
    termsConditionsEn: string;
    termsConditionsBn: string;
  };
}

export interface StorefrontSettings {
  general: {
    businessName: string;
    taglineEn: string;
    taglineBn: string;
    shortIntroEn: string;
    shortIntroBn: string;
    logoPath: string;
    locationEn: string;
    locationBn: string;
  };
  contact: {
    facebookUrl: string;
    instagramUrl: string;
    whatsappNumber: string;
    businessEmail: string;
    contactPhone: string;
    businessHoursEn: string;
    businessHoursBn: string;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    siteUrl: string;
  };
}

interface StorefrontContextValue {
  loaded: boolean;
  categories: Category[];
  products: Product[];
  content: StorefrontContent;
  banners: HomepageBanner[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  faqs: FaqItem[];
  shippingZones: ShippingZone[];
  paymentMethods: PaymentMethod[];
  settings: StorefrontSettings;
  refresh: () => Promise<void>;
}

const defaultSettings: StorefrontSettings = {
  general: {
    businessName: siteConfig.brand.name,
    taglineEn: siteConfig.brand.tagline.en,
    taglineBn: siteConfig.brand.tagline.bn,
    shortIntroEn: siteConfig.brand.shortIntro.en,
    shortIntroBn: siteConfig.brand.shortIntro.bn,
    logoPath: siteConfig.brand.logoPath,
    locationEn: siteConfig.brand.location.en,
    locationBn: siteConfig.brand.location.bn,
  },
  contact: {
    facebookUrl: siteConfig.contact.facebookUrl,
    instagramUrl: siteConfig.contact.instagramUrl,
    whatsappNumber: siteConfig.contact.whatsappNumber,
    businessEmail: siteConfig.contact.emailPlaceholder,
    contactPhone: '',
    businessHoursEn: siteConfig.contact.businessHoursPlaceholder.en,
    businessHoursBn: siteConfig.contact.businessHoursPlaceholder.bn,
  },
  seo: {
    defaultTitle: 'Croch3t Things | Handmade with Love',
    defaultDescription: 'Handmade crochet creations crafted with love in Chattogram, Bangladesh.',
    siteUrl: siteConfig.seo.siteUrl,
  },
};

const StorefrontContext = createContext<StorefrontContextValue | undefined>(undefined);

export const StorefrontProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loaded, setLoaded] = useState(false);
  const [categories, setCategories] = useState<Category[]>(fallbackCategories);
  const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [content, setContent] = useState<StorefrontContent>({});
  const [banners, setBanners] = useState<HomepageBanner[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>(fallbackGallery);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(fallbackTestimonials);
  const [faqs, setFaqs] = useState<FaqItem[]>(fallbackFaqs);
  const [shippingZones, setShippingZones] = useState<ShippingZone[]>(
    siteConfig.delivery.zones.filter((z) => z.enabled)
  );
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(
    siteConfig.payment.methods.filter((m) => m.enabled)
  );
  const [settings, setSettings] = useState<StorefrontSettings>(defaultSettings);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (Array.isArray(data.products)) setProducts(data.products);
      if (data.content) setContent(data.content);
      if (Array.isArray(data.banners)) setBanners(data.banners);
      if (Array.isArray(data.gallery)) setGallery(data.gallery);
      if (Array.isArray(data.testimonials)) setTestimonials(data.testimonials);
      if (Array.isArray(data.faqs)) setFaqs(data.faqs);
      if (Array.isArray(data.shippingZones)) setShippingZones(data.shippingZones);
      if (Array.isArray(data.paymentMethods)) setPaymentMethods(data.paymentMethods);
      if (data.settings) {
        setSettings((prev) => ({
          general: { ...prev.general, ...(data.settings.general || {}) },
          contact: { ...prev.contact, ...(data.settings.contact || {}) },
          seo: { ...prev.seo, ...(data.settings.seo || {}) },
        }));
      }
    } catch {
      // Keep fallback data if backend is offline during static preview
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <StorefrontContext.Provider
      value={{
        loaded,
        categories,
        products,
        content,
        banners,
        gallery,
        testimonials,
        faqs,
        shippingZones,
        paymentMethods,
        settings,
        refresh,
      }}
    >
      {children}
    </StorefrontContext.Provider>
  );
};

export const useStorefront = (): StorefrontContextValue => {
  const ctx = useContext(StorefrontContext);
  if (!ctx) throw new Error('useStorefront must be used within StorefrontProvider');
  return ctx;
};
