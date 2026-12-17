import { siteConfig } from '../config/siteConfig';
import type { CartItem, Language } from '../types';
import { formatBDT, pickLang } from './formatters';

export interface CheckoutFormValues {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  district: string;
  area: string;
  instructions: string;
  deliveryZoneId: string;
  paymentMethodId: string;
}

export const isWhatsAppConfigured = (): boolean => {
  const digits = siteConfig.contact.whatsappNumber.replace(/\D/g, '');
  return digits.length >= 8;
};

export const buildWhatsAppUrl = (message: string): string | null => {
  const digits = siteConfig.contact.whatsappNumber.replace(/\D/g, '');
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
};

export const formatCheckoutOrderMessage = (
  items: CartItem[],
  customer: CheckoutFormValues,
  subtotal: number,
  deliveryCharge: number,
  total: number,
  lang: Language
): string => {
  const zone = siteConfig.delivery.zones.find((z) => z.id === customer.deliveryZoneId);
  const payment = siteConfig.payment.methods.find((m) => m.id === customer.paymentMethodId);

  const lines: string[] = [
    `Hello ${siteConfig.brand.name}! I would like to request the following order:`,
    '',
    '--- ORDER ITEMS ---',
    ...items.map((item, idx) => {
      const options = [
        item.selectedColor ? `Color: ${item.selectedColor}` : '',
        item.selectedSize ? `Size: ${item.selectedSize}` : '',
        item.customNote ? `Note: ${item.customNote}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      return `${idx + 1}. ${pickLang(item.name, lang)} x ${item.quantity} — ${formatBDT(
        item.price * item.quantity
      )}${options ? ` (${options})` : ''}`;
    }),
    '',
    `Subtotal: ${formatBDT(subtotal)}`,
    `Delivery (${zone ? pickLang(zone.label, 'en') : 'Standard'}): ${formatBDT(deliveryCharge)}`,
    `Estimated Total: ${formatBDT(total)}`,
    `Payment Preference: ${payment ? pickLang(payment.label, 'en') : 'Confirm via chat'}`,
    '',
    '--- DELIVERY DETAILS ---',
    `Name: ${customer.fullName}`,
    `Phone: ${customer.phone}`,
    customer.email ? `Email: ${customer.email}` : '',
    `District / City: ${customer.district}`,
    `Area: ${customer.area}`,
    `Address: ${customer.address}`,
    customer.instructions ? `Instructions: ${customer.instructions}` : '',
  ];

  return lines.filter((l) => l !== '').join('\n');
};
