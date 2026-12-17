import React, { useState } from 'react';
import {
  ArrowRight,
  Gem,
  Gift,
  Heart,
  MessageSquareHeart,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CategoryCard } from '../components/category/CategoryCard';
import { SectionHeading } from '../components/common/SectionHeading';
import { FacebookIcon } from '../components/common/SocialIcons';
import {
  HeroHeartsFlourish,
  YarnBallSketch,
  YarnHeartDivider,
  YarnLoopHeartSketch,
} from '../components/common/YarnFlourish';
import { ProductCard } from '../components/product/ProductCard';
import { QuickViewModal } from '../components/product/QuickViewModal';
import { siteConfig } from '../config/siteConfig';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useSEO } from '../hooks/useSEO';
import { inquiryService } from '../services/inquiryService';
import type { Product } from '../types';
import { pickLang } from '../utils/formatters';
import { isValidEmail, sanitizeText } from '../utils/sanitize';

export const HomePage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { categories, products, content, banners, gallery, testimonials, settings } = useStorefront();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'info' | 'error' | 'success';
    text: string;
  } | null>(null);
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);

  const orderedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);

  const hero = content.hero;
  const brandStory = content.brand_story;
  const customBanner = content.custom_banner;

  useSEO({
    title: `${settings.general.businessName} — ${
      lang === 'bn' ? settings.general.taglineBn : settings.general.taglineEn
    }`,
    description: settings.seo.defaultDescription,
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: settings.general.businessName,
      url: settings.seo.siteUrl || siteConfig.seo.siteUrl,
      sameAs: [settings.contact.facebookUrl].filter(Boolean),
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Chattogram',
        addressCountry: 'BD',
      },
    },
  });

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(newsletterEmail, 160);
    if (!cleaned || !isValidEmail(cleaned)) {
      setNewsletterStatus({ type: 'error', text: t.home.newsletterInvalidEmail });
      return;
    }

    setSubmittingNewsletter(true);
    try {
      const result = await inquiryService.subscribeNewsletter(cleaned);
      if (result.sentToServer) {
        setNewsletterStatus({ type: 'success', text: result.message });
        setNewsletterEmail('');
      } else {
        setNewsletterStatus({ type: 'info', text: t.home.newsletterNotConnected });
      }
    } catch {
      setNewsletterStatus({ type: 'info', text: t.home.newsletterNotConnected });
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  const benefitIcons = [Heart, Gem, Gift, Star];
  const heroSubheading =
    hero ? (lang === 'bn' ? hero.subheadingBn || hero.subheadingEn : hero.subheadingEn) : t.hero.subheading;
  const heroImage = hero?.imageUrl || '/images/banners/hero-showcase.jpg';
  const activeBanner = banners[0];

  return (
    <div>
      {/* SECTION 3: HERO BANNER */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#F8EDE3] via-[#F2E2D2] to-[#EAD2BD] border-b border-[#E4CEBA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            <div className="lg:col-span-6 relative z-10 text-center lg:text-left">
              <HeroHeartsFlourish className="hidden sm:block w-14 h-20 -ml-3 -mb-4 opacity-70 mx-auto lg:mx-0" />
              <h1 className="font-display text-[2.35rem] sm:text-5xl xl:text-[3.4rem] font-bold text-[#48270F] leading-[1.15] tracking-[-0.015em]">
                {hero ? (
                  lang === 'bn' ? (
                    hero.headingBn || hero.headingEn
                  ) : hero.headingEn === 'Handmade with Love, Crafted Just for You.' ? (
                    <>
                      Handmade with <em className="italic font-semibold text-[#713B13]">Love,</em>
                      <br className="hidden sm:inline" /> Crafted Just for You.
                    </>
                  ) : (
                    hero.headingEn
                  )
                ) : lang === 'en' ? (
                  <>
                    Handmade with <em className="italic font-semibold text-[#713B13]">Love,</em>
                    <br className="hidden sm:inline" /> Crafted Just for You.
                  </>
                ) : (
                  t.hero.heading
                )}
              </h1>

              <div className="my-4 flex justify-center lg:justify-start">
                <YarnHeartDivider className="w-56 sm:w-64 h-8" />
              </div>

              <p className="text-[15px] sm:text-[17px] text-[#493426]/90 leading-[1.7] max-w-lg mx-auto lg:mx-0 font-normal">
                {heroSubheading}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <Link
                  to={hero?.primaryCtaUrl || '/shop'}
                  className="inline-flex items-center gap-2 rounded-full bg-[#48270F] hover:bg-[#713B13] text-[#FFFCF8] px-6 py-3 text-sm font-medium shadow-sm transition-colors"
                >
                  <span>
                    {hero
                      ? lang === 'bn'
                        ? hero.primaryCtaBn || hero.primaryCtaEn
                        : hero.primaryCtaEn
                      : t.hero.exploreCta}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={hero?.secondaryCtaUrl || '/custom-orders'}
                  className="inline-flex items-center gap-2 rounded-full bg-[#FFFCF8]/90 hover:bg-[#FFFCF8] text-[#48270F] border border-[#C7A689] px-6 py-3 text-sm font-medium transition-colors"
                >
                  <span>
                    {hero
                      ? lang === 'bn'
                        ? hero.secondaryCtaBn || hero.secondaryCtaEn
                        : hero.secondaryCtaEn
                      : t.hero.customCta}
                  </span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative rounded-3xl overflow-hidden border border-[#DFC4AC] shadow-[0_18px_44px_-16px_rgba(72,39,15,0.22)] bg-[#EAD2BD]">
                <img
                  src={heroImage}
                  alt={t.hero.imageAlt}
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Optional Scheduled Promotional Banner from CMS */}
      {activeBanner && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
          <div className="rounded-2xl bg-[#48270F] text-[#FFFCF8] px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#FFFCF8]">
                {lang === 'bn' ? activeBanner.title_bn || activeBanner.title_en : activeBanner.title_en}
              </h2>
              <p className="text-xs sm:text-sm text-[#EAD2BD]">
                {lang === 'bn'
                  ? activeBanner.description_bn || activeBanner.description_en
                  : activeBanner.description_en}
              </p>
            </div>
            {activeBanner.cta_label_en && (
              <Link
                to={activeBanner.cta_url || '/shop'}
                className="rounded-full bg-[#E9BFA9] text-[#342014] px-5 py-2 text-xs font-semibold hover:bg-[#EAD2BD] shrink-0"
              >
                {lang === 'bn'
                  ? activeBanner.cta_label_bn || activeBanner.cta_label_en
                  : activeBanner.cta_label_en}
              </Link>
            )}
          </div>
        </section>
      )}

      {/* SECTION 4: SHOP BY CATEGORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-6">
        <SectionHeading
          eyebrow={t.home.shopByCategoryEyebrow}
          title={t.home.shopByCategory}
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
          {orderedCategories.map((cat, idx) => (
            <CategoryCard
              key={cat.slug}
              category={cat}
              emphasized={cat.isPrimary}
              className={
                idx === orderedCategories.length - 1
                  ? 'col-span-2 sm:col-span-1 max-w-[220px] sm:max-w-none w-full mx-auto'
                  : ''
              }
            />
          ))}
        </div>
      </section>

      {/* SECTION 5: FEATURED PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <SectionHeading
          title={t.home.featuredTitle}
          rightSlot={
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#48270F] hover:bg-[#713B13] text-[#FFFCF8] px-4 py-2 text-xs font-medium transition-colors"
            >
              <span>{t.home.viewAllProducts}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={setQuickViewProduct}
            />
          ))}
        </div>
      </section>

      {/* SECTION 6 & 7: BRAND STORY + WHY CHOOSE CROCH3T THINGS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 rounded-2xl bg-[#EED8C5] border border-[#DEC1A7] p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5 boutique-shadow">
            <div className="w-full sm:w-48 md:w-52 shrink-0 aspect-[4/3] sm:aspect-square rounded-xl overflow-hidden bg-[#EAD2BD]">
              <img
                src={brandStory?.imageUrl || '/images/banners/story-flowers.jpg'}
                alt="Handmade crochet flowers, cotton yarn, and wooden crochet hooks"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-center sm:text-left">
              <h2 className="font-display text-2xl sm:text-[1.75rem] font-semibold text-[#48270F] leading-tight">
                {brandStory
                  ? lang === 'bn'
                    ? brandStory.titleBn || brandStory.titleEn
                    : brandStory.titleEn
                  : t.home.brandStoryTitle}
              </h2>
              <p className="mt-2.5 text-sm text-[#493426]/90 leading-relaxed">
                {brandStory
                  ? lang === 'bn'
                    ? brandStory.bodyBn || brandStory.bodyEn
                    : brandStory.bodyEn
                  : t.home.brandStoryBody}
              </p>
              <Link
                to="/about"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#48270F] hover:bg-[#713B13] text-[#FFFCF8] px-5 py-2 text-xs sm:text-sm font-medium transition-colors"
              >
                <span>
                  {brandStory
                    ? lang === 'bn'
                      ? brandStory.ctaBn || brandStory.ctaEn
                      : brandStory.ctaEn
                    : t.home.learnMore}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-[#F4E4D5] border border-[#DEC1A7] p-5 sm:p-6 flex flex-col justify-center boutique-shadow">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-px flex-1 bg-[#D6B69A]" />
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#48270F] text-center">
                {t.home.whyChooseTitle}
              </h2>
              <div className="h-px flex-1 bg-[#D6B69A]" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {t.home.benefits.map((benefit, idx) => {
                const Icon = benefitIcons[idx % benefitIcons.length];
                return (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#FFFCF8]/75 border border-[#E6D1BE] p-3 flex flex-col items-center"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#F8EDE3] border border-[#DFC2A9] flex items-center justify-center text-[#713B13] mb-2">
                      <Icon className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                    <h3 className="font-sans text-xs font-semibold text-[#48270F] leading-snug">
                      {benefit.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-[#493426]/80 leading-snug">
                      {benefit.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: CUSTOM ORDER BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#EED7C3] via-[#EAD2BD] to-[#EED7C3] border border-[#DEC1A7] px-6 py-6 sm:px-8 sm:py-7 flex flex-col md:flex-row items-center justify-between gap-6 boutique-shadow">
          <div className="flex items-center gap-5 text-center md:text-left">
            <YarnBallSketch className="hidden sm:block w-24 h-18 shrink-0" />
            <div>
              <h2 className="font-display text-2xl sm:text-[1.85rem] font-semibold text-[#48270F]">
                {customBanner
                  ? lang === 'bn'
                    ? customBanner.titleBn || customBanner.titleEn
                    : customBanner.titleEn
                  : t.home.customBannerTitle}
              </h2>
              <p className="mt-1 text-sm text-[#493426]/90 max-w-xl">
                {customBanner
                  ? lang === 'bn'
                    ? customBanner.bodyBn || customBanner.bodyEn
                    : customBanner.bodyEn
                  : t.home.customBannerBody}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <Link
              to="/custom-orders"
              className="inline-flex items-center gap-2 rounded-full bg-[#48270F] hover:bg-[#713B13] text-[#FFFCF8] px-6 py-3 text-sm font-medium shadow-xs transition-colors"
            >
              <span>
                {customBanner
                  ? lang === 'bn'
                    ? customBanner.ctaBn || customBanner.ctaEn
                    : customBanner.ctaEn
                  : t.home.customBannerCta}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <YarnLoopHeartSketch className="hidden xl:block w-32 h-11 opacity-75" />
          </div>
        </div>
      </section>

      {/* SECTION 9: CUSTOMER REVIEWS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <SectionHeading title={t.home.reviewsTitle} />
        {testimonials.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 sm:p-8 text-center max-w-3xl mx-auto boutique-shadow">
            <div className="w-11 h-11 mx-auto rounded-full bg-[#F8EDE3] border border-[#E2CBB6] flex items-center justify-center text-[#713B13] mb-3">
              <MessageSquareHeart className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-semibold text-[#48270F]">
              {t.home.reviewsEmptyTitle}
            </h3>
            <p className="mt-2 text-sm text-[#493426]/85 max-w-lg mx-auto leading-relaxed">
              {t.home.reviewsEmptyBody}
            </p>
            <a
              href={settings.contact.facebookUrl || siteConfig.contact.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#713B13] text-[#713B13] hover:bg-[#F8EDE3] px-5 py-2 text-xs sm:text-sm font-medium transition-colors"
            >
              <FacebookIcon className="w-4 h-4" />
              <span>{t.home.reviewsShareCta}</span>
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {testimonials.map((rev) => (
              <blockquote
                key={rev.id}
                className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 boutique-shadow"
              >
                <p className="text-sm text-[#493426] leading-relaxed italic">
                  “{pickLang(rev.quote, lang)}”
                </p>
                <footer className="mt-3 text-xs font-semibold text-[#48270F]">
                  — {rev.customerName}
                  {rev.location ? `, ${rev.location}` : ''}
                </footer>
              </blockquote>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 10 & 11: GALLERY + NEWSLETTER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl sm:text-[1.75rem] font-semibold text-[#48270F]">
                {t.home.galleryTitle}
              </h2>
              <a
                href={settings.contact.facebookUrl || siteConfig.contact.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFCF8] border border-[#DFC2A9] hover:border-[#713B13] px-3.5 py-1.5 text-xs font-medium text-[#48270F] transition-colors"
              >
                <FacebookIcon className="w-3.5 h-3.5 text-[#713B13]" />
                <span>{t.home.followUs}</span>
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {gallery.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  to={item.linkUrl || `/category/${item.categorySlug}`}
                  className="group relative aspect-square rounded-xl overflow-hidden border border-[#E2CBB6] bg-[#EAD2BD]/40"
                >
                  <img
                    src={item.image}
                    alt={item.altText || pickLang(item.caption, lang)}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#F2E0D0] border border-[#DEC1A7] p-6 flex flex-col justify-between boutique-shadow">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#48270F]">
                {t.home.newsletterTitle}
              </h2>
              <p className="mt-1 text-sm text-[#493426]/85">{t.home.newsletterBody}</p>

              <form onSubmit={handleNewsletterSubmit} className="mt-4 flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder={t.home.newsletterPlaceholder}
                  aria-label={t.home.newsletterPlaceholder}
                  className="flex-1 rounded-lg bg-[#FFFCF8] border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F] placeholder:text-[#713B13]/55 focus:outline-none focus:border-[#713B13]"
                />
                <button
                  type="submit"
                  disabled={submittingNewsletter}
                  className="rounded-lg bg-[#713B13] hover:bg-[#48270F] disabled:opacity-60 text-[#FFFCF8] px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer shrink-0"
                >
                  {t.home.newsletterButton}
                </button>
              </form>

              {newsletterStatus && (
                <p
                  role="status"
                  className={`mt-2.5 text-xs leading-relaxed ${
                    newsletterStatus.type === 'error'
                      ? 'text-red-800'
                      : newsletterStatus.type === 'success'
                      ? 'text-emerald-800'
                      : 'text-[#48270F]'
                  }`}
                >
                  {newsletterStatus.text}
                </p>
              )}
            </div>

            <div className="mt-3 flex justify-end opacity-75">
              <YarnLoopHeartSketch className="w-36 h-10" />
            </div>
          </div>
        </div>
      </section>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};
