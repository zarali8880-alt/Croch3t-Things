import type { FaqItem, GalleryItem, TestimonialItem } from '../types';

export const galleryItems: GalleryItem[] = [
  {
    id: 'gal-1',
    image: '/images/categories/flowers.jpg',
    caption: {
      en: 'Dusty-rose crochet rose bouquet (Sample Showcase)',
      bn: 'ডাস্টি-রোজ ক্রোশেট গোলাপের তোড়া (নমুনা প্রদর্শনী)',
    },
    categorySlug: 'flowers',
    isSamplePreview: true,
  },
  {
    id: 'gal-2',
    image: '/images/categories/key-rings.jpg',
    caption: {
      en: 'Handmade sunflower key ring (Sample Showcase)',
      bn: 'হাতে তৈরি সূর্যমুখী কী-রিং (নমুনা প্রদর্শনী)',
    },
    categorySlug: 'key-rings',
    isSamplePreview: true,
  },
  {
    id: 'gal-3',
    image: '/images/categories/bags.jpg',
    caption: {
      en: 'Caramel daisy crochet tote bag (Sample Showcase)',
      bn: 'ডেইজি ক্রোশেট টোট ব্যাগ (নমুনা প্রদর্শনী)',
    },
    categorySlug: 'bags',
    isSamplePreview: true,
  },
  {
    id: 'gal-4',
    image: '/images/categories/amigurumi.jpg',
    caption: {
      en: 'Honey-brown crochet teddy bear key ring (Sample Showcase)',
      bn: 'ক্রোশেট টেডি বিয়ার কী-রিং (নমুনা প্রদর্শনী)',
    },
    categorySlug: 'amigurumi-toys',
    isSamplePreview: true,
  },
  {
    id: 'gal-5',
    image: '/images/products/tulip-bouquet.jpg',
    caption: {
      en: 'Pastel pink crochet tulip bouquet (Sample Showcase)',
      bn: 'প্যাস্টেল গোলাপি টিউলিপ তোড়া (নমুনা প্রদর্শনী)',
    },
    categorySlug: 'flowers',
    isSamplePreview: true,
  },
];

/**
 * Editable Customer Testimonials.
 * Keep empty (`[]`) or only add `verified: true` quotes supplied directly by your customers.
 * We never fabricate customer identities, ratings, or review counts.
 */
export const testimonials: TestimonialItem[] = [];

