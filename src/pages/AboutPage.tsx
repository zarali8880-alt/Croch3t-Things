import React from 'react';
import { ArrowRight, Heart, Palette, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { YarnBallSketch } from '../components/common/YarnFlourish';
import { siteConfig } from '../config/siteConfig';
import { useLanguage } from '../context/LanguageContext';
import { useSEO } from '../hooks/useSEO';
import { pickLang } from '../utils/formatters';

export const AboutPage: React.FC = () => {
  const { lang, t } = useLanguage();

  useSEO({
    title: t.nav.about,
    description:
      'Learn about Croch3t Things — our passion for handmade crochet craftsmanship, personalized designs, and quality yarn creations in Chattogram, Bangladesh.',
    path: '/about',
  });

  const pillars = [
    {
      icon: Heart,
      title: lang === 'bn' ? 'হাতে বোনা আন্তরিকতা' : 'Passion for Handmade Crochet',
      body:
        lang === 'bn'
          ? 'প্রতিটি সৃষ্টি তৈরি হয় ধৈর্য, সময় এবং সৃজনশীল যত্নের মাধ্যমে—যাতে তা কেবল একটি পণ্য নয়, বরং প্রিয় স্মারক হয়ে ওঠে।'
          : 'Every piece is shaped stitch by stitch with patience and care so that each creation feels warm, thoughtful, and memorable.',
    },
    {
      icon: Sparkles,
      title: lang === 'bn' ? 'সৃজনশীল প্রক্রিয়া' : 'Handmade Creative Process',
      body:
        lang === 'bn'
          ? 'নরম কটন সুতা বাছাই থেকে শুরু করে নিখুঁত ফিনিশিং—প্রতিটি ধাপে আমরা সৌন্দর্য ও স্থায়িত্বের ওপর গুরুত্ব দিই।'
          : 'From selecting balanced yarn tones to shaping petals, key ring clasps, and bag handles, every detail is thoughtfully finished by hand.',
    },
    {
      icon: ShieldCheck,
      title: lang === 'bn' ? 'মানের প্রতিশ্রুতি' : 'Quality Philosophy',
      body:
        lang === 'bn'
          ? 'দৈনন্দিন ব্যবহার বা বিশেষ উপহারের জন্য টেকসই স্টিচ এবং পরিচ্ছন্ন রূপ নিশ্চিত করা আমাদের মূল লক্ষ্য।'
          : 'We focus on neat, consistent stitch tension and sturdy hardware so your crochet key rings, bags, and blooms hold their charm.',
    },
    {
      icon: Palette,
      title: lang === 'bn' ? 'ব্যক্তিগতকৃত সেবা' : 'Personalized Creation Service',
      body:
        lang === 'bn'
          ? 'আপনার পছন্দের রঙ, ফুলের সংখ্যা বা উপহারের ধরন অনুযায়ী কাস্টম ক্রোশেট তৈরি করার সুযোগ রয়েছে।'
          : 'Whether you want matching couple key rings or a custom-colored bouquet, we gladly collaborate on personalized crochet requests.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      <Breadcrumbs items={[{ label: t.nav.about }]} />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-3xl bg-[#F2E0D0] border border-[#DEC1A7] p-6 sm:p-10 boutique-shadow">
        <div className="lg:col-span-6 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFFCF8] px-3.5 py-1 text-xs font-medium text-[#713B13] border border-[#DFC2A9]">
            <span>{pickLang(siteConfig.brand.location, lang)}</span>
            <span>•</span>
            <span>{pickLang(siteConfig.brand.tagline, lang)}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#48270F] leading-tight">
            {t.home.brandStoryTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#493426]/90 leading-relaxed">
            {t.home.brandStoryBody}
          </p>
          <p className="text-sm text-[#493426]/85 leading-relaxed">
            {lang === 'bn'
              ? 'Croch3t Things থেকে আমরা কী-রিং, হ্যান্ডমেড ক্রোশেট ব্যাগ, চিরসবুজ ক্রোশেট ফুল এবং আন্তরিক উপহার তৈরি করি—যা আপনার দৈনন্দিন মুহূর্তকে একটু বেশি উষ্ণ ও রঙিন করে তোলে।'
              : 'At Croch3t Things, we craft crochet key rings, handmade bags, everlasting crochet flowers, and thoughtful gifts designed to add warmth and personality to everyday life.'}
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-[#48270F] hover:bg-[#713B13] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium transition-colors"
            >
              <span>{t.hero.exploreCta}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/custom-orders"
              className="inline-flex items-center gap-2 rounded-full bg-[#FFFCF8] border border-[#C7A689] text-[#48270F] px-6 py-2.5 text-sm font-medium hover:bg-[#EAD2BD]/40 transition-colors"
            >
              <span>{t.hero.customCta}</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl overflow-hidden border border-[#DFC2A9] shadow-md bg-[#EAD2BD]">
            <img
              src="/images/banners/story-flowers.jpg"
              alt="Croch3t Things handmade crochet flowers and yarn"
              className="w-full aspect-[4/3] object-cover"
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {pillars.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 space-y-2.5 boutique-shadow"
            >
              <div className="w-11 h-11 rounded-full bg-[#F8EDE3] border border-[#DFC2A9] flex items-center justify-center text-[#713B13]">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#48270F]">
                {item.title}
              </h2>
              <p className="text-sm text-[#493426]/90 leading-relaxed">{item.body}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 boutique-shadow">
        <div className="flex items-center gap-4">
          <YarnBallSketch className="w-20 h-16 shrink-0" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#48270F]">
              {t.home.customBannerTitle}
            </h2>
            <p className="text-sm text-[#493426]/85 mt-1">{t.home.customBannerBody}</p>
          </div>
        </div>
        <Link
          to="/custom-orders"
          className="rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium shrink-0 transition-colors"
        >
          {t.home.customBannerCta}
        </Link>
      </section>
    </div>
  );
};
