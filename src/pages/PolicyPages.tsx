import React from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useSEO } from '../hooks/useSEO';

export const ShippingReturnsPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { content } = useStorefront();
  useSEO({
    title: t.footer.shippingReturns,
    description: 'Shipping, handmade crafting timelines, and return guidance for Croch3t Things.',
    path: '/shipping-returns',
  });

  const bodyText =
    lang === 'bn'
      ? content.policies?.shippingReturnsBn ||
        'Croch3t Things-এর প্রতিটি পণ্য ভালোবাসা ও যত্ন নিয়ে হাতে তৈরি করা হয়। চট্টগ্রামসহ সারা বাংলাদেশে ডেলিভারি ব্যবস্থা রয়েছে।'
      : content.policies?.shippingReturnsEn ||
        'Every Croch3t Things piece is handmade with care in Chattogram, Bangladesh. Delivery charges and estimated crafting timelines are confirmed directly with you during order review before dispatch.';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: t.footer.shippingReturns }]} />
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 sm:p-10 space-y-5 boutique-shadow">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
          {t.footer.shippingReturns}
        </h1>
        <p className="text-sm text-[#493426]/90 leading-relaxed whitespace-pre-line">{bodyText}</p>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { content } = useStorefront();
  useSEO({
    title: t.footer.privacyPolicy,
    description: 'Privacy Policy for Croch3t Things storefront visitors and customers.',
    path: '/privacy-policy',
  });

  const bodyText =
    lang === 'bn'
      ? content.policies?.privacyPolicyBn ||
        'আপনার অর্ডার ও অনুসন্ধানের তথ্য শুধুমাত্র আপনার ক্রোশেট অর্ডার সম্পন্ন করার জন্য ব্যবহৃত হয়।'
      : content.policies?.privacyPolicyEn ||
        'Croch3t Things respects your privacy. Customer order and inquiry details are used exclusively to fulfill your crochet requests and orders.';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: t.footer.privacyPolicy }]} />
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 sm:p-10 space-y-5 boutique-shadow">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
          {t.footer.privacyPolicy}
        </h1>
        <p className="text-sm text-[#493426]/90 leading-relaxed whitespace-pre-line">{bodyText}</p>
      </div>
    </div>
  );
};

export const TermsConditionsPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { content } = useStorefront();
  useSEO({
    title: t.footer.termsConditions,
    description: 'Terms and conditions for handmade crochet and custom orders at Croch3t Things.',
    path: '/terms-conditions',
  });

  const bodyText =
    lang === 'bn'
      ? content.policies?.termsConditionsBn ||
        'সব ক্রোশেট পণ্য হাতে তৈরি হওয়ায় আকার ও সুতার শেডে সামান্য স্বাভাবিক বৈচিত্র্য থাকতে পারে।'
      : content.policies?.termsConditionsEn ||
        'Because every creation is handcrafted by hand, slight natural variations in stitch texture, dimensions, and yarn dye lots are hallmarks of authentic handmade crochet.';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: t.footer.termsConditions }]} />
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 sm:p-10 space-y-5 boutique-shadow">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
          {t.footer.termsConditions}
        </h1>
        <p className="text-sm text-[#493426]/90 leading-relaxed whitespace-pre-line">{bodyText}</p>
      </div>
    </div>
  );
};

export const NotFoundPage: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="font-display text-4xl font-semibold text-[#48270F]">404</h1>
      <p className="text-sm text-[#493426]/85">The page you are looking for could not be found.</p>
      <Link
        to="/"
        className="inline-block rounded-full bg-[#713B13] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium"
      >
        {t.common.home}
      </Link>
    </div>
  );
};
