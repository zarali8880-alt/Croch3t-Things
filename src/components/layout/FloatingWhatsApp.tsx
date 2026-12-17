import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStorefront } from '../../context/StorefrontContext';

export const FloatingWhatsApp: React.FC = () => {
  const { settings } = useStorefront();
  const digits = (settings.contact.whatsappNumber || '').replace(/\D/g, '');
  if (digits.length < 8) return null;

  const url = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hello ${settings.general.businessName}! I would like to inquire about a handmade crochet item.`
  )}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#48270F] text-[#FFFCF8] px-4 py-3 shadow-lg hover:bg-[#713B13] transition-colors border border-[#E9BFA9]/40"
    >
      <MessageCircle className="w-5 h-5 text-[#E9BFA9]" />
      <span className="hidden sm:inline text-sm font-medium">WhatsApp</span>
    </a>
  );
};
