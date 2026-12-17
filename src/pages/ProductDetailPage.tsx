import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  ZoomIn,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { ProductImage } from '../components/common/ProductImage';
import { ProductCard } from '../components/product/ProductCard';
import { siteConfig } from '../config/siteConfig';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useWishlist } from '../context/WishlistContext';
import { useSEO } from '../hooks/useSEO';
import { availabilityLabel, formatBDT, pickLang } from '../utils/formatters';
import { sanitizeMultilineText, sanitizeText } from '../utils/sanitize';

interface ApprovedReview {
  id: number;
  customer_name: string;
  rating: number;
  review_text: string;
  created_at: string;
}

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const { products, categories } = useStorefront();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const navigate = useNavigate();

  const product = slug ? products.find((p) => p.slug === slug) : undefined;
  const category = product ? categories.find((c) => c.slug === product.categorySlug) : undefined;

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customNote, setCustomNote] = useState('');

  const [reviews, setReviews] = useState<ApprovedReview[]>([]);
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revText, setRevText] = useState('');
  const [revFeedback, setRevFeedback] = useState('');

  useEffect(() => {
    if (!slug) return;
    fetch(`/api/storefront/products/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.reviews) setReviews(data.reviews);
      })
      .catch(() => {});
  }, [slug]);

  const productJsonLd = useMemo(() => {
    if (!product) return null;
    const price = product.salePrice ?? product.price;
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: pickLang(product.name, lang),
      description: pickLang(product.description, lang),
      category: category ? pickLang(category.name, lang) : undefined,
      brand: {
        '@type': 'Brand',
        name: siteConfig.brand.name,
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: siteConfig.brand.currency.code,
        price,
      },
    };
  }, [product, category, lang]);

  useSEO({
    title: product ? product.seoTitle || pickLang(product.name, lang) : 'Product Details',
    description: product
      ? product.seoDescription || pickLang(product.shortDescription, lang)
      : 'Handmade crochet creation.',
    path: product ? `/product/${product.slug}` : '/shop',
    image:
      product && !product.images[0]?.startsWith('/images/placeholder/')
        ? product.images[0]
        : undefined,
    jsonLd: productJsonLd,
  });

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#48270F]">Product Not Found</h1>
        <Link
          to="/shop"
          className="inline-block rounded-full bg-[#713B13] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium"
        >
          {t.common.backToShop}
        </Link>
      </div>
    );
  }

  const productName = pickLang(product.name, lang);
  const activeColor =
    selectedColor || (product.colors[0] ? pickLang(product.colors[0].name, lang) : '');
  const activeSize =
    selectedSize || (product.sizes[0] ? pickLang(product.sizes[0], lang) : '');
  const wishlisted = isWishlisted(product.id);
  const unitPrice = product.salePrice ?? product.price;

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
    .slice(0, 3);

  const handleAddToCart = (goToCheckout = false) => {
    addItem(product, {
      quantity,
      selectedColor: activeColor,
      selectedSize: activeSize,
      customNote: sanitizeText(customNote, 200),
      openDrawer: !goToCheckout,
    });
    if (goToCheckout) {
      navigate('/checkout');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevFeedback('');
    const res = await fetch('/api/storefront/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.numericId ?? Number(product.id),
        customerName: sanitizeText(revName, 100),
        rating: revRating,
        reviewText: sanitizeMultilineText(revText, 800),
      }),
    });
    const body = await res.json();
    if (res.ok) {
      setRevName('');
      setRevText('');
      setRevFeedback(body.message || 'Submitted for moderation.');
    } else {
      setRevFeedback(body.error || 'Could not submit review.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs
        items={[
          { label: t.nav.shop, to: '/shop' },
          ...(category
            ? [{ label: pickLang(category.name, lang), to: `/category/${category.slug}` }]
            : []),
          { label: productName },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#F3E5D8] border border-[#E2CBB6] boutique-shadow">
            <div
              onClick={() => setZoomed((z) => !z)}
              className={`w-full h-full cursor-zoom-in transition-transform duration-300 ${
                zoomed ? 'scale-125 cursor-zoom-out' : 'scale-100'
              }`}
            >
              <ProductImage
                src={product.images[activeImageIdx] || product.images[0]}
                alt={productName}
                priority
                showSampleBadge={
                  product.isDemo &&
                  !(product.images[activeImageIdx] || product.images[0])?.startsWith(
                    '/images/placeholder/'
                  )
                }
              />
            </div>
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label="Toggle image zoom"
              className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-[#FFFCF8]/90 text-[#48270F] border border-[#DFC2A9] flex items-center justify-center cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2.5 flex-wrap">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 cursor-pointer ${
                    idx === activeImageIdx ? 'border-[#713B13]' : 'border-transparent opacity-75'
                  }`}
                >
                  <ProductImage src={img} alt={`${productName} ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {category && (
              <Link
                to={`/category/${category.slug}`}
                className="text-xs font-medium text-[#713B13] bg-[#EAD2BD]/60 px-3 py-1 rounded-full hover:bg-[#EAD2BD]"
              >
                {pickLang(category.name, lang)}
              </Link>
            )}
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-[#FFFCF8] border border-[#DFC2A9] text-[#48270F] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#713B13]" />
              {availabilityLabel(product.availability, lang)}
            </span>
            {product.sku && (
              <span className="text-xs text-[#493426]/70">SKU: {product.sku}</span>
            )}
          </div>

          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
              {productName}
            </h1>
            <div className="mt-2.5 flex items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-bold text-[#713B13]">
                {formatBDT(unitPrice)}
              </span>
              {product.salePrice && (
                <span className="text-base text-[#493426]/60 line-through">
                  {formatBDT(product.price)}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#493426] leading-relaxed">
            {pickLang(product.description, lang)}
          </p>

          {(product.materials || product.productionTime) && (
            <div className="text-xs text-[#493426]/85 space-y-1 bg-[#FFFCF8] border border-[#E6D3C1] rounded-xl p-3">
              {product.materials && <p><strong>Materials:</strong> {product.materials}</p>}
              {product.productionTime && <p><strong>Crafting Time:</strong> {product.productionTime}</p>}
            </div>
          )}

          {product.colors.length > 0 && (
            <div>
              <span className="block text-xs uppercase tracking-wider font-semibold text-[#48270F] mb-2">
                {t.product.color}: <span className="normal-case font-normal">{activeColor}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c, idx) => {
                  const label = pickLang(c.name, lang);
                  const isActive = label === activeColor;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedColor(label)}
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm border cursor-pointer transition-colors ${
                        isActive
                          ? 'border-[#713B13] bg-[#EAD2BD]/55 text-[#48270F] font-medium'
                          : 'border-[#DFC2A9] bg-[#FFFCF8] hover:border-[#713B13]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#48270F]/30"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {product.sizes.length > 0 && (
            <div>
              <span className="block text-xs uppercase tracking-wider font-semibold text-[#48270F] mb-2">
                {t.product.size}
              </span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s, idx) => {
                  const label = pickLang(s, lang);
                  const isActive = label === activeSize;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedSize(label)}
                      className={`px-4 py-1.5 rounded-full text-xs sm:text-sm border cursor-pointer transition-colors ${
                        isActive
                          ? 'border-[#713B13] bg-[#713B13] text-[#FFFCF8]'
                          : 'border-[#DFC2A9] bg-[#FFFCF8] text-[#493426] hover:border-[#713B13]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {product.customizable && (
            <div className="rounded-xl bg-[#F2E0D0]/70 border border-[#DEC1A7] p-4 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-[#48270F]">
                <Sparkles className="w-4 h-4 text-[#713B13] shrink-0 mt-0.5" />
                <span>
                  {product.customizationHint
                    ? pickLang(product.customizationHint, lang)
                    : t.product.customizableNote}
                </span>
              </div>
              <div>
                <label
                  htmlFor="custom-note"
                  className="block text-xs font-semibold text-[#48270F] mb-1"
                >
                  {t.product.customNoteLabel}
                </label>
                <input
                  id="custom-note"
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder={t.product.customNotePlaceholder}
                  maxLength={180}
                  className="w-full rounded-lg bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-2 text-sm text-[#48270F] focus:outline-none focus:border-[#713B13]"
                />
              </div>
            </div>
          )}

          <div className="pt-2 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-[#D8BFA8] bg-[#FFFCF8]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-2.5 text-[#48270F] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-semibold text-[#48270F]">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="px-3.5 py-2.5 text-[#48270F] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleAddToCart(false)}
                className="flex-1 min-w-[160px] rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] py-3 px-6 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{t.product.addToCart}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={wishlisted ? t.product.removeFromWishlist : t.product.addToWishlist}
                className={`p-3 rounded-full border cursor-pointer transition-colors ${
                  wishlisted
                    ? 'bg-[#713B13] text-[#FFFCF8] border-[#713B13]'
                    : 'border-[#D8BFA8] bg-[#FFFCF8] text-[#48270F] hover:bg-[#EAD2BD]/40'
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleAddToCart(true)}
              className="w-full rounded-full border border-[#48270F] text-[#48270F] hover:bg-[#48270F] hover:text-[#FFFCF8] py-3 px-6 text-sm font-medium transition-colors cursor-pointer"
            >
              {t.product.buyNow}
            </button>
          </div>
        </div>
      </div>

      {/* Approved Customer Reviews & Review Submission */}
      <section className="mt-14 pt-10 border-t border-[#E2CBB6] grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#48270F]">
            {lang === 'bn' ? 'গ্রাহকদের রিভিউ' : 'Customer Reviews'}
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#493426]/80">
              {lang === 'bn'
                ? 'এই পণ্যের জন্য এখনো কোনো অনুমোদিত রিভিউ নেই।'
                : 'No approved reviews yet for this creation.'}
            </p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="rounded-xl bg-[#FFFCF8] border border-[#E6D3C1] p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#48270F]">{r.customer_name}</span>
                  <div className="flex items-center gap-0.5 text-amber-600">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#493426]">{r.review_text}</p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmitReview}
          className="lg:col-span-5 rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-5 space-y-3"
        >
          <h3 className="font-display text-xl font-semibold text-[#48270F]">
            {lang === 'bn' ? 'আপনার মতামত লিখুন' : 'Leave a Review'}
          </h3>
          <input
            type="text"
            required
            placeholder={lang === 'bn' ? 'আপনার নাম' : 'Your Name'}
            value={revName}
            onChange={(e) => setRevName(e.target.value)}
            className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
          />
          <select
            value={revRating}
            onChange={(e) => setRevRating(Number(e.target.value))}
            aria-label="Rating"
            className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} Star{n > 1 ? 's' : ''}
              </option>
            ))}
          </select>
          <textarea
            required
            rows={3}
            placeholder={lang === 'bn' ? 'আপনার অভিজ্ঞতা লিখুন...' : 'Share your experience...'}
            value={revText}
            onChange={(e) => setRevText(e.target.value)}
            className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] px-5 py-2 text-xs font-medium cursor-pointer"
          >
            {lang === 'bn' ? 'রিভিউ জমা দিন' : 'Submit Review'}
          </button>
          {revFeedback && <p className="text-xs text-[#713B13]">{revFeedback}</p>}
        </form>
      </section>

      {relatedProducts.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#E2CBB6]">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#48270F] mb-6">
            {t.product.relatedProducts}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
