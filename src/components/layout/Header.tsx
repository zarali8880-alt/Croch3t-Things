import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { siteConfig } from '../../config/siteConfig';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { useStorefront } from '../../context/StorefrontContext';
import { useWishlist } from '../../context/WishlistContext';
import { pickLang } from '../../utils/formatters';

export const Header: React.FC = () => {
  const { lang, setLang, t } = useLanguage();
  const { categories } = useStorefront();
  const { itemCount, openDrawer } = useCart();
  const { wishlistIds } = useWishlist();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'shop' | 'categories' | null>(null);
  const dropdownContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownContainerRef.current &&
        !dropdownContainerRef.current.contains(e.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setMobileOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const orderedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <header className="sticky top-0 z-40 bg-[#FFFCF8]/95 backdrop-blur-md border-b border-[#E7D4C3] shadow-[0_2px_14px_rgba(72,39,15,0.05)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="h-[78px] sm:h-[86px] flex items-center justify-between gap-3">
          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-lg text-[#48270F] hover:bg-[#EAD2BD]/40 transition-colors cursor-pointer"
            aria-label={t.nav.menu}
          >
            <Menu className="w-6 h-6" />
          </button>

          {/* Original Brand Logo (enlarged & seamlessly blended) + Styled Brand Name */}
          <Link
            to="/"
            className="flex items-center gap-2.5 sm:gap-3 shrink-0 focus-visible:rounded-lg group"
            aria-label={siteConfig.brand.name}
          >
            <img
              src={siteConfig.brand.logoPath}
              alt={`${siteConfig.brand.name} — ${pickLang(siteConfig.brand.tagline, lang)}`}
              className="h-[74px] sm:h-[82px] w-auto object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.03]"
            />
            <span className="hidden sm:block h-9 w-px bg-[#DFC2A9]" aria-hidden="true" />
            <div className="flex flex-col leading-none">
              <span
                style={{ fontVariantNumeric: 'lining-nums' }}
                className="font-display text-lg sm:text-[1.45rem] font-bold tracking-[-0.015em] text-[#48270F] group-hover:text-[#713B13] transition-colors"
              >
                Croch<span className="text-[#713B13]">3</span>t Things
              </span>
              <span className="mt-1 text-[9px] sm:text-[10px] uppercase tracking-[0.22em] text-[#713B13]/85 font-semibold">
                {pickLang(siteConfig.brand.tagline, lang)}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            ref={dropdownContainerRef}
            aria-label="Main Navigation"
            className="hidden lg:flex items-center gap-4 xl:gap-5 text-[14px] font-medium text-[#493426] whitespace-nowrap"
          >
            <NavLink
              to="/"
              className={({ isActive }) =>
                `hover:text-[#713B13] transition-colors py-1 ${
                  isActive ? 'text-[#713B13] font-semibold' : ''
                }`
              }
            >
              {t.nav.home}
            </NavLink>

            {/* Shop Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('shop')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'shop' ? null : 'shop')}
                aria-expanded={openDropdown === 'shop'}
                className="inline-flex items-center gap-1 hover:text-[#713B13] transition-colors py-2 cursor-pointer"
              >
                <span>{t.nav.shop}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-75" />
              </button>
              {openDropdown === 'shop' && (
                <div className="absolute left-0 top-full pt-1 w-56 z-50">
                  <div className="rounded-xl bg-[#FFFCF8] border border-[#E2CBB6] shadow-lg py-2">
                    <Link
                      to="/shop"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-4 py-2 text-sm text-[#48270F] font-semibold hover:bg-[#F8EDE3] transition-colors"
                    >
                      {t.nav.allProducts}
                    </Link>
                    <Link
                      to="/category/key-rings"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-4 py-2 text-sm text-[#493426] hover:bg-[#F8EDE3] transition-colors"
                    >
                      {pickLang(orderedCategories[0].name, lang)}
                    </Link>
                    <Link
                      to="/category/bags"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-4 py-2 text-sm text-[#493426] hover:bg-[#F8EDE3] transition-colors"
                    >
                      {pickLang(orderedCategories[1].name, lang)}
                    </Link>
                    <Link
                      to="/category/flowers"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-4 py-2 text-sm text-[#493426] hover:bg-[#F8EDE3] transition-colors"
                    >
                      {pickLang(orderedCategories[2].name, lang)}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('categories')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(openDropdown === 'categories' ? null : 'categories')
                }
                aria-expanded={openDropdown === 'categories'}
                className="inline-flex items-center gap-1 hover:text-[#713B13] transition-colors py-2 cursor-pointer"
              >
                <span>{t.nav.categories}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-75" />
              </button>
              {openDropdown === 'categories' && (
                <div className="absolute left-0 top-full pt-1 w-60 z-50">
                  <div className="rounded-xl bg-[#FFFCF8] border border-[#E2CBB6] shadow-lg py-2">
                    {orderedCategories.map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/category/${cat.slug}`}
                        onClick={() => setOpenDropdown(null)}
                        className="flex items-center justify-between px-4 py-2 text-sm text-[#493426] hover:bg-[#F8EDE3] transition-colors"
                      >
                        <span className={cat.isPrimary ? 'font-semibold text-[#48270F]' : ''}>
                          {pickLang(cat.name, lang)}
                        </span>
                        {cat.isPrimary && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#EAD2BD] text-[#713B13]">
                            ★
                          </span>
                        )}
                      </Link>
                    ))}
                    <div className="my-1 border-t border-[#EAD2BD]" />
                    <Link
                      to="/categories"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-4 py-2 text-sm font-medium text-[#713B13] hover:bg-[#F8EDE3]"
                    >
                      {t.nav.allCategories}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                `hover:text-[#713B13] transition-colors py-1 ${
                  isActive ? 'text-[#713B13] font-semibold' : ''
                }`
              }
            >
              {t.nav.about}
            </NavLink>

            <NavLink
              to="/custom-orders"
              className={({ isActive }) =>
                `hover:text-[#713B13] transition-colors py-1 ${
                  isActive ? 'text-[#713B13] font-semibold' : ''
                }`
              }
            >
              {t.nav.customOrders}
            </NavLink>

            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `hover:text-[#713B13] transition-colors py-1 ${
                  isActive ? 'text-[#713B13] font-semibold' : ''
                }`
              }
            >
              {t.nav.contact}
            </NavLink>
          </nav>

          {/* Right Actions: Search + Wishlist + Cart */}
          <div className="flex items-center gap-2 sm:gap-3">
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex items-center bg-[#F3E5D8] border border-[#E2CBB6] rounded-full px-3.5 py-1.5 w-36 lg:w-40 xl:w-52 focus-within:border-[#713B13] transition-colors"
            >
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                aria-label={t.nav.searchPlaceholder}
                className="w-full bg-transparent text-sm text-[#48270F] placeholder:text-[#713B13]/60 focus:outline-none"
              />
              <button
                type="submit"
                aria-label={t.nav.searchPlaceholder}
                className="text-[#713B13] hover:text-[#48270F] cursor-pointer ml-1.5"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            <Link
              to="/wishlist"
              aria-label={t.nav.wishlist}
              className="relative p-2 rounded-full text-[#48270F] hover:bg-[#EAD2BD]/45 transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E9BFA9] text-[#342014] text-[10px] font-bold flex items-center justify-center border border-[#FFFCF8]">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={t.nav.cart}
              className="relative p-2 rounded-full text-[#48270F] hover:bg-[#EAD2BD]/45 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" />
              <span
                data-testid="cart-badge-count"
                className="absolute -top-0.5 -right-0.5 min-w-[19px] h-[19px] px-1 rounded-full bg-[#48270F] text-[#FFFCF8] text-[11px] font-semibold flex items-center justify-center border border-[#FFFCF8]"
              >
                {itemCount}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#342014]/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-[84%] max-w-sm bg-[#FFFCF8] h-full shadow-2xl flex flex-col overflow-y-auto z-10">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAD2BD]">
              <img
                src={siteConfig.brand.logoPath}
                alt={siteConfig.brand.name}
                className="h-12 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={t.nav.closeMenu}
                className="p-2 rounded-lg text-[#48270F] hover:bg-[#EAD2BD]/40 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 flex-1">
              {/* Mobile Search */}
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center bg-[#F8EDE3] border border-[#E2CBB6] rounded-full px-3.5 py-2"
              >
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t.nav.searchPlaceholder}
                  className="w-full bg-transparent text-sm text-[#48270F] placeholder:text-[#713B13]/60 focus:outline-none"
                />
                <button type="submit" aria-label={t.nav.searchPlaceholder} className="text-[#713B13]">
                  <Search className="w-4 h-4" />
                </button>
              </form>

              <nav className="space-y-1">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-[#48270F] font-medium hover:bg-[#F8EDE3]"
                >
                  {t.nav.home}
                </Link>
                <Link
                  to="/shop"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-[#48270F] font-medium hover:bg-[#F8EDE3]"
                >
                  {t.nav.allProducts}
                </Link>

                <div className="pt-2 pb-1 px-3 text-xs uppercase tracking-wider text-[#713B13]/75 font-semibold">
                  {t.nav.categories}
                </div>
                {orderedCategories.map((cat) => (
                  <Link
                    key={cat.slug}
                    to={`/category/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-2 rounded-lg text-sm text-[#493426] hover:bg-[#F8EDE3]"
                  >
                    {pickLang(cat.name, lang)}
                  </Link>
                ))}

                <div className="my-2 border-t border-[#EAD2BD]" />
                <Link
                  to="/about"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-[#48270F] font-medium hover:bg-[#F8EDE3]"
                >
                  {t.nav.about}
                </Link>
                <Link
                  to="/custom-orders"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-[#48270F] font-medium hover:bg-[#F8EDE3]"
                >
                  {t.nav.customOrders}
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-[#48270F] font-medium hover:bg-[#F8EDE3]"
                >
                  {t.nav.contact}
                </Link>
                <Link
                  to="/faq"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-[#48270F] font-medium hover:bg-[#F8EDE3]"
                >
                  {t.nav.faq}
                </Link>
                <Link
                  to="/cart"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-[#48270F] font-medium hover:bg-[#F8EDE3]"
                >
                  {t.nav.cart} ({itemCount})
                </Link>
              </nav>

              {/* Mobile Language Switch */}
              <div className="pt-3 border-t border-[#EAD2BD] flex items-center justify-between px-3">
                <span className="text-xs font-medium text-[#713B13]">Language / ভাষা</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                      lang === 'en'
                        ? 'bg-[#713B13] text-[#FFFCF8]'
                        : 'bg-[#F8EDE3] text-[#48270F]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('bn')}
                    className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                      lang === 'bn'
                        ? 'bg-[#713B13] text-[#FFFCF8]'
                        : 'bg-[#F8EDE3] text-[#48270F]'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
