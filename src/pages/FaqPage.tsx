import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useSEO } from '../hooks/useSEO';
import { pickLang } from '../utils/formatters';

export const FaqPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { faqs } = useStorefront();
  const [openId, setOpenId] = useState<string>(faqs[0]?.id || '');

  useSEO({
    title: t.nav.faq,
    description:
      'Frequently asked questions about ordering handmade crochet products, custom colors, and delivery across Bangladesh.',
    path: '/faq',
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: t.nav.faq }]} />

      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
          {lang === 'bn' ? 'সচরাচর জিজ্ঞাসিত প্রশ্ন' : 'Frequently Asked Questions'}
        </h1>
      </div>

      <div className="space-y-3">
        {faqs.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] overflow-hidden boutique-shadow"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? '' : item.id)}
                className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[#F8EDE3]/50 transition-colors"
              >
                <span className="font-display text-lg sm:text-xl font-semibold text-[#48270F]">
                  {pickLang(item.question, lang)}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-[#713B13] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-6 pb-5 pt-1 text-sm text-[#493426]/90 leading-relaxed border-t border-[#EAD2BD]/60">
                  {pickLang(item.answer, lang)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
