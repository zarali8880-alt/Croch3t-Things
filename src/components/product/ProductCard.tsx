import React from 'react';
import { Eye, Heart, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { useWishlist } from '../../context/WishlistContext';
import type { Product } from '../../types';
import { availabilityLabel, formatBDT, pickLang } from '../../utils/formatters';
import { ProductImage } from '../common/ProductImage';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickView }) => {
  const { lang, t } = useLanguage();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const wishlisted = isWishlisted(product.id);
  const displayPrice = product.salePrice ?? product.price;
  const productName = pickLang(product.name, lang);

  return (
    <article className="group rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] hover:border-[#C99A73] p-3 sm:p-3.5 flex flex-col boutique-shadow boutique-shadow-hover">
      {/* Image Container */}
      <div className="relative aspect-square rounded-xl overflow-hidden bg-[#F3E5D8] mb-3">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <ProductImage
            src={product.images[0]}
            alt={productName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            showSampleBadge={product.isDemo && !product.images[0].startsWith('/images/placeholder/')}
          />
        </Link>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={wishlisted ? t.product.removeFromWishlist : t.product.addToWishlist}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center shadow-xs transition-colors cursor-pointer ${
            wishlisted
              ? 'bg-[#713B13] text-[#FFFCF8]'
              : 'bg-[#FFFCF8]/95 text-[#48270F] hover:bg-[#E9BFA9]'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Quick View Trigger */}
        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`${t.product.quickView}: ${productName}`}
            className="absolute bottom-2.5 right-2.5 rounded-full bg-[#FFFCF8]/95 text-[#48270F] hover:bg-[#48270F] hover:text-[#FFFCF8] px-2.5 py-1 text-[11px] font-medium inline-flex items-center gap-1 shadow-xs transition-colors cursor-pointer opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{t.product.quickView}</span>
          </button>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 flex flex-col items-center text-center px-1">
        <Link
          to={`/product/${product.slug}`}
          className="font-display text-lg sm:text-[1.15rem] font-semibold text-[#48270F] hover:text-[#713B13] transition-colors leading-snug line-clamp-1"
        >
          {productName}
        </Link>

        {/* Price */}
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="text-base font-bold text-[#48270F]">{formatBDT(displayPrice)}</span>
          {product.salePrice && (
            <span className="text-xs text-[#493426]/60 line-through">
              {formatBDT(product.price)}
            </span>
          )}
        </div>

        {/* Colors + Availability */}
        <div className="mt-2 flex items-center justify-center gap-2 flex-wrap min-h-[22px]">
          {product.colors.length > 0 && (
            <div className="flex items-center gap-1" title={t.product.color}>
              {product.colors.slice(0, 4).map((color, idx) => (
                <span
                  key={idx}
                  className="w-3 h-3 rounded-full border border-[#48270F]/25"
                  style={{ backgroundColor: color.hex }}
                  title={pickLang(color.name, lang)}
                />
              ))}
            </div>
          )}
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F8EDE3] text-[#713B13] border border-[#E6D3C1]">
            {availabilityLabel(product.availability, lang)}
          </span>
        </div>

        {/* Add to Cart Button */}
        <button
          type="button"
          onClick={() => addItem(product)}
          className="mt-3.5 w-full rounded-lg bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] py-2.5 px-4 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>{t.product.addToCart}</span>
        </button>
      </div>
    </article>
  );
};
