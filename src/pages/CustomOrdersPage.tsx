import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, MessageCircle, Upload } from 'lucide-react';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { FacebookIcon } from '../components/common/SocialIcons';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useSEO } from '../hooks/useSEO';
import { inquiryService } from '../services/inquiryService';
import { pickLang } from '../utils/formatters';
import {
  isValidEmail,
  isValidPhone,
  sanitizeMultilineText,
  sanitizeText,
  validateImageUpload,
} from '../utils/sanitize';

export const CustomOrdersPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { categories, settings } = useStorefront();

  useSEO({
    title: t.nav.customOrders,
    description:
      'Request custom handmade crochet key rings, bags, flower bouquets, and gifts crafted to your colors and preferences.',
    path: '/custom-orders',
  });

  const orderedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    category: orderedCategories[0]?.slug || 'key-rings',
    preferredProduct: '',
    colorPreference: '',
    sizePreference: '',
    budgetRange: '',
    quantity: '1',
    details: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [imageName, setImageName] = useState<string>('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [preparedSummary, setPreparedSummary] = useState('');
  const [requestNumber, setRequestNumber] = useState('');
  const [copied, setCopied] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError('');
    if (!file) {
      setImageFile(null);
      setImagePreview('');
      setImageName('');
      return;
    }

    const check = validateImageUpload(file);
    if (!check.valid) {
      setError(
        check.errorKey === 'invalidType'
          ? t.customOrder.invalidFileType
          : t.customOrder.fileTooLarge
      );
      e.target.value = '';
      return;
    }

    setImageFile(file);
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setRequestNumber('');

    const cleaned = {
      name: sanitizeText(form.name, 120),
      phone: sanitizeText(form.phone, 30),
      email: sanitizeText(form.email, 160),
      category: form.category,
      preferredProduct: sanitizeText(form.preferredProduct, 160),
      colorPreference: sanitizeText(form.colorPreference, 120),
      sizePreference: sanitizeText(form.sizePreference, 120),
      budgetRange: sanitizeText(form.budgetRange, 80),
      quantity: Math.max(1, Number(form.quantity) || 1),
      details: sanitizeMultilineText(form.details, 1000),
    };

    if (!cleaned.name || !isValidPhone(cleaned.phone) || !isValidEmail(cleaned.email) || !cleaned.preferredProduct) {
      setError(t.checkout.requiredError);
      return;
    }

    const fd = new FormData();
    fd.append('name', cleaned.name);
    fd.append('phone', cleaned.phone);
    fd.append('email', cleaned.email);
    fd.append('category', cleaned.category);
    fd.append('preferredProduct', cleaned.preferredProduct);
    fd.append('colorPreference', cleaned.colorPreference);
    fd.append('sizePreference', cleaned.sizePreference);
    fd.append('budgetRange', cleaned.budgetRange);
    fd.append('quantity', String(cleaned.quantity));
    fd.append('details', cleaned.details);
    if (imageFile) fd.append('referenceImage', imageFile);

    setSubmitting(true);
    try {
      const res = await inquiryService.submitCustomOrder(fd);
      const reqNo = String(res.data?.requestNumber || '');
      setRequestNumber(reqNo);
      const catObj = orderedCategories.find((c) => c.slug === cleaned.category);
      const summary = [
        `Custom Order Request ${reqNo} — ${settings.general.businessName}`,
        `Name: ${cleaned.name}`,
        `Phone: ${cleaned.phone}`,
        `Category: ${catObj ? pickLang(catObj.name, 'en') : cleaned.category}`,
        `Preferred Item: ${cleaned.preferredProduct}`,
        cleaned.colorPreference ? `Colors: ${cleaned.colorPreference}` : '',
        cleaned.sizePreference ? `Size: ${cleaned.sizePreference}` : '',
        cleaned.budgetRange ? `Budget (BDT): ${cleaned.budgetRange}` : '',
        `Quantity: ${cleaned.quantity}`,
        cleaned.details ? `Details: ${cleaned.details}` : '',
      ]
        .filter(Boolean)
        .join('\n');
      setPreparedSummary(summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit custom request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!preparedSummary) return;
    try {
      await navigator.clipboard.writeText(preparedSummary);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Ignore
    }
  };

  const whatsappDigits = (settings.contact.whatsappNumber || '').replace(/\D/g, '');
  const whatsappUrl =
    whatsappDigits.length >= 8 && preparedSummary
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(preparedSummary)}`
      : null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: t.nav.customOrders }]} />

      <div className="text-center mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
          {t.customOrder.heading}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#493426]/85 max-w-2xl mx-auto">
          {t.customOrder.subheading}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 sm:p-8 space-y-5 boutique-shadow"
      >
        {error && (
          <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="co-name" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.customOrder.name} *
            </label>
            <input
              id="co-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div>
            <label htmlFor="co-phone" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.customOrder.phone} *
            </label>
            <input
              id="co-phone"
              type="tel"
              required
              placeholder="01XXXXXXXXX"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="co-email" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.customOrder.email}
            </label>
            <input
              id="co-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div>
            <label htmlFor="co-category" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.customOrder.category} *
            </label>
            <select
              id="co-category"
              value={form.category}
              onChange={(e) =>
                setForm((p) => ({ ...p, category: e.target.value }))
              }
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            >
              {orderedCategories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {pickLang(cat.name, lang)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="co-item" className="block text-xs font-semibold text-[#48270F] mb-1">
            {t.customOrder.preferredProduct} *
          </label>
          <input
            id="co-item"
            type="text"
            required
            placeholder={
              lang === 'bn'
                ? 'যেমন: ৫টি গোলাপি ও সাদা টিউলিপের তোড়া বা কাস্টম ডেইজি টোট ব্যাগ'
                : 'e.g. 5-stem pink & cream tulip bouquet or custom daisy tote bag'
            }
            value={form.preferredProduct}
            onChange={(e) => setForm((p) => ({ ...p, preferredProduct: e.target.value }))}
            className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="co-color" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.customOrder.colorPreference}
            </label>
            <input
              id="co-color"
              type="text"
              value={form.colorPreference}
              onChange={(e) => setForm((p) => ({ ...p, colorPreference: e.target.value }))}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div>
            <label htmlFor="co-size" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.customOrder.sizePreference}
            </label>
            <input
              id="co-size"
              type="text"
              value={form.sizePreference}
              onChange={(e) => setForm((p) => ({ ...p, sizePreference: e.target.value }))}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div>
            <label htmlFor="co-budget" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.customOrder.budgetRange}
            </label>
            <input
              id="co-budget"
              type="text"
              placeholder="৳ 500 - 1200"
              value={form.budgetRange}
              onChange={(e) => setForm((p) => ({ ...p, budgetRange: e.target.value }))}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div>
            <label htmlFor="co-qty" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.customOrder.quantity}
            </label>
            <input
              id="co-qty"
              type="number"
              min={1}
              max={100}
              value={form.quantity}
              onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
              className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="co-image" className="block text-xs font-semibold text-[#48270F] mb-1.5">
            {t.customOrder.referenceImage}
          </label>
          <label
            htmlFor="co-image"
            className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#C7A689] bg-[#F8EDE3]/40 hover:bg-[#F8EDE3] py-4 px-4 text-xs sm:text-sm text-[#713B13] cursor-pointer transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>{imageName || t.customOrder.referenceImage}</span>
          </label>
          <input
            id="co-image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleImageChange}
            className="sr-only"
          />
          {imagePreview && (
            <div className="mt-3 flex items-center gap-3">
              <img
                src={imagePreview}
                alt="Reference preview"
                className="w-20 h-20 rounded-xl object-cover border border-[#DFC2A9]"
              />
              <span className="text-xs text-[#493426]/80">{imageName}</span>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="co-details" className="block text-xs font-semibold text-[#48270F] mb-1">
            {t.customOrder.details}
          </label>
          <textarea
            id="co-details"
            rows={3}
            value={form.details}
            onChange={(e) => setForm((p) => ({ ...p, details: e.target.value }))}
            className="w-full rounded-lg bg-[#F8EDE3]/45 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-[#713B13] hover:bg-[#48270F] disabled:opacity-60 text-[#FFFCF8] py-3.5 px-6 text-sm font-medium transition-colors cursor-pointer"
        >
          {submitting ? 'Submitting Request...' : 'Submit Custom Order Request'}
        </button>

        {preparedSummary && (
          <div className="rounded-2xl bg-[#F2E0D0] border border-[#DEC1A7] p-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5" />
              <span>Custom Request {requestNumber} Submitted!</span>
            </div>
            <pre className="whitespace-pre-wrap text-xs bg-[#FFFCF8] border border-[#DFC2A9] rounded-xl p-3.5 text-[#48270F]">
              {preparedSummary}
            </pre>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#48270F] text-[#FFFCF8] px-4 py-2 text-xs font-medium cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t.common.copied : t.common.copy}</span>
              </button>
              <a
                href={settings.contact.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFCF8] border border-[#713B13] text-[#713B13] px-4 py-2 text-xs font-medium"
              >
                <FacebookIcon className="w-3.5 h-3.5" />
                <span>{t.checkout.messageFacebookCta}</span>
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#713B13] text-[#FFFCF8] px-4 py-2 text-xs font-medium"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
