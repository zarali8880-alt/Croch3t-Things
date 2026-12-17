import type { Product } from '../types';

/**
 * Centralized Product Catalog for Croch3t Things.
 * IMPORTANT: All items below are editable DEMO placeholders (`isDemo: true`).
 * Update names, BDT prices, images (in `public/images/products/`), colors, and
 * availability statuses directly here before launching production sales.
 */
export const products: Product[] = [
  // ========================
  // A. CROCHET KEY RINGS (Primary Priority)
  // ========================
  {
    id: 'demo-kr-sunflower',
    slug: 'crochet-sunflower-key-ring',
    name: {
      en: 'Sunflower Keychain',
      bn: 'সূর্যমুখী ক্রোশেট কী-রিং',
    },
    shortDescription: {
      en: 'Hand-stitched golden sunflower key ring with soft cotton yarn and sturdy metal clasp.',
      bn: 'নরম কটন সুতায় হাতে বোনা উজ্জ্বল সূর্যমুখী ফুল ও মজবুত মেটাল ক্ল্যাস্পযুক্ত কী-রিং।',
    },
    description: {
      en: 'Brighten your keys, tote bag, or backpack with this cheerful handmade crochet sunflower key ring. Carefully stitched petal by petal with soft cotton-blend yarn and finished with a durable metal keyring clasp. Petal and center colors can be customized upon request.',
      bn: 'আপনার চাবি, টোট ব্যাগ বা ব্যাকপ্যাকে আনন্দের ছোঁয়া যোগ করতে হাতে তৈরি ক্রোশেট সূর্যমুখী কী-রিং। প্রতিটি পাপড়ি যত্নসহকারে কটন সুতা দিয়ে বোনা। আপনার পছন্দ অনুযায়ী রঙ কাস্টমাইজ করা যাবে।',
    },
    categorySlug: 'key-rings',
    price: 250,
    images: ['/images/categories/key-rings.jpg'],
    colors: [
      { name: { en: 'Sunflower Gold', bn: 'সোনালি হলুদ' }, hex: '#EAB308' },
      { name: { en: 'Warm Mustard', bn: 'সরিষা হলুদ' }, hex: '#CA8A04' },
      { name: { en: 'Custom Color', bn: 'কাস্টম রঙ' }, hex: '#E9BFA9' },
    ],
    sizes: [{ en: 'Standard (~7 cm)', bn: 'স্ট্যান্ডার্ড (~৭ সেমি)' }],
    availability: 'made_to_order',
    featured: true,
    customizable: true,
    customizationHint: {
      en: 'Custom petal shades, gift card tag, or gold/silver clasp available on request.',
      bn: 'অনুরোধে পাপড়ির রঙ, গিফট ট্যাগ ও ক্ল্যাস্পের রঙ পরিবর্তনযোগ্য।',
    },
    createdAt: '2026-12-10',
    isDemo: true,
  },
  {
    id: 'demo-kr-cherry-blossom',
    slug: 'crochet-cherry-blossom-key-ring',
    name: {
      en: 'Cherry Blossom Keychain',
      bn: 'চেরি ব্লসম ক্রোশেট কী-রিং',
    },
    shortDescription: {
      en: 'Delicate five-petal sakura flower key ring with embroidered center accents.',
      bn: 'সূক্ষ্ম পাঁচ পাপড়ির চেরি ব্লসম ফুল ও এমব্রয়ডারি কেন্দ্রযুক্ত হাতে তৈরি কী-রিং।',
    },
    description: {
      en: 'Inspired by soft spring blossoms, this lightweight crochet flower key ring features five neat petals and delicate hand-embroidered stamen details. Ideal as an everyday bag charm or thoughtful little gift.',
      bn: 'বসন্তের কোমল ফুলে অনুপ্রাণিত এই হালকা ক্রোশেট ফুলের কী-রিংটিতে রয়েছে পাঁচটি নিখুঁত পাপড়ি ও সূক্ষ্ম সুতার কাজ। ব্যাগ চার্ম বা উপহার হিসেবে অসাধারণ।',
    },
    categorySlug: 'key-rings',
    price: 250,
    images: ['/images/products/cherry-blossom-keychain.jpg'],
    colors: [
      { name: { en: 'Blush Pink', bn: 'ব্লাশ পিংক' }, hex: '#F4ACB7' },
      { name: { en: 'Soft Cream', bn: 'সফট ক্রিম' }, hex: '#EAD2BD' },
      { name: { en: 'Dusty Peach', bn: 'ডাস্টি পিচ' }, hex: '#E9BFA9' },
    ],
    sizes: [{ en: 'Standard (~6.5 cm)', bn: 'স্ট্যান্ডার্ড (~৬.৫ সেমি)' }],
    availability: 'made_to_order',
    featured: true,
    customizable: true,
    customizationHint: {
      en: 'Available in pastel pink, ivory, lavender, or custom duo-tone palettes.',
      bn: 'প্যাস্টেল পিংক, আইভরি, ল্যাভেন্ডার বা পছন্দসই রঙে তৈরি করা যাবে।',
    },
    createdAt: '2026-12-09',
    isDemo: true,
  },
  {
    id: 'demo-kr-teddy',
    slug: 'crochet-teddy-bear-key-ring',
    name: {
      en: 'Crochet Teddy Bear Key Ring',
      bn: 'ক্রোশেট টেডি বিয়ার কী-রিং',
    },
    shortDescription: {
      en: 'Cuddly miniature amigurumi bear key ring crafted with snug stitches.',
      bn: 'নিখুঁত অ্যামিগুরুমি স্টিচে হাতে বোনা কিউট মিনিয়েচার টেডি বিয়ার কী-রিং।',
    },
    description: {
      en: 'A pocket-sized handmade teddy bear amigurumi key ring with sweet stitched features and a sturdy keyring clasp. Thoughtfully stuffed for a soft, lasting shape.',
      bn: 'ছোট্ট হাতে বোনা টেডি বিয়ার অ্যামিগুরুমি কী-রিং, যা চাবি বা ব্যাগে সহজেই ঝোলানো যায়।',
    },
    categorySlug: 'key-rings',
    price: 350,
    images: ['/images/categories/amigurumi.jpg'],
    colors: [
      { name: { en: 'Honey Mocha', bn: 'হানি মোকা' }, hex: '#B47B49' },
      { name: { en: 'Cocoa Brown', bn: 'কোকো ব্রাউন' }, hex: '#713B13' },
      { name: { en: 'Vanilla Cream', bn: 'ভ্যানিলা ক্রিম' }, hex: '#EAD2BD' },
    ],
    sizes: [{ en: 'Mini (~8 cm)', bn: 'মিনি (~৮ সেমি)' }],
    availability: 'made_to_order',
    featured: false,
    customizable: true,
    customizationHint: {
      en: 'Add a tiny crochet bow or scarf in your favorite shade.',
      bn: 'পছন্দের রঙের ছোট্ট বো বা স্কার্ফ যোগ করা যাবে।',
    },
    createdAt: '2026-12-06',
    isDemo: true,
  },
  {
    id: 'demo-kr-heart',
    slug: 'crochet-heart-key-ring',
    name: {
      en: 'Crochet Heart Key Ring',
      bn: 'ক্রোশেট হার্ট কী-রিং',
    },
    shortDescription: {
      en: 'Plump, hand-stuffed puff heart key ring perfect for couples and everyday gifting.',
      bn: 'নরম ও সুন্দর হাতে বোনা হার্ট কী-রিং—প্রিয়জনকে উপহার দেওয়ার জন্য দারুণ।',
    },
    description: {
      en: 'Simple, timeless, and filled with care. This plump crochet heart key ring can be crafted in single shades or matching couple sets with optional initial charms.',
      bn: 'সহজ কিন্তু চিরন্তন সুন্দর হাতে বোনা হার্ট কী-রিং। কাপল সেট বা পছন্দসই রঙে অর্ডার করা যাবে।',
    },
    categorySlug: 'key-rings',
    price: 180,
    images: ['/images/placeholder/heart-keyring'],
    colors: [
      { name: { en: 'Dusty Rose', bn: 'ডাস্টি রোজ' }, hex: '#D98A95' },
      { name: { en: 'Mocha Brown', bn: 'মোকা ব্রাউন' }, hex: '#713B13' },
      { name: { en: 'Warm Peach', bn: 'ওয়ার্ম পিচ' }, hex: '#E9BFA9' },
    ],
    sizes: [{ en: 'Standard (~5.5 cm)', bn: 'স্ট্যান্ডার্ড (~৫.৫ সেমি)' }],
    availability: 'custom_only',
    featured: false,
    customizable: true,
    createdAt: '2026-12-03',
    isDemo: true,
  },

  // ========================
  // B. CROCHET BAGS (Primary Priority)
  // ========================
  {
    id: 'demo-bag-daisy-tote',
    slug: 'daisy-crochet-tote-bag',
    name: {
      en: 'Daisy Tote Bag',
      bn: 'ডেইজি ক্রোশেট টোট ব্যাগ',
    },
    shortDescription: {
      en: 'Warm caramel crochet tote bag adorned with a raised handmade daisy blossom.',
      bn: 'হাতে বোনা ডেইজি ফুলের মোটিফযুক্ত উষ্ণ ক্যারামেল রঙের ক্রোশেট টোট ব্যাগ।',
    },
    description: {
      en: 'Designed for everyday outings, university days, or coffee dates, our Daisy Tote Bag combines sturdy braided handles with dense, shapely stitches and a signature handmade daisy motif. Dimensions, strap length, inner lining, and yarn colors are customizable.',
      bn: 'দৈনন্দিন ব্যবহার বা আউটিংয়ের জন্য উপযোগী মজবুত হাতল ও ডেইজি ফুলের কাজ করা ক্রোশেট টোট ব্যাগ। আপনার চাহিদা অনুযায়ী মাপ, ভেতরের লাইনিং ও রঙ কাস্টমাইজ করা যাবে।',
    },
    categorySlug: 'bags',
    price: 950,
    salePrice: 750,
    images: ['/images/categories/bags.jpg'],
    colors: [
      { name: { en: 'Caramel Mocha', bn: 'ক্যারামেল মোকা' }, hex: '#9A6234' },
      { name: { en: 'Warm Cream', bn: 'ওয়ার্ম ক্রিম' }, hex: '#EAD2BD' },
      { name: { en: 'Deep Espresso', bn: 'ডিপ এসপ্রেসো' }, hex: '#48270F' },
    ],
    sizes: [
      { en: 'Medium Everyday', bn: 'মাঝারি (দৈনন্দিন)' },
      { en: 'Large Tote', bn: 'বড় টোট' },
    ],
    availability: 'made_to_order',
    featured: true,
    customizable: true,
    customizationHint: {
      en: 'Optional zipper/magnetic button closure & fabric lining can be configured on order.',
      bn: 'অনুরোধে জিপার, ম্যাগনেটিক বাটন বা কাপড়ের লাইনিং যোগ করা যায়।',
    },
    createdAt: '2026-12-11',
    isDemo: true,
  },
  {
    id: 'demo-bag-mini-handbag',
    slug: 'mini-crochet-handbag',
    name: {
      en: 'Mini Crochet Handbag',
      bn: 'মিনি ক্রোশেট হ্যান্ডব্যাগ',
    },
    shortDescription: {
      en: 'Softly structured cream crochet mini handbag ideal for brunch and festive occasions.',
      bn: 'হালকা ও স্টাইলিশ ক্রিম রঙের মিনি ক্রোশেট হ্যান্ডব্যাগ—যেকোনো অনুষ্ঠানের জন্য মানানসই।',
    },
    description: {
      en: 'A charming compact crochet handbag that holds your phone, lip balm, keys, and small essentials while elevating soft neutral and festive outfits alike.',
      bn: 'ফোন, চাবি ও প্রয়োজনীয় ছোট জিনিস রাখার জন্য আদর্শ কমপ্যাক্ট হাতে তৈরি মিনি হ্যান্ডব্যাগ।',
    },
    categorySlug: 'bags',
    price: 680,
    images: ['/images/banners/hero-showcase.jpg'],
    colors: [
      { name: { en: 'Soft Ivory', bn: 'সফট আইভরি' }, hex: '#F3E7D8' },
      { name: { en: 'Blush Pink', bn: 'ব্লাশ পিংক' }, hex: '#E9BFA9' },
    ],
    sizes: [{ en: 'Mini (~20 x 16 cm)', bn: 'মিনি (~২০ x ১৬ সেমি)' }],
    availability: 'made_to_order',
    featured: true,
    customizable: true,
    createdAt: '2026-12-08',
    isDemo: true,
  },
  {
    id: 'demo-bag-granny-square',
    slug: 'crochet-granny-square-bag',
    name: {
      en: 'Crochet Granny Square Bag',
      bn: 'গ্র্যানি স্কয়ার ক্রোশেট ব্যাগ',
    },
    shortDescription: {
      en: 'Artisanal patchwork granny-square shoulder bag in warm mocha and beige tones.',
      bn: 'মোকা ও বেইজ টোনের ক্লাসিক গ্র্যানি স্কয়ার প্যাটার্নে হাতে বোনা শোল্ডার ব্যাগ।',
    },
    description: {
      en: 'Classic floral granny squares joined cleanly by hand into a roomy, character-rich shoulder bag. Tell us your preferred palette to craft a one-of-a-kind color story.',
      bn: 'ক্লাসিক ফ্লোরাল গ্র্যানি স্কয়ার জোড়া দিয়ে তৈরি প্রশস্ত ও নান্দনিক শোল্ডার ব্যাগ। পছন্দের কালার প্যালেটে কাস্টমাইজ করা যাবে।',
    },
    categorySlug: 'bags',
    price: 1150,
    images: ['/images/placeholder/granny-bag'],
    colors: [
      { name: { en: 'Mocha & Cream', bn: 'মোকা ও ক্রিম' }, hex: '#713B13' },
      { name: { en: 'Peach Blossom', bn: 'পিচ ব্লসম' }, hex: '#E9BFA9' },
    ],
    sizes: [{ en: 'Shoulder Standard', bn: 'শোল্ডার স্ট্যান্ডার্ড' }],
    availability: 'custom_only',
    featured: false,
    customizable: true,
    createdAt: '2026-12-02',
    isDemo: true,
  },

  // ========================
  // C. CROCHET FLOWERS (Primary Priority)
  // ========================
  {
    id: 'demo-fl-tulip-bouquet',
    slug: 'crochet-tulip-bouquet',
    name: {
      en: 'Tulip Flower Bouquet',
      bn: 'ক্রোশেট টিউলিপ ফুলের তোড়া',
    },
    shortDescription: {
      en: 'Everlasting pastel pink crochet tulips with sculpted green leaves that never wilt.',
      bn: 'কখনও না শুকানো প্যাস্টেল গোলাপি হাতে তৈরি টিউলিপ ফুল ও সবুজ পাতার তোড়া।',
    },
    description: {
      en: 'Hand-crocheted petal by petal over flexible stems so you can arrange them freely in a vase or gift wrap. Perfect for anniversaries, birthdays, graduations, or warm bedside decor.',
      bn: 'নমনীয় ডাঁটার ওপর প্রতিটি পাপড়ি হাতে বুনে তৈরি করা টিউলিপ তোড়া, যা উপহার বা ঘরের সাজসজ্জার জন্য দীর্ঘস্থায়ী সৌন্দর্য দেবে।',
    },
    categorySlug: 'flowers',
    price: 450,
    images: ['/images/products/tulip-bouquet.jpg'],
    colors: [
      { name: { en: 'Dusty Pink', bn: 'ডাস্টি পিংক' }, hex: '#E4A7B2' },
      { name: { en: 'Cream White', bn: 'ক্রিম সাদা' }, hex: '#F5EDE4' },
      { name: { en: 'Butter Yellow', bn: 'হলুদ' }, hex: '#F3D27A' },
    ],
    sizes: [
      { en: '3 Stems', bn: '৩টি ফুল' },
      { en: '5 Stems', bn: '৫টি ফুল' },
      { en: '7 Stems', bn: '৭টি ফুল' },
    ],
    availability: 'made_to_order',
    featured: true,
    customizable: true,
    customizationHint: {
      en: 'Stem count, mixed tulip colors, and boutique kraft/ribbon wrapping can be selected on request.',
      bn: 'ফুলের সংখ্যা, মিশ্র রঙ এবং গিফট র‍্যাপিং আপনার পছন্দমতো নেওয়া যাবে।',
    },
    createdAt: '2026-12-10',
    isDemo: true,
  },
  {
    id: 'demo-fl-rose-bouquet',
    slug: 'crochet-rose-bouquet',
    name: {
      en: 'Crochet Rose Bouquet',
      bn: 'ক্রোশেট গোলাপ ফুলের তোড়া',
    },
    shortDescription: {
      en: 'Romantic layered dusty-rose crochet blooms with delicate veined leaves.',
      bn: 'স্তরে স্তরে বোনা ডাস্টি-রোজ ক্রোশেট গোলাপ ও সূক্ষ্ম পাতার চিরসবুজ তোড়া।',
    },
    description: {
      en: 'Layered cotton-yarn rose blooms crafted to preserve a meaningful moment forever. Available as single long-stem roses or full custom-wrapped bouquets.',
      bn: 'বিশেষ মুহূর্তকে চিরস্থায়ী করতে স্তরে স্তরে হাতে বোনা গোলাপ ফুলের তোড়া। সিঙ্গেল স্টিক বা পূর্ণ তোড়া হিসেবে অর্ডার করা যাবে।',
    },
    categorySlug: 'flowers',
    price: 650,
    images: ['/images/categories/flowers.jpg'],
    colors: [
      { name: { en: 'Dusty Rose', bn: 'ডাস্টি রোজ' }, hex: '#C98A95' },
      { name: { en: 'Ruby Red', bn: 'গাঢ় লাল' }, hex: '#9E323D' },
      { name: { en: 'Champagne Cream', bn: 'শ্যাম্পেইন ক্রিম' }, hex: '#EAD2BD' },
    ],
    sizes: [
      { en: '3 Roses', bn: '৩টি গোলাপ' },
      { en: '6 Roses', bn: '৬টি গোলাপ' },
    ],
    availability: 'made_to_order',
    featured: true,
    customizable: true,
    createdAt: '2026-12-09',
    isDemo: true,
  },
  {
    id: 'demo-fl-sunflower-stem',
    slug: 'crochet-sunflower-stem',
    name: {
      en: 'Crochet Sunflower Stem',
      bn: 'ক্রোশেট সূর্যমুখী ফুল',
    },
    shortDescription: {
      en: 'Single radiant crochet sunflower stem with dual leaves for desk jars or gift wrapping.',
      bn: 'ডেস্ক জারে সাজানো বা সিঙ্গেল গিফটের জন্য হাতে তৈরি উজ্জ্বল সূর্যমুখী ফুল।',
    },
    description: {
      en: 'A warm, cheerful single sunflower stem crafted with rich brown textured seeds and golden petals. Combine with baby-breath or wrapping paper via Custom Orders.',
      bn: 'উজ্জ্বল সোনালি পাপড়ি ও টেক্সচার্ড বাদামি কেন্দ্রের হাতে তৈরি সূর্যমুখী ফুল।',
    },
    categorySlug: 'flowers',
    price: 220,
    images: ['/images/placeholder/sunflower-stem'],
    colors: [{ name: { en: 'Golden Yellow', bn: 'সোনালি হলুদ' }, hex: '#EAB308' }],
    sizes: [{ en: 'Single Stem (~30 cm)', bn: 'সিঙ্গেল স্টিক (~৩০ সেমি)' }],
    availability: 'custom_only',
    featured: false,
    customizable: true,
    createdAt: '2026-12-04',
    isDemo: true,
  },

  // ========================
  // D. ADDITIONAL CATEGORIES
  // ========================
  {
    id: 'demo-am-bunny-companion',
    slug: 'crochet-amigurumi-bear-companion',
    name: {
      en: 'Handmade Amigurumi Bear',
      bn: 'হাতে তৈরি অ্যামিগুরুমি বিয়ার',
    },
    shortDescription: {
      en: 'Softly stuffed handmade crochet bear plushie crafted with gentle cotton yarn.',
      bn: 'নরম কটন সুতায় হাতে বোনা আদুরে অ্যামিগুরুমি টেডি বিয়ার পুতুল।',
    },
    description: {
      en: 'A sweet keepsake plush companion crafted stitch-by-stitch with hypoallergenic fiberfill. Great for desk styling, nursery shelves, and gifting.',
      bn: 'ডেস্ক সাজানো বা উপহার দেওয়ার জন্য হাতে তৈরি নরম অ্যামিগুরুমি পুতুল।',
    },
    categorySlug: 'amigurumi-toys',
    price: 550,
    images: ['/images/categories/amigurumi.jpg'],
    colors: [
      { name: { en: 'Warm Caramel', bn: 'ওয়ার্ম ক্যারামেল' }, hex: '#B47B49' },
      { name: { en: 'Oatmeal Cream', bn: 'ওটমিল ক্রিম' }, hex: '#EAD2BD' },
    ],
    sizes: [{ en: 'Small (~12 cm)', bn: 'ছোট (~১২ সেমি)' }],
    availability: 'made_to_order',
    featured: false,
    customizable: true,
    createdAt: '2026-12-05',
    isDemo: true,
  },
  {
    id: 'demo-acc-daisy-clips',
    slug: 'crochet-daisy-clip-coaster-set',
    name: {
      en: 'Daisy Hair Clips & Lace Coaster',
      bn: 'ডেইজি হেয়ার ক্লিপ ও কোস্টার সেট',
    },
    shortDescription: {
      en: 'Handmade daisy hair clips paired with a scalloped cream crochet mug coaster.',
      bn: 'হাতে বোনা ডেইজি হেয়ার ক্লিপ এবং সুন্দর স্ক্যালপড ক্রিম ক্রোশেট কোস্টার।',
    },
    description: {
      en: 'Add soft botanical charm to everyday hair styling and coffee tables with our handmade daisy clips and vintage-inspired lace coaster.',
      bn: 'দৈনন্দিন হেয়ার স্টাইল ও কফি টেবিলে কোমল সৌন্দর্য যোগ করতে ডেইজি ক্লিপ ও লেস কোস্টার।',
    },
    categorySlug: 'accessories',
    price: 320,
    images: ['/images/categories/accessories.jpg'],
    colors: [{ name: { en: 'Ivory & Sun Yellow', bn: 'আইভরি ও হলুদ' }, hex: '#F8EDE3' }],
    sizes: [{ en: 'Set of Clips / Coaster', bn: 'ক্লিপ ও কোস্টার সেট' }],
    availability: 'made_to_order',
    featured: false,
    customizable: true,
    createdAt: '2026-12-05',
    isDemo: true,
  },
  {
    id: 'demo-hd-daisy-basket',
    slug: 'crochet-daisy-storage-basket',
    name: {
      en: 'Two-Tone Crochet Storage Basket',
      bn: 'হাতে বোনা ক্রোশেট স্টোরেজ বাস্কেট',
    },
    shortDescription: {
      en: 'Sturdy dusty-rose and cream crochet organizer basket with a sweet daisy detail.',
      bn: 'ড্রেসিং টেবিল বা ডেস্ক গুছিয়ে রাখার জন্য ডেইজি ফুলসহ মজবুত ক্রোশেট বাস্কেট।',
    },
    description: {
      en: 'Keep skincare, jewelry, yarn, or desk essentials neatly organized inside this thick-cord handmade crochet basket featuring a delicate daisy embellishment.',
      bn: 'স্কিনকেয়ার, গহনা বা ডেস্কের জিনিস গুছিয়ে রাখার জন্য ডাবল-থিক সুতায় হাতে বোনা সুন্দর বাস্কেট।',
    },
    categorySlug: 'home-decor',
    price: 590,
    images: ['/images/categories/home-decor.jpg'],
    colors: [
      { name: { en: 'Dusty Rose & Cream', bn: 'ডাস্টি রোজ ও ক্রিম' }, hex: '#D8A39D' },
      { name: { en: 'Mocha & Beige', bn: 'মোকা ও বেইজ' }, hex: '#713B13' },
    ],
    sizes: [{ en: 'Desk Organizer (~15 cm)', bn: 'ডেস্ক অর্গানাইজার (~১৫ সেমি)' }],
    availability: 'made_to_order',
    featured: false,
    customizable: true,
    createdAt: '2026-12-04',
    isDemo: true,
  },
  {
    id: 'demo-gift-keepsake-box',
    slug: 'handmade-crochet-gift-box',
    name: {
      en: 'Curated Crochet Keepsake Gift Box',
      bn: 'কিউরেটেড ক্রোশেট গিফট বক্স',
    },
    shortDescription: {
      en: 'Gift-ready ribbon box combining a crochet sunflower and plush heart key ring.',
      bn: 'সাতিন রিবন মোড়ানো বক্সে সূর্যমুখী ফুল ও হার্ট কী-রিংয়ের বিশেষ গিফট সেট।',
    },
    description: {
      en: 'Thoughtfully packaged in a warm keepsake box with tissue and satin ribbon. Mix and match key rings, mini blooms, or handwritten notes via our Custom Orders page.',
      bn: 'বিশেষ দিনের উপহারের জন্য চমৎকার প্যাকেজিংয়ে সাজানো ক্রোশেট গিফট বক্স। কাস্টম অর্ডারের মাধ্যমে নিজের মতো করে সাজিয়ে নিতে পারেন।',
    },
    categorySlug: 'handmade-gifts',
    price: 490,
    images: ['/images/categories/handmade-gifts.jpg'],
    colors: [
      { name: { en: 'Sunflower & Blush', bn: 'সূর্যমুখী ও ব্লাশ' }, hex: '#E9BFA9' },
      { name: { en: 'Custom Gift Palette', bn: 'কাস্টম গিফট প্যালেট' }, hex: '#EAD2BD' },
    ],
    sizes: [{ en: 'Boutique Gift Box', bn: 'বুটিক গিফট বক্স' }],
    availability: 'made_to_order',
    featured: false,
    customizable: true,
    createdAt: '2026-12-07',
    isDemo: true,
  },
];

export const getProductBySlug = (slug: string): Product | undefined =>
  products.find((p) => p.slug === slug);

export const getProductsByCategory = (categorySlug: string): Product[] =>
  products.filter((p) => p.categorySlug === categorySlug);

export const getFeaturedProducts = (): Product[] =>
  products.filter((p) => p.featured);
