import type { LocalizedText } from '../types';

export interface DeliveryZoneConfig {
  id: string;
  label: LocalizedText;
  charge: number;
  enabled: boolean;
}

export interface PaymentMethodConfig {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
  enabled: boolean;
}

/**
 * Centralized Business Configuration for Croch3t Things.
 * The owner can update business contact details, announcements, delivery charges,
 * payment options, and external service IDs here without touching any components.
 */
export const siteConfig = {
  brand: {
    name: 'Croch3t Things',
    tagline: {
      en: 'Handmade with Love',
      bn: 'ভালোবাসায় হাতে তৈরি',
    },
    shortIntro: {
      en: 'Handmade with love, for a more colorful and creative life.',
      bn: 'রঙিন ও সৃজনশীল জীবনের জন্য ভালোবাসায় হাতে তৈরি ক্রোশেট পণ্য।',
    },
    logoPath: '/images/logo/croch3t-things-logo.png',
    location: {
      en: 'Chattogram, Bangladesh',
      bn: 'চট্টগ্রাম, বাংলাদেশ',
    },
    country: 'Bangladesh',
    currency: {
      code: 'BDT',
      symbol: '৳',
    },
    copyrightYear: 2026,
  },

  /**
   * Set whatsappNumber to your full international number without '+' or spaces
   * (e.g. '8801XXXXXXXXX') to enable WhatsApp checkout & floating contact button.
   * Leave empty ('') while unconfigured to display the Facebook Page fallback.
   */
  contact: {
    whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '',
    facebookUrl: 'https://www.facebook.com/Croch3tThings',
    instagramUrl: import.meta.env.VITE_INSTAGRAM_URL || '',
    youtubeUrl: '',
    pinterestUrl: '',
    emailPlaceholder: import.meta.env.VITE_CONTACT_EMAIL || '',
    businessHoursPlaceholder: {
      en: 'Configurable — Message us on Facebook anytime',
      bn: 'সময়সূচি কনফিগারযোগ্য — যেকোনো সময় ফেসবুকে মেসেজ করুন',
    },
  },

  announcementBar: {
    enabled: true,
    messages: [
      {
        en: 'Handmade Crochet Products',
        bn: 'হাতে তৈরি ক্রোশেট পণ্য',
      },
      {
        en: 'Custom Orders Available',
        bn: 'কাস্টম অর্ডার নেওয়া হয়',
      },
      {
        en: 'Delivery Across Bangladesh',
        bn: 'সারা বাংলাদেশে ডেলিভারি',
      },
    ] as LocalizedText[],
  },

  /**
   * Delivery settings: set charge values or toggle enabled status once confirmed.
   * Setting charge to null/0 or disabling shows "Confirm delivery charge on order review".
   */
  delivery: {
    showEstimatedFee: true,
    zones: [
      {
        id: 'inside-chattogram',
        label: {
          en: 'Inside Chattogram (Configurable Fee)',
          bn: 'চট্টগ্রামের ভেতরে (ফি কনফিগারযোগ্য)',
        },
        charge: 70,
        enabled: true,
      },
      {
        id: 'outside-chattogram',
        label: {
          en: 'Outside Chattogram / Across Bangladesh (Configurable Fee)',
          bn: 'চট্টগ্রামের বাইরে / সারা বাংলাদেশ (ফি কনফিগারযোগ্য)',
        },
        charge: 130,
        enabled: true,
      },
    ] as DeliveryZoneConfig[],
  },

  /**
   * Payment options: enable only the payment methods your business actively supports.
   */
  payment: {
    methods: [
      {
        id: 'confirm-via-message',
        label: {
          en: 'Confirm Payment Method via Facebook / WhatsApp',
          bn: 'ফেসবুক / হোয়াটসঅ্যাপে পেমেন্ট পদ্ধতি নিশ্চিত করুন',
        },
        description: {
          en: 'Payment instructions and advance/COD confirmation are finalized directly with our team.',
          bn: 'পেমেন্ট নির্দেশনা এবং অগ্রিম বা ক্যাশ অন ডেলিভারি সরাসরি আমাদের টিমের সাথে নিশ্চিত করা হবে।',
        },
        enabled: true,
      },
      {
        id: 'cash-on-delivery',
        label: {
          en: 'Cash on Delivery (When Enabled)',
          bn: 'ক্যাশ অন ডেলিভারি (সক্রিয় থাকলে)',
        },
        description: {
          en: 'Pay upon receiving your parcel (subject to confirmation for custom orders).',
          bn: 'পার্সেল হাতে পাওয়ার পর পরিশোধ করুন (কাস্টম অর্ডারের ক্ষেত্রে নিশ্চিতকরণ সাপেক্ষে)।',
        },
        enabled: false,
      },
    ] as PaymentMethodConfig[],
  },

  seo: {
    siteUrl: import.meta.env.VITE_SITE_URL || 'https://croch3tthings.example.com',
    googleAnalyticsId: import.meta.env.VITE_GA_MEASUREMENT_ID || '',
    searchConsoleVerification: import.meta.env.VITE_GSC_VERIFICATION || '',
  },

  integrations: {
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '',
    newsletterEndpoint: import.meta.env.VITE_NEWSLETTER_ENDPOINT || '',
    customOrderEndpoint: import.meta.env.VITE_CUSTOM_ORDER_ENDPOINT || '',
    contactEndpoint: import.meta.env.VITE_CONTACT_ENDPOINT || '',
  },
} as const;
