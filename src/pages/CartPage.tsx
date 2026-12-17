import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { ProductImage } from '../components/common/ProductImage';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useSEO } from '../hooks/useSEO';
import { formatBDT, pickLang } from '../utils/formatters';

export const CartPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { items, subtotal, updateQuantity, removeItem } = useCart();

  useSEO({
    title: t.cart.title,
    description: 'Review your handmade crochet shopping cart before preparing your order.',
    path: '/cart',
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: t.cart.title }]} />

      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F] mb-6">
        {t.cart.title}
      </h1>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-12 text-center space-y-3 boutique-shadow">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#F8EDE3] flex items-center justify-center text-[#713B13]">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#48270F]">
            {t.cart.emptyTitle}
          </h2>
          <p className="text-sm text-[#493426]/80 max-w-md mx-auto">{t.cart.emptyBody}</p>
          <Link
            to="/shop"
            className="inline-block mt-2 rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium transition-colors"
          >
            {t.cart.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.cartItemId}
                className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center boutique-shadow"
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="w-24 h-24 rounded-xl overflow-hidden bg-[#F3E5D8] shrink-0"
                >
                  <ProductImage src={item.image} alt={pickLang(item.name, lang)} />
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${item.slug}`}
                    className="font-display text-xl font-semibold text-[#48270F] hover:text-[#713B13]"
                  >
                    {pickLang(item.name, lang)}
                  </Link>
                  <p className="text-xs text-[#493426]/80 mt-0.5">
                    {[item.selectedColor, item.selectedSize].filter(Boolean).join(' • ')}
                  </p>
                  {item.customNote && (
                    <p className="text-xs text-[#713B13] mt-1">{item.customNote}</p>
                  )}
                  <p className="text-sm font-semibold text-[#713B13] mt-1.5">
                    {formatBDT(item.price)}
                  </p>
                </div>

                <div className="flex items-center justify-between w-full sm:w-auto gap-4">
                  <div className="inline-flex items-center rounded-full border border-[#D8BFA8] bg-[#F8EDE3]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                      className="px-3 py-1.5 text-[#48270F] cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-semibold text-[#48270F]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                      className="px-3 py-1.5 text-[#48270F] cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="font-semibold text-[#48270F] min-w-[72px] text-right">
                    {formatBDT(item.price * item.quantity)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeItem(item.cartItemId)}
                    aria-label={t.cart.remove}
                    className="p-2 text-[#493426]/60 hover:text-[#713B13] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 space-y-4 sticky top-24 boutique-shadow">
              <h2 className="font-display text-2xl font-semibold text-[#48270F]">
                {t.cart.orderSummary}
              </h2>
              <div className="flex items-center justify-between text-sm text-[#493426]">
                <span>{t.cart.subtotal}</span>
                <span className="font-semibold text-[#48270F]">{formatBDT(subtotal)}</span>
              </div>
              <p className="text-xs text-[#493426]/75">{t.cart.localStorageNote}</p>
              <div className="pt-2 space-y-2.5">
                <Link
                  to="/checkout"
                  className="block w-full text-center rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] py-3 text-sm font-medium transition-colors"
                >
                  {t.cart.proceedToCheckout}
                </Link>
                <Link
                  to="/shop"
                  className="block w-full text-center rounded-full border border-[#713B13] text-[#713B13] hover:bg-[#F8EDE3] py-2.5 text-sm font-medium transition-colors"
                >
                  {t.cart.continueShopping}
                </Link>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
