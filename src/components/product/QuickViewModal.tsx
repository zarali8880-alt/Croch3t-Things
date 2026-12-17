import React, { useState } from 'react';
import { Heart, Minus, Plus, ShoppingCart, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { useWishlist } from '../../context/WishlistContext';
import type { Product } from '../../types';
import { availabilityLabel, formatBDT, pickLang } from '../../utils/formatters';
import { ProductImage } from '../common/ProductImage';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, onClose }) => {
  const { lang, t } = useLanguage();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const activeColor = selectedColor || (product.colors[0] ? pickLang(product.colors[0].name, lang) : '');
  const activeSize = selectedSize || (product.sizes[0] ? pickLang(product.sizes[0], lang) : '');
  const wishlisted = isWishlisted(product.id);
  const price = product.salePrice ?? product.price;

  const handleAdd = () => {
    addItem(product, {
      quantity,
      selectedColor: activeColor,
      selectedSize: activeSize,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={pickLang(product.name, lang)}
    >
      <div className="fixed inset-0 bg-[#342014]/55 backdrop-blur-xs" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-[#FFFCF8]/90 text-[#48270F] hover:bg-[#EAD2BD] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-square bg-[#F3E5D8]">
          <ProductImage
            src={product.images[0]}
            alt={pickLang(product.name, lang)}
            showSampleBadge={product.isDemo && !product.images[0].startsWith('/images/placeholder/')}
          />
        </div>

        <div className="p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#EAD2BD]/70 text-[#713B13]">
                {availabilityLabel(product.availability, lang)}
              </span>
              {product.isDemo && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F8EDE3] text-[#493426]/80 border border-[#E2CBB6]">
                  {t.product.demoTag}
                </span>
              )}
            </div>

            <h3 className="font-display text-2xl font-semibold text-[#48270F]">
              {pickLang(product.name, lang)}
            </h3>

            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-xl font-bold text-[#713B13]">{formatBDT(price)}</span>
              {product.salePrice && (
                <span className="text-sm text-[#493426]/60 line-through">
                  {formatBDT(product.price)}
                </span>
              )}
            </div>

            <p className="mt-2.5 text-sm text-[#493426]/90 leading-relaxed">
              {pickLang(product.shortDescription, lang)}
            </p>

            {/* Color selector */}
            {product.colors.length > 0 && (
              <div className="mt-4">
                <span className="block text-xs font-semibold text-[#48270F] mb-1.5">
                  {t.product.color}: <span className="font-normal">{activeColor}</span>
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
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border cursor-pointer transition-colors ${
                          isActive
                            ? 'border-[#713B13] bg-[#EAD2BD]/50 text-[#48270F] font-medium'
                            : 'border-[#E2CBB6] hover:border-[#713B13]/60'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-[#48270F]/25"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size selector */}
            {product.sizes.length > 0 && (
              <div className="mt-3">
                <span className="block text-xs font-semibold text-[#48270F] mb-1.5">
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
                        className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${
                          isActive
                            ? 'border-[#713B13] bg-[#713B13] text-[#FFFCF8]'
                            : 'border-[#E2CBB6] text-[#493426] hover:border-[#713B13]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#EAD2BD]">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-[#D8BFA8] bg-[#F8EDE3]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-2 text-[#48270F] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-sm font-semibold text-[#48270F]">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="px-3 py-2 text-[#48270F] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] py-2.5 px-4 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{t.product.addToCart}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={wishlisted ? t.product.removeFromWishlist : t.product.addToWishlist}
                className={`p-2.5 rounded-full border cursor-pointer transition-colors ${
                  wishlisted
                    ? 'bg-[#713B13] text-[#FFFCF8] border-[#713B13]'
                    : 'border-[#D8BFA8] text-[#48270F] hover:bg-[#F8EDE3]'
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <Link
              to={`/product/${product.slug}`}
              onClick={onClose}
              className="block text-center text-xs font-medium text-[#713B13] hover:underline"
            >
              {t.product.viewDetails} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
