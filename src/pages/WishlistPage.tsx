import React from 'react';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { ProductImage } from '../components/common/ProductImage';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useWishlist } from '../context/WishlistContext';
import { useSEO } from '../hooks/useSEO';
import { formatBDT, pickLang } from '../utils/formatters';

export const WishlistPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { products } = useStorefront();
  const { wishlistIds, removeFromWishlist } = useWishlist();
  const { addItem } = useCart();

  useSEO({
    title: t.wishlist.title,
    description: 'View your saved handmade crochet items from Croch3t Things.',
    path: '/wishlist',
  });

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: t.wishlist.title }]} />

      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F] mb-6">
        {t.wishlist.title}
      </h1>

      {savedProducts.length === 0 ? (
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-12 text-center space-y-3 boutique-shadow">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#F8EDE3] flex items-center justify-center text-[#713B13]">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#48270F]">
            {t.wishlist.emptyTitle}
          </h2>
          <p className="text-sm text-[#493426]/80 max-w-md mx-auto">{t.wishlist.emptyBody}</p>
          <Link
            to="/shop"
            className="inline-block mt-2 rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium transition-colors"
          >
            {t.cart.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedProducts.map((product) => {
            const name = pickLang(product.name, lang);
            const price = product.salePrice ?? product.price;
            return (
              <div
                key={product.id}
                className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-4 flex flex-col boutique-shadow"
              >
                <Link
                  to={`/product/${product.slug}`}
                  className="aspect-square rounded-xl overflow-hidden bg-[#F3E5D8] mb-3"
                >
                  <ProductImage src={product.images[0]} alt={name} />
                </Link>
                <Link
                  to={`/product/${product.slug}`}
                  className="font-display text-lg font-semibold text-[#48270F] hover:text-[#713B13]"
                >
                  {name}
                </Link>
                <p className="text-base font-bold text-[#713B13] mt-1">{formatBDT(price)}</p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      addItem(product);
                      removeFromWishlist(product.id);
                    }}
                    className="flex-1 rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] py-2 px-4 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>{t.wishlist.moveToCart}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product.id)}
                    aria-label={t.wishlist.remove}
                    className="p-2.5 rounded-full border border-[#DFC2A9] text-[#48270F] hover:bg-[#F8EDE3] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
