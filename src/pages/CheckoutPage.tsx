import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, MessageCircle, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { FacebookIcon } from '../components/common/SocialIcons';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useStorefront } from '../context/StorefrontContext';
import { useSEO } from '../hooks/useSEO';
import { formatBDT, pickLang } from '../utils/formatters';
import { isValidEmail, isValidPhone, sanitizeMultilineText, sanitizeText } from '../utils/sanitize';
import { formatCheckoutOrderMessage, type CheckoutFormValues } from '../utils/whatsapp';

export const CheckoutPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const { items, subtotal, clearCart } = useCart();
  const { shippingZones, paymentMethods, settings } = useStorefront();

  useSEO({
    title: t.checkout.title,
    description: 'Complete your handmade crochet order from Croch3t Things.',
    path: '/checkout',
  });

  const enabledZones = shippingZones.filter((z) => z.enabled);
  const enabledPayments = paymentMethods.filter((m) => m.enabled);

  const [form, setForm] = useState<CheckoutFormValues>({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    district: 'Chattogram',
    area: '',
    instructions: '',
    deliveryZoneId: '',
    paymentMethodId: '',
  });
  const [paymentRef, setPaymentRef] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    freeDelivery: boolean;
  } | null>(null);
  const [couponFeedback, setCouponFeedback] = useState('');

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      deliveryZoneId: prev.deliveryZoneId || enabledZones[0]?.id || '',
      paymentMethodId: prev.paymentMethodId || enabledPayments[0]?.id || '',
    }));
  }, [enabledZones.length, enabledPayments.length]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<{
    orderNumber: string;
    totalAmount: number;
    summaryText: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedZone = enabledZones.find((z) => z.id === form.deliveryZoneId);
  const selectedPayment = enabledPayments.find((m) => m.id === form.paymentMethodId);

  let deliveryCharge = selectedZone ? selectedZone.charge : 0;
  if (selectedZone?.freeThreshold && subtotal >= selectedZone.freeThreshold) {
    deliveryCharge = 0;
  }
  if (appliedCoupon?.freeDelivery) deliveryCharge = 0;
  const discountAmount = appliedCoupon?.discountAmount || 0;
  const total = Math.max(0, subtotal + deliveryCharge - discountAmount);

  const whatsappDigits = (settings.contact.whatsappNumber || '').replace(/\D/g, '');
  const whatsappConfigured = whatsappDigits.length >= 8;

  const handleField = (field: keyof CheckoutFormValues, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleApplyCoupon = async () => {
    setCouponFeedback('');
    if (!couponInput.trim()) return;
    const res = await fetch('/api/storefront/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: couponInput.trim(),
        subtotal,
        phone: form.phone,
        productIds: items.map((i) => i.numericProductId ?? Number(i.productId)).filter(Boolean),
      }),
    });
    const data = await res.json();
    if (data.valid) {
      setAppliedCoupon({
        code: couponInput.trim().toUpperCase(),
        discountAmount: Number(data.discountAmount || 0),
        freeDelivery: Boolean(data.freeDelivery),
      });
      setCouponFeedback(`Coupon applied: -${formatBDT(data.discountAmount)}${data.freeDelivery ? ' + Free Delivery' : ''}`);
    } else {
      setAppliedCoupon(null);
      setCouponFeedback(data.reason || 'Invalid coupon.');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleaned: CheckoutFormValues = {
      fullName: sanitizeText(form.fullName, 120),
      phone: sanitizeText(form.phone, 30),
      email: sanitizeText(form.email, 160),
      address: sanitizeMultilineText(form.address, 300),
      district: sanitizeText(form.district, 80),
      area: sanitizeText(form.area, 80),
      instructions: sanitizeMultilineText(form.instructions, 400),
      deliveryZoneId: form.deliveryZoneId,
      paymentMethodId: form.paymentMethodId,
    };

    if (
      !cleaned.fullName ||
      !isValidPhone(cleaned.phone) ||
      !isValidEmail(cleaned.email) ||
      !cleaned.address ||
      !cleaned.district ||
      !cleaned.area
    ) {
      setError(t.checkout.requiredError);
      return;
    }

    if (selectedPayment?.requiresReference && !paymentRef.trim()) {
      setError('Please enter your bKash / Nagad / Bank transaction reference ID.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/storefront/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: cleaned.fullName,
          phone: cleaned.phone,
          email: cleaned.email,
          district: cleaned.district,
          area: cleaned.area,
          address: cleaned.address,
          instructions: cleaned.instructions,
          deliveryZoneCode: cleaned.deliveryZoneId,
          paymentMethodCode: cleaned.paymentMethodId,
          paymentReference: sanitizeText(paymentRef, 120),
          couponCode: appliedCoupon?.code || '',
          items: items.map((i) => ({
            productId: i.numericProductId ?? Number(i.productId),
            quantity: i.quantity,
            selectedColor: i.selectedColor || '',
            selectedSize: i.selectedSize || '',
            customNote: i.customNote || '',
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not place order.');
        return;
      }

      const summaryText = `Order Number: ${data.orderNumber}\n` + formatCheckoutOrderMessage(
        items,
        cleaned,
        subtotal,
        data.deliveryCharge,
        data.totalAmount,
        lang
      );

      setPlacedOrder({
        orderNumber: data.orderNumber,
        totalAmount: data.totalAmount,
        summaryText,
      });
      clearCart();
    } catch {
      setError('Network error submitting your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!placedOrder) return;
    try {
      await navigator.clipboard.writeText(placedOrder.summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Ignore
    }
  };

  if (placedOrder) {
    const waUrl = whatsappConfigured
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(placedOrder.summaryText)}`
      : null;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 sm:p-8 space-y-5 boutique-shadow">
          <div className="flex items-center gap-3 text-emerald-800">
            <CheckCircle2 className="w-8 h-8 shrink-0" />
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#48270F]">
                Order #{placedOrder.orderNumber} Recorded
              </h1>
              <p className="text-sm text-[#493426]/85">
                Total: <strong>{formatBDT(placedOrder.totalAmount)}</strong> — saved in our order system for review.
              </p>
            </div>
          </div>

          <pre className="whitespace-pre-wrap text-xs bg-[#F8EDE3] border border-[#DFC2A9] rounded-xl p-4 text-[#48270F] max-h-64 overflow-y-auto">
            {placedOrder.summaryText}
          </pre>

          <div className="flex flex-wrap gap-3">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] px-5 py-2.5 text-sm font-medium"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send Summary on WhatsApp</span>
              </a>
            )}
            <a
              href={settings.contact.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#713B13] text-[#713B13] px-5 py-2.5 text-sm font-medium"
            >
              <FacebookIcon className="w-4 h-4" />
              <span>{t.checkout.messageFacebookCta}</span>
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-full bg-[#48270F] text-[#FFFCF8] px-5 py-2.5 text-sm font-medium cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? t.common.copied : t.checkout.copySummary}</span>
            </button>
            <Link
              to="/shop"
              className="inline-flex items-center rounded-full border border-[#DFC2A9] px-5 py-2.5 text-sm text-[#48270F]"
            >
              {t.cart.continueShopping}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 text-center space-y-4">
        <Breadcrumbs items={[{ label: t.checkout.title }]} />
        <h1 className="font-display text-3xl font-semibold text-[#48270F]">
          {t.checkout.title}
        </h1>
        <p className="text-sm text-[#493426]/85">{t.checkout.emptyCartRedirect}</p>
        <Link
          to="/shop"
          className="inline-block rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] px-6 py-2.5 text-sm font-medium"
        >
          {t.cart.continueShopping}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs
        items={[
          { label: t.cart.title, to: '/cart' },
          { label: t.checkout.title },
        ]}
      />

      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#48270F]">
          {t.checkout.title}
        </h1>
        <p className="mt-1 text-sm text-[#493426]/85">{t.checkout.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handlePlaceOrder}
          className="lg:col-span-7 rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 space-y-5 boutique-shadow"
        >
          <h2 className="font-display text-2xl font-semibold text-[#48270F]">
            {t.checkout.customerDetails}
          </h2>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="chk-name" className="block text-xs font-semibold text-[#48270F] mb-1">
                {t.checkout.fullName} *
              </label>
              <input
                id="chk-name"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => handleField('fullName', e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
              />
            </div>

            <div>
              <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#48270F] mb-1">
                {t.checkout.phone} *
              </label>
              <input
                id="chk-phone"
                type="tel"
                required
                placeholder="01XXXXXXXXX"
                value={form.phone}
                onChange={(e) => handleField('phone', e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="chk-email" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.checkout.emailOptional}
            </label>
            <input
              id="chk-email"
              type="email"
              value={form.email}
              onChange={(e) => handleField('email', e.target.value)}
              className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="chk-district" className="block text-xs font-semibold text-[#48270F] mb-1">
                {t.checkout.district} *
              </label>
              <input
                id="chk-district"
                type="text"
                required
                value={form.district}
                onChange={(e) => handleField('district', e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
              />
            </div>

            <div>
              <label htmlFor="chk-area" className="block text-xs font-semibold text-[#48270F] mb-1">
                {t.checkout.area} *
              </label>
              <input
                id="chk-area"
                type="text"
                required
                value={form.area}
                onChange={(e) => handleField('area', e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="chk-address" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.checkout.address} *
            </label>
            <textarea
              id="chk-address"
              required
              rows={2}
              value={form.address}
              onChange={(e) => handleField('address', e.target.value)}
              className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div>
            <label htmlFor="chk-instructions" className="block text-xs font-semibold text-[#48270F] mb-1">
              {t.checkout.instructions}
            </label>
            <textarea
              id="chk-instructions"
              rows={2}
              value={form.instructions}
              onChange={(e) => handleField('instructions', e.target.value)}
              className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          {enabledZones.length > 0 && (
            <div>
              <span className="block text-xs font-semibold text-[#48270F] mb-2">
                {t.checkout.deliveryOption}
              </span>
              <div className="space-y-2">
                {enabledZones.map((zone) => (
                  <label
                    key={zone.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#DFC2A9] bg-[#F8EDE3]/40 px-4 py-2.5 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 text-sm text-[#48270F]">
                      <input
                        type="radio"
                        name="deliveryZone"
                        checked={form.deliveryZoneId === zone.id}
                        onChange={() => handleField('deliveryZoneId', zone.id)}
                        className="accent-[#713B13]"
                      />
                      <span>{pickLang(zone.label, lang)}</span>
                    </span>
                    <span className="text-sm font-semibold text-[#713B13]">
                      {formatBDT(zone.charge)}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {enabledPayments.length > 0 && (
            <div>
              <span className="block text-xs font-semibold text-[#48270F] mb-2">
                {t.checkout.paymentOption}
              </span>
              <div className="space-y-2">
                {enabledPayments.map((pm) => (
                  <label
                    key={pm.id}
                    className="block rounded-xl border border-[#DFC2A9] bg-[#F8EDE3]/40 px-4 py-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-sm font-medium text-[#48270F]">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={form.paymentMethodId === pm.id}
                        onChange={() => handleField('paymentMethodId', pm.id)}
                        className="accent-[#713B13]"
                      />
                      <span>{pickLang(pm.label, lang)}</span>
                    </div>
                    <p className="text-xs text-[#493426]/80 mt-1 pl-5">
                      {pm.instructions || pickLang(pm.description, lang)}
                    </p>
                  </label>
                ))}
              </div>

              {selectedPayment?.requiresReference && (
                <div className="mt-3">
                  <label htmlFor="chk-payref" className="block text-xs font-semibold text-[#48270F] mb-1">
                    Transaction ID / Payment Reference *
                  </label>
                  <input
                    id="chk-payref"
                    type="text"
                    required
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. TrxID 9X4K2L..."
                    className="w-full rounded-lg bg-[#FFFCF8] border border-[#713B13] px-3.5 py-2 text-sm text-[#48270F]"
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#713B13] hover:bg-[#48270F] disabled:opacity-60 text-[#FFFCF8] py-3.5 px-6 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{submitting ? 'Submitting Order...' : 'Place Order'}</span>
          </button>
        </form>

        <aside className="lg:col-span-5">
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6D3C1] p-6 space-y-4 sticky top-24 boutique-shadow">
            <h2 className="font-display text-2xl font-semibold text-[#48270F]">
              {t.cart.orderSummary}
            </h2>
            <ul className="divide-y divide-[#EAD2BD] max-h-72 overflow-y-auto">
              {items.map((item) => (
                <li key={item.cartItemId} className="py-3 flex justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium text-[#48270F]">
                      {pickLang(item.name, lang)} × {item.quantity}
                    </p>
                    <p className="text-xs text-[#493426]/75">
                      {[item.selectedColor, item.selectedSize].filter(Boolean).join(' • ')}
                    </p>
                  </div>
                  <span className="font-semibold text-[#48270F] shrink-0">
                    {formatBDT(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Coupon Code Box */}
            <div className="pt-2 border-t border-[#EAD2BD] space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#713B13] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code"
                    aria-label="Coupon code"
                    className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] pl-8 pr-3 py-2 text-xs text-[#48270F] uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-lg bg-[#48270F] text-[#FFFCF8] px-4 py-2 text-xs font-medium cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {couponFeedback && (
                <p className="text-xs text-[#713B13]">{couponFeedback}</p>
              )}
            </div>

            <div className="border-t border-[#EAD2BD] pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span>{t.cart.subtotal}</span>
                <span className="font-medium text-[#48270F]">{formatBDT(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span>-{formatBDT(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>{t.cart.estimatedDelivery}</span>
                <span className="font-medium text-[#48270F]">{formatBDT(deliveryCharge)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#48270F] pt-2 border-t border-[#EAD2BD]">
                <span>{t.cart.total}</span>
                <span>{formatBDT(total)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
