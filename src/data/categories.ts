import type { Category } from '../types';

/**
 * Centralized Product Categories.
 * Primary categories (Key Rings, Bags, Flowers) are ordered first and marked isPrimary: true.
 */
export const categories: Category[] = [
  {
    slug: 'key-rings',
    name: {
      en: 'Crochet Key Rings',
      bn: 'ক্রোশেট কী-রিং',
    },
    description: {
      en: 'Charming handmade flower, heart, teddy, and character key rings crafted to brighten everyday keys and bags.',
      bn: 'দৈনন্দিন চাবি ও ব্যাগের সৌন্দর্য বাড়াতে হাতে তৈরি ফুল, হার্ট ও কিউট কী-রিং।',
    },
    image: '/images/categories/key-rings.jpg',
    isPrimary: true,
    sortOrder: 1,
  },
  {
    slug: 'bags',
    name: {
      en: 'Crochet Bags',
      bn: 'ক্রোশেট ব্যাগ',
    },
    description: {
      en: 'Warmly textured handmade tote bags, mini handbags, daisy bags, and shoulder bags stitched for style and everyday ease.',
      bn: 'নান্দনিক ও টেকসই হাতে তৈরি টোট ব্যাগ, মিনি হ্যান্ডব্যাগ, ডেইজি ব্যাগ ও শোল্ডার ব্যাগ।',
    },
    image: '/images/categories/bags.jpg',
    isPrimary: true,
    sortOrder: 2,
  },
  {
    slug: 'flowers',
    name: {
      en: 'Crochet Flowers',
      bn: 'ক্রোশেট ফুল',
    },
    description: {
      en: 'Everlasting handmade crochet rose bouquets, tulip arrangements, sunflowers, and delicate single stems.',
      bn: 'চিরসবুজ ও প্রাণবন্ত হাতে তৈরি গোলাপ, টিউলিপ, সূর্যমুখী ও ডেইজি ফুলের তোড়া।',
    },
    image: '/images/categories/flowers.jpg',
    isPrimary: true,
    sortOrder: 3,
  },
  {
    slug: 'amigurumi-toys',
    name: {
      en: 'Amigurumi & Toys',
      bn: 'অ্যামিগুরুমি ও খেলনা',
    },
    description: {
      en: 'Soft, lovable handmade amigurumi plush companions and collectible mini characters.',
      bn: 'নরম ও আদুরে হাতে তৈরি অ্যামিগুরুমি পুতুল ও মিনি ক্যারেক্টার।',
    },
    image: '/images/categories/amigurumi.jpg',
    isPrimary: false,
    sortOrder: 4,
  },
  {
    slug: 'accessories',
    name: {
      en: 'Accessories',
      bn: 'অ্যাক্সেসরিজ',
    },
    description: {
      en: 'Delicate crochet hair clips, scrunchies, coasters, and wearable handmade accents.',
      bn: 'হাতে তৈরি ক্রোশেট হেয়ার ক্লিপ, কোস্টার ও নান্দনিক অ্যাক্সেসরিজ।',
    },
    image: '/images/categories/accessories.jpg',
    isPrimary: false,
    sortOrder: 5,
  },
  {
    slug: 'home-decor',
    name: {
      en: 'Home Decor',
      bn: 'হোম ডেকর',
    },
    description: {
      en: 'Warm crochet storage baskets, table accents, and cozy touches for your space.',
      bn: 'ঘরের সৌন্দর্য বাড়াতে হাতে তৈরি ক্রোশেট বাস্কেট ও টেবিল ডেকর।',
    },
    image: '/images/categories/home-decor.jpg',
    isPrimary: false,
    sortOrder: 6,
  },
  {
    slug: 'handmade-gifts',
    name: {
      en: 'Handmade Gifts',
      bn: 'হাতে তৈরি গিফট',
    },
    description: {
      en: 'Thoughtfully curated crochet gift boxes and custom keepsakes for birthdays and special moments.',
      bn: 'বিশেষ দিন ও প্রিয়জনের জন্য হাতে তৈরি ক্রোশেট গিফট সেট ও স্মারক।',
    },
    image: '/images/categories/handmade-gifts.jpg',
    isPrimary: false,
    sortOrder: 7,
  },
];

export const getCategoryBySlug = (slug: string): Category | undefined =>
  categories.find((c) => c.slug === slug);
