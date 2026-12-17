import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatBDT, pickLang } from '../../utils/formatters';
import { ProductImage } from '../common/ProductImage';

export const CartDrawer: React.FC = () => {
  const { lang, t } = useLanguage();
  const { items, subtotal, isDrawerOpen, closeDrawer, updateQuantity, removeItem } = useCart();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t.cart.title}>
      <div
        className="fixed inset-0 bg-[#342014]/50 backdrop-blur-xs"
        onClick={closeDrawer}
      />

      <div className="relative w-full max-w-md bg-[#FFFCF8] h-full shadow-2xl flex flex-col z-10 border-l border-[#EAD2BD]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAD2BD] bg-[#F8EDE3]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#713B13]" />
            <h2 className="font-display text-xl font-semibold text-[#48270F]">
              {t.cart.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="p-1.5 rounded-full text-[#48270F] hover:bg-[#EAD2BD]/50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#F8EDE3] flex items-center justify-center text-[#713B13]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#48270F]">
                {t.cart.emptyTitle}
              </h3>
              <p className="text-sm text-[#493426]/80 max-w-xs mx-auto">{t.cart.emptyBody}</p>
              <Link
                to="/shop"
                onClick={closeDrawer}
                className="inline-block mt-2 rounded-full bg-[#713B13] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium hover:bg-[#48270F] transition-colors"
              >
                {t.cart.continueShopping}
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.cartItemId}
                className="flex gap-3.5 p-3 rounded-xl bg-[#F8EDE3]/65 border border-[#EAD2BD]"
              >
                <Link
                  to={`/product/${item.slug}`}
                  onClick={closeDrawer}
                  className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[#EAD2BD]/40"
                >
                  <ProductImage src={item.image} alt={pickLang(item.name, lang)} />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={closeDrawer}
                      className="font-display text-base font-semibold text-[#48270F] hover:text-[#713B13] truncate"
                    >
                      {pickLang(item.name, lang)}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.cartItemId)}
                      aria-label={t.cart.remove}
                      className="text-[#493426]/60 hover:text-[#713B13] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-[#493426]/80 mt-0.5 space-x-2">
                    {item.selectedColor && <span>{item.selectedColor}</span>}
                    {item.selectedSize && <span>• {item.selectedSize}</span>}
                  </div>
                  {item.customNote && (
                    <p className="text-xs text-[#713B13] mt-1 truncate">{item.customNote}</p>
                  )}

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-[#D8BFA8] bg-[#FFFCF8]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="px-2 py-1 text-[#48270F] hover:bg-[#F8EDE3] rounded-l-full cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold text-[#48270F]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="px-2 py-1 text-[#48270F] hover:bg-[#F8EDE3] rounded-r-full cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#48270F]">
                      {formatBDT(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-[#EAD2BD] bg-[#F8EDE3] space-y-3">
            <div className="flex items-center justify-between text-base font-semibold text-[#48270F]">
              <span>{t.cart.subtotal}</span>
              <span>{formatBDT(subtotal)}</span>
            </div>
            <p className="text-xs text-[#493426]/75">{t.cart.localStorageNote}</p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                to="/cart"
                onClick={closeDrawer}
                className="text-center rounded-full border border-[#713B13] text-[#713B13] py-2.5 text-sm font-medium hover:bg-[#EAD2BD]/40 transition-colors"
              >
                {t.nav.cart}
              </Link>
              <Link
                to="/checkout"
                onClick={closeDrawer}
                className="text-center rounded-full bg-[#713B13] text-[#FFFCF8] py-2.5 text-sm font-medium hover:bg-[#48270F] transition-colors"
              >
                {t.cart.proceedToCheckout}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
