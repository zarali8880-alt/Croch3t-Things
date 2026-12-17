import React, { useMemo, useState } from 'react';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { ProductCard } from '../components/product/ProductCard';
import { QuickViewModal } from '../components/product/QuickViewModal';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useSEO } from '../hooks/useSEO';
import type { Product, ProductAvailability } from '../types';
import { formatBDT, pickLang } from '../utils/formatters';

type SortOption = 'featured' | 'newest' | 'price-asc' | 'price-desc';

export const ShopPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { products, categories } = useStorefront();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [availability, setAvailability] = useState<'all' | ProductAvailability>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useSEO({
    title: t.shop.title,
    description:
      'Browse handmade crochet key rings, crochet bags, crochet flowers, amigurumi, and gifts from Croch3t Things in Chattogram, Bangladesh.',
    path: '/shop',
  });

  const orderedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const categoryOrderMap = new Map(orderedCategories.map((c) => [c.slug, c.sortOrder]));

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      const effectivePrice = p.salePrice ?? p.price;
      if (effectivePrice > maxPrice) return false;
      if (availability !== 'all' && p.availability !== availability) return false;
      if (q) {
        const hay = `${p.name.en} ${p.name.bn} ${p.shortDescription.en} ${p.shortDescription.bn} ${p.categorySlug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const priceA = a.salePrice ?? a.price;
      const priceB = b.salePrice ?? b.price;
      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);

      const catDiff = (categoryOrderMap.get(a.categorySlug) ?? 99) - (categoryOrderMap.get(b.categorySlug) ?? 99);
      if (catDiff !== 0) return catDiff;
      return Number(b.featured) - Number(a.featured);
    });
  }, [products, query, selectedCategory, maxPrice, availability, sortBy]);

  const resetAll = () => {
    setQuery('');
    setSelectedCategory('all');
    setMaxPrice(5000);
    setAvailability('all');
    setSortBy('featured');
    setSearchParams({});
  };

  const FilterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="font-sans text-xs uppercase tracking-wider font-semibold text-[#713B13] mb-2.5">
          {t.shop.categoryFilter}
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#713B13] text-[#FFFCF8] font-medium'
                : 'hover:bg-[#EAD2BD]/50 text-[#493426]'
            }`}
          >
            {t.shop.allCategoriesOption}
          </button>
          {orderedCategories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between transition-colors cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#713B13] text-[#FFFCF8] font-medium'
                  : 'hover:bg-[#EAD2BD]/50 text-[#493426]'
              }`}
            >
              <span>{pickLang(cat.name, lang)}</span>
              {cat.isPrimary && <span className="text-[11px] opacity-80">★</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-[#E6D3C1] pt-5">
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor="price-range"
            className="font-sans text-xs uppercase tracking-wider font-semibold text-[#713B13]"
          >
            {t.shop.priceRange}
          </label>
          <span className="text-sm font-semibold text-[#48270F]">{formatBDT(maxPrice)}</span>
        </div>
        <input
          id="price-range"
          type="range"
          min={150}
          max={5000}
          step={50}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#713B13] cursor-pointer"
        />
      </div>

      <div className="border-t border-[#E6D3C1] pt-5">
        <label
          htmlFor="availability-select"
          className="block font-sans text-xs uppercase tracking-wider font-semibold text-[#713B13] mb-2"
        >
          {t.shop.availabilityFilter}
        </label>
        <select
          id="availability-select"
          value={availability}
          onChange={(e) => setAvailability(e.target.value as 'all' | ProductAvailability)}
          className="w-full rounded-lg bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-2 text-sm text-[#48270F]"
        >
          <option value="all">{t.shop.allAvailability}</option>
          <option value="ready_stock">{lang === 'bn' ? 'রেডি স্টক' : 'Ready Stock'}</option>
          <option value="made_to_order">{lang === 'bn' ? 'অর্ডার অনুযায়ী তৈরি' : 'Handmade to Order'}</option>
          <option value="preorder">{lang === 'bn' ? 'প্রি-অর্ডার' : 'Preorder'}</option>
          <option value="custom_only">{lang === 'bn' ? 'শুধুমাত্র কাস্টম অর্ডার' : 'Custom Order Only'}</option>
        </select>
      </div>

      <button
        type="button"
        onClick={resetAll}
        className="w-full rounded-full border border-[#713B13] text-[#713B13] hover:bg-[#EAD2BD]/40 py-2 text-xs font-medium cursor-pointer"
      >
        {t.shop.clearFilters}
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: t.nav.shop }]} />

      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
          {t.shop.title}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[#493426]/85 max-w-2xl">
          {t.shop.subtitle}
        </p>
        <div className="mt-4 rounded-xl bg-[#F2E0D0]/80 border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F]">
          {t.shop.demoNotice}
        </div>
      </div>

      {/* Top Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-[#E2CBB6]">
        <div className="flex items-center gap-2.5 flex-1">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-full bg-[#FFFCF8] border border-[#D8BFA8] px-4 py-2 text-xs font-medium text-[#48270F] cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>{t.shop.filters}</span>
          </button>

          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#713B13]/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value.trim()) {
                  setSearchParams({ q: e.target.value.trim() });
                } else {
                  setSearchParams({});
                }
              }}
              placeholder={t.nav.searchPlaceholder}
              aria-label={t.nav.searchPlaceholder}
              className="w-full rounded-full bg-[#FFFCF8] border border-[#DFC2A9] pl-9 pr-4 py-2 text-sm text-[#48270F] focus:outline-none focus:border-[#713B13]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4">
          <span className="text-xs text-[#493426]/80">
            {t.shop.showingCount.replace('{count}', String(filteredProducts.length))}
          </span>

          <div className="inline-flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#713B13]" aria-hidden="true" />
            <select
              aria-label={t.shop.sortLabel}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-full bg-[#FFFCF8] border border-[#DFC2A9] px-3.5 py-1.5 text-xs sm:text-sm text-[#48270F]"
            >
              <option value="featured">{t.shop.sortFeatured}</option>
              <option value="newest">{t.shop.sortNewest}</option>
              <option value="price-asc">{t.shop.sortPriceAsc}</option>
              <option value="price-desc">{t.shop.sortPriceDesc}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-5 sticky top-24 boutique-shadow">
            {FilterPanel}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-10 text-center space-y-3">
              <h2 className="font-display text-2xl font-semibold text-[#48270F]">
                {t.shop.emptyTitle}
              </h2>
              <p className="text-sm text-[#493426]/80">{t.shop.emptyBody}</p>
              <button
                type="button"
                onClick={resetAll}
                className="inline-block mt-2 rounded-full bg-[#713B13] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium hover:bg-[#48270F] cursor-pointer"
              >
                {t.shop.resetFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#342014]/50 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85%] bg-[#FFFCF8] h-full p-5 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#EAD2BD]">
              <h2 className="font-display text-xl font-semibold text-[#48270F]">
                {t.shop.filters}
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-full text-[#48270F] cursor-pointer"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};