export const faqItems: FaqItem[] = [
  {
    id: 'faq-1',
    question: {
      en: 'How can I order a crochet product?',
      bn: 'আমি কীভাবে একটি ক্রোশেট পণ্য অর্ডার করতে পারি?',
    },
    answer: {
      en: 'Browse our collection, select your preferred color, size, and quantity, and add items to your Shopping Cart. At Checkout, fill in your delivery details to prepare a complete order summary you can send directly via WhatsApp (when configured) or our official Facebook Page.',
      bn: 'আমাদের কালেকশন থেকে পছন্দের রঙ, মাপ ও পরিমাণ বেছে কার্টে যোগ করুন। এরপর চেকআউট পেজে আপনার ডেলিভারি তথ্য দিয়ে অর্ডার সারাংশ তৈরি করুন এবং হোয়াটসঅ্যাপ (কনফিগার করা থাকলে) অথবা আমাদের অফিশিয়াল ফেসবুক পেজের মাধ্যমে পাঠিয়ে অর্ডার নিশ্চিত করুন।',
    },
  },
  {
    id: 'faq-2',
    question: {
      en: 'Do you accept custom orders?',
      bn: 'আপনারা কি কাস্টম অর্ডার নেন?',
    },
    answer: {
      en: 'Yes! Custom Orders are warmly welcomed. Visit our Custom Orders page to share your preferred product type, color palette, size, budget range, quantity, and any inspiration photo so we can discuss crafting something personalized for you.',
      bn: 'হ্যাঁ! আমরা কাস্টম অর্ডার গ্রহণ করি। আমাদের কাস্টম অর্ডার পেজে আপনার পছন্দের পণ্য, রঙ, মাপ, বাজেট এবং রেফারেন্স ছবি শেয়ার করুন।',
    },
  },
  {
    id: 'faq-3',
    question: {
      en: 'Can I choose product colors and sizes?',
      bn: 'আমি কি পণ্যের রঙ ও মাপ নিজের মতো বেছে নিতে পারব?',
    },
    answer: {
      en: 'Because our pieces are handmade, yarn colors, sizes, and small decorative details can usually be customized according to yarn availability. Mention your preference on the product page or in the checkout notes.',
      bn: 'যেহেতু প্রতিটি পণ্য হাতে তৈরি, সুতার প্রাপ্যতা সাপেক্ষে সাধারণত রঙ, মাপ ও ছোটখাটো ডিটেইলস কাস্টমাইজ করা যায়। পণ্যের পেজে বা চেকআউট নোটে আপনার পছন্দ উল্লেখ করুন।',
    },
  },
  {
    id: 'faq-4',
    question: {
      en: 'How can I contact Croch3t Things?',
      bn: 'আমি কীভাবে Croch3t Things-এর সাথে যোগাযোগ করব?',
    },
    answer: {
      en: 'You can reach us anytime through our official Facebook Page (facebook.com/Croch3tThings) or via the Contact Us page. WhatsApp ordering and direct chat will also appear automatically once the store WhatsApp number is configured.',
      bn: 'আপনি আমাদের অফিশিয়াল ফেসবুক পেজ (facebook.com/Croch3tThings) অথবা কন্টাক্ট পেজের মাধ্যমে যোগাযোগ করতে পারেন।',
    },
  },
  {
    id: 'faq-5',
    question: {
      en: 'Do you deliver across Bangladesh?',
      bn: 'আপনারা কি সারা বাংলাদেশে ডেলিভারি দেন?',
    },
    answer: {
      en: 'We are based in Chattogram, Bangladesh and arrange deliveries within Chattogram and across Bangladesh. Exact courier charges and estimated crafting timelines are confirmed with you before finalizing your order.',
      bn: 'আমরা চট্টগ্রাম ভিত্তিক হলেও চট্টগ্রাম ও সারা বাংলাদেশে ডেলিভারি ব্যবস্থা করি। অর্ডার চূড়ান্ত করার আগে ডেলিভারি চার্জ ও তৈরির সময় জানিয়ে দেওয়া হয়।',
    },
  },
  {
    id: 'faq-6',
    question: {
      en: 'How can I track or confirm my order?',
      bn: 'আমি কীভাবে আমার অর্ডার নিশ্চিত বা ট্র্যাক করব?',
    },
    answer: {
      en: 'Because handmade orders are confirmed personally via Facebook or WhatsApp (until an automated backend is connected), our team will confirm your crafting timeline and share courier details directly in your chat thread.',
      bn: 'অর্ডার সারাংশ পাঠানোর পর আমাদের টিম ব্যক্তিগতভাবে মেসেজে অর্ডারটি নিশ্চিত করবে এবং ডেলিভারির সময় কুরিয়ার তথ্য জানিয়ে দেবে।',
    },
  },
  {
    id: 'faq-7',
    question: {
      en: 'What are your payment options?',
      bn: 'পেমেন্ট করার পদ্ধতিগুলো কী কী?',
    },
    answer: {
      en: 'Available payment methods are configurable by the store owner and confirmed directly during order review via Facebook or WhatsApp. We do not process automated online card payments on this storefront.',
      bn: 'পেমেন্ট পদ্ধতি স্টোর মালিক কর্তৃক নির্ধারিত এবং অর্ডার রিভিউয়ের সময় ফেসবুক বা হোয়াটসঅ্যাপে সরাসরি নিশ্চিত করা হয়।',
    },
  },
];
