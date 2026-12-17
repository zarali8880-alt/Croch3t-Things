import { siteConfig } from '../config/siteConfig';
import type { Language, LocalizedText, ProductAvailability } from '../types';

export const pickLang = (text: LocalizedText, lang: Language): string =>
  text[lang] || text.en;

export const formatBDT = (amount: number): string =>
  `${siteConfig.brand.currency.symbol} ${Number(amount || 0).toLocaleString('en-BD')}`;

export const availabilityLabel = (
  status: ProductAvailability,
  lang: Language
): string => {
  const map: Record<string, LocalizedText> = {
    ready_stock: { en: 'Ready Stock', bn: 'রেডি স্টক' },
    available: { en: 'Available', bn: 'উপলব্ধ' },
    made_to_order: { en: 'Handmade to Order', bn: 'অর্ডার অনুযায়ী তৈরি' },
    preorder: { en: 'Preorder', bn: 'প্রি-অর্ডার' },
    custom_only: { en: 'Custom Order Only', bn: 'শুধুমাত্র কাস্টম অর্ডার' },
    inquire: { en: 'Confirm Availability', bn: 'প্রাপ্যতা নিশ্চিত করুন' },
  };
  return pickLang(map[status] ?? map.inquire, lang);
};
