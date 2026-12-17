import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CategoryCard } from '../components/category/CategoryCard';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { ProductCard } from '../components/product/ProductCard';
import { QuickViewModal } from '../components/product/QuickViewModal';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useSEO } from '../hooks/useSEO';
import type { Product } from '../types';
import { pickLang } from '../utils/formatters';

export const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { lang, t } = useLanguage();
  const { categories, products } = useStorefront();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const orderedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const currentCategory = slug ? categories.find((c) => c.slug === slug) : undefined;
  const categoryProducts = currentCategory
    ? products.filter((p) => p.categorySlug === currentCategory.slug)
    : [];

  useSEO({
    title: currentCategory ? pickLang(currentCategory.name, lang) : t.nav.categories,
    description: currentCategory
      ? pickLang(currentCategory.description, lang)
      : 'Explore Crochet Key Rings, Crochet Bags, Crochet Flowers, Amigurumi, Accessories, Home Decor, and Handmade Gifts.',
    path: currentCategory ? `/category/${currentCategory.slug}` : '/categories',
  });

  if (!slug) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <Breadcrumbs items={[{ label: t.nav.categories }]} />
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F] mb-2">
          {t.home.shopByCategory}
        </h1>
        <p className="text-sm sm:text-base text-[#493426]/85 mb-8 max-w-2xl">
          {t.shop.subtitle}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {orderedCategories.map((cat) => (
            <CategoryCard key={cat.slug} category={cat} emphasized={cat.isPrimary} />
          ))}
        </div>
      </div>
    );
  }

  if (!currentCategory) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#48270F]">
          Category Not Found
        </h1>
        <Link
          to="/shop"
          className="inline-block rounded-full bg-[#713B13] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium"
        >
          {t.common.backToShop}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs
        items={[
          { label: t.nav.categories, to: '/categories' },
          { label: pickLang(currentCategory.name, lang) },
        ]}
      />

      <div className="rounded-2xl bg-[#F2E0D0] border border-[#DEC1A7] p-6 sm:p-8 mb-8 flex flex-col sm:flex-row items-center gap-6 boutique-shadow">
        <img
          src={currentCategory.image}
          alt={pickLang(currentCategory.name, lang)}
          className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl object-cover border border-[#DFC2A9] shrink-0"
        />
        <div className="text-center sm:text-left">
          {currentCategory.isPrimary && (
            <span className="inline-block mb-2 rounded-full bg-[#48270F] text-[#FFFCF8] px-3 py-0.5 text-[11px] font-medium">
              {t.home.primaryBadge}
            </span>
          )}
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
            {pickLang(currentCategory.name, lang)}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#493426]/90 max-w-2xl">
            {pickLang(currentCategory.description, lang)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categoryProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onQuickView={setQuickViewProduct}
          />
        ))}
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};
