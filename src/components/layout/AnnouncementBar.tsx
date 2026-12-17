import React from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';
import { useLanguage } from '../../context/LanguageContext';
import { useStorefront } from '../../context/StorefrontContext';
import { pickLang } from '../../utils/formatters';

export const AnnouncementBar: React.FC = () => {
  const { lang, setLang } = useLanguage();
  const { content } = useStorefront();

  const bar = content.announcement_bar ?? siteConfig.announcementBar;
  if (!bar.enabled) return null;

  const messages = bar.messages?.length ? bar.messages : siteConfig.announcementBar.messages;

  return (
    <div className="bg-[#48270F] text-[#F8EDE3] text-xs sm:text-[13px] border-b border-[#342014]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-3">
        <div className="hidden md:block w-20" aria-hidden="true" />

        <div className="flex items-center justify-center gap-2 sm:gap-4 overflow-hidden whitespace-nowrap min-w-0">
          {messages.map((msg, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && (
                <Sparkles
                  className="hidden sm:inline-block w-3 h-3 text-[#E9BFA9] shrink-0"
                  aria-hidden="true"
                />
              )}
              <span
                className={`items-center gap-1.5 truncate ${
                  idx === 0 ? 'inline-flex' : 'hidden sm:inline-flex'
                }`}
              >
                {idx === 0 && (
                  <Heart
                    className="w-3 h-3 text-[#E9BFA9] fill-[#E9BFA9] shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{pickLang(msg, lang)}</span>
              </span>
            </React.Fragment>
          ))}
        </div>

        <div
          className="flex items-center gap-1.5 shrink-0 font-medium"
          role="group"
          aria-label="Language switcher"
        >
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
              lang === 'en'
                ? 'text-[#FFFCF8] underline underline-offset-4 decoration-[#E9BFA9]'
                : 'text-[#EAD2BD]/75 hover:text-[#FFFCF8]'
            }`}
          >
            EN
          </button>
          <span className="text-[#EAD2BD]/40">|</span>
          <button
            type="button"
            onClick={() => setLang('bn')}
            className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
              lang === 'bn'
                ? 'text-[#FFFCF8] underline underline-offset-4 decoration-[#E9BFA9]'
                : 'text-[#EAD2BD]/75 hover:text-[#FFFCF8]'
            }`}
          >
            বাংলা
          </button>
        </div>
      </div>
    </div>
  );
};
