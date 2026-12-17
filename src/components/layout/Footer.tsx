import React from 'react';
import { Mail, MapPin, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../../config/siteConfig';
import { useLanguage } from '../../context/LanguageContext';
import { useStorefront } from '../../context/StorefrontContext';
import { pickLang } from '../../utils/formatters';
import { FacebookIcon, InstagramIcon } from '../common/SocialIcons';
import { YarnBallSketch } from '../common/YarnFlourish';

export const Footer: React.FC = () => {
  const { lang, t } = useLanguage();
  const { categories, settings } = useStorefront();
  const primaryAndTopCategories = [...categories]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, 4);

  const digits = (settings.contact.whatsappNumber || '').replace(/\D/g, '');
  const whatsappLink =
    digits.length >= 8
      ? `https://wa.me/${digits}?text=${encodeURIComponent(`Hello ${settings.general.businessName}!`)}`
      : null;

  const shortIntro =
    lang === 'bn' ? settings.general.shortIntroBn : settings.general.shortIntroEn;
  const locationText =
    lang === 'bn' ? settings.general.locationBn : settings.general.locationEn;

  return (
    <footer className="bg-[#48270F] text-[#EAD2BD] border-t border-[#342014] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-block bg-[#FFFCF8] rounded-xl px-3 py-1.5 shadow-sm">
              <img
                src={settings.general.logoPath || siteConfig.brand.logoPath}
                alt={settings.general.businessName}
                className="h-16 w-auto object-contain rounded-md"
              />
            </Link>
            <p className="text-sm text-[#EAD2BD]/90 leading-relaxed max-w-xs">
              {shortIntro}
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={settings.contact.facebookUrl || siteConfig.contact.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook Page"
                className="w-9 h-9 rounded-full bg-[#FFFCF8] text-[#48270F] flex items-center justify-center hover:bg-[#E9BFA9] transition-colors"
              >
                <FacebookIcon className="w-4 h-4" />
              </a>
              {settings.contact.instagramUrl && (
                <a
                  href={settings.contact.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 rounded-full bg-[#FFFCF8] text-[#48270F] flex items-center justify-center hover:bg-[#E9BFA9] transition-colors"
                >
                  <InstagramIcon className="w-4 h-4" />
                </a>
              )}
              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="w-9 h-9 rounded-full bg-[#FFFCF8] text-[#48270F] flex items-center justify-center hover:bg-[#E9BFA9] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-sans text-sm font-semibold text-[#FFFCF8] uppercase tracking-wider mb-3.5">
              {t.footer.quickLinks}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-[#FFFCF8] transition-colors">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-[#FFFCF8] transition-colors">
                  {t.nav.shop}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#FFFCF8] transition-colors">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#FFFCF8] transition-colors">
                  {t.nav.contact}
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-[#FFFCF8] transition-colors">
                  {t.nav.faq}
                </Link>
              </li>
              <li>
                <Link to="/admin" className="text-[#E9BFA9]/80 hover:text-[#FFFCF8] transition-colors">
                  Admin Panel
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2">
            <h3 className="font-sans text-sm font-semibold text-[#FFFCF8] uppercase tracking-wider mb-3.5">
              {t.footer.categories}
            </h3>
            <ul className="space-y-2 text-sm">
              {primaryAndTopCategories.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="hover:text-[#FFFCF8] transition-colors"
                  >
                    {pickLang(cat.name, lang)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Us + Yarn Line Art */}
          <div className="lg:col-span-4 flex flex-col justify-between gap-6">
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#FFFCF8] uppercase tracking-wider mb-3.5">
                {t.footer.contactUs}
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#E9BFA9] shrink-0" />
                  <span>{locationText}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <FacebookIcon className="w-4 h-4 text-[#E9BFA9] shrink-0" />
                  <a
                    href={settings.contact.facebookUrl || siteConfig.contact.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FFFCF8] underline underline-offset-2"
                  >
                    Facebook Page
                  </a>
                </li>
                {settings.contact.businessEmail && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#E9BFA9] shrink-0" />
                    <a
                      href={`mailto:${settings.contact.businessEmail}`}
                      className="hover:text-[#FFFCF8]"
                    >
                      {settings.contact.businessEmail}
                    </a>
                  </li>
                )}
                <li>
                  <Link to="/custom-orders" className="hover:text-[#FFFCF8] transition-colors">
                    {t.nav.customOrders}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="hidden sm:flex justify-end opacity-65">
              <YarnBallSketch className="w-28 h-20" strokeColor="#E9BFA9" />
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 pt-6 border-t border-[#713B13]/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#EAD2BD]/80">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/privacy-policy" className="hover:text-[#FFFCF8]">
              {t.footer.privacyPolicy}
            </Link>
            <span>|</span>
            <Link to="/terms-conditions" className="hover:text-[#FFFCF8]">
              {t.footer.termsConditions}
            </Link>
            <span>|</span>
            <Link to="/shipping-returns" className="hover:text-[#FFFCF8]">
              {t.footer.shippingReturns}
            </Link>
          </div>
          <p>
            © {siteConfig.brand.copyrightYear} {settings.general.businessName}. {t.footer.allRightsReserved}
          </p>
        </div>
      </div>
    </footer>
  );
};
