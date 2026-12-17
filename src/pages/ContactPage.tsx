import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle } from 'lucide-react';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { FacebookIcon } from '../components/common/SocialIcons';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useSEO } from '../hooks/useSEO';
import { inquiryService } from '../services/inquiryService';
import { sanitizeMultilineText, sanitizeText } from '../utils/sanitize';

export const ContactPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { settings } = useStorefront();
  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [message, setMessage] = useState('');
  const [sentMsg, setSentMsg] = useState('');

  useSEO({
    title: t.contact.title,
    description:
      'Contact Croch3t Things in Chattogram, Bangladesh via our official Facebook Page or configurable WhatsApp.',
    path: '/contact',
  });

  const whatsappDigits = (settings.contact.whatsappNumber || '').replace(/\D/g, '');
  const whatsappLink =
    whatsappDigits.length >= 8
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
          `Hello ${settings.general.businessName}! I have a question.`
        )}`
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSentMsg('');
    const cleaned = {
      name: sanitizeText(name, 120),
      contactInfo: sanitizeText(contactInfo, 160),
      message: sanitizeMultilineText(message, 1000),
    };
    if (!cleaned.name || !cleaned.contactInfo || !cleaned.message) return;

    try {
      const res = await inquiryService.submitContactMessage(cleaned);
      setSentMsg(res.message);
      setName('');
      setContactInfo('');
      setMessage('');
    } catch {
      setSentMsg('Unable to send message right now.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: t.nav.contact }]} />

      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
          {t.contact.title}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[#493426]/85 max-w-2xl">
          {t.contact.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 space-y-5 boutique-shadow">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#713B13] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-sans text-xs uppercase tracking-wider font-semibold text-[#713B13]">
                  {t.contact.locationLabel}
                </h2>
                <p className="text-sm font-medium text-[#48270F] mt-0.5">
                  {lang === 'bn' ? settings.general.locationBn : settings.general.locationEn}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#713B13] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-sans text-xs uppercase tracking-wider font-semibold text-[#713B13]">
                  {t.contact.emailLabel}
                </h2>
                <p className="text-sm text-[#48270F] mt-0.5">
                  {settings.contact.businessEmail || t.contact.emailUnconfigured}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#713B13] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-sans text-xs uppercase tracking-wider font-semibold text-[#713B13]">
                  {t.contact.hoursLabel}
                </h2>
                <p className="text-sm text-[#48270F] mt-0.5">
                  {lang === 'bn'
                    ? settings.contact.businessHoursBn
                    : settings.contact.businessHoursEn}
                </p>
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <a
                href={settings.contact.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full rounded-full bg-[#48270F] hover:bg-[#713B13] text-[#FFFCF8] py-3 px-5 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <FacebookIcon className="w-4 h-4" />
                <span>{t.contact.facebookBtn}</span>
              </a>

              {whatsappLink ? (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full rounded-full border border-[#713B13] text-[#713B13] hover:bg-[#F8EDE3] py-3 px-5 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.contact.whatsappBtn}</span>
                </a>
              ) : (
                <p className="text-xs text-center text-[#713B13]/80 pt-1">
                  {t.contact.whatsappUnconfigured}
                </p>
              )}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 space-y-4 boutique-shadow"
        >
          <h2 className="font-display text-2xl font-semibold text-[#48270F]">
            {t.contact.formTitle}
          </h2>

          <div>
            <label htmlFor="ct-name" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.contact.nameLabel} *
            </label>
            <input
              id="ct-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div>
            <label htmlFor="ct-contact" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.contact.phoneOrEmailLabel} *
            </label>
            <input
              id="ct-contact"
              type="text"
              required
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div>
            <label htmlFor="ct-msg" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.contact.messageLabel} *
            </label>
            <textarea
              id="ct-msg"
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <button
            type="submit"
            className="rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] px-6 py-3 text-sm font-medium transition-colors cursor-pointer"
          >
            {t.contact.sendBtn}
          </button>

          {sentMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{sentMsg}</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
