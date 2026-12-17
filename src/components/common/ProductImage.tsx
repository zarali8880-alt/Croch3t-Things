import React from 'react';
import { Flower2, Heart, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  showSampleBadge?: boolean;
}

export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  priority = false,
  showSampleBadge = false,
}) => {
  const { lang } = useLanguage();
  const isPlaceholder = src.startsWith('/images/placeholder/');

  if (isPlaceholder) {
    const key = src.replace('/images/placeholder/', '');
    const Icon =
      key.includes('bag') ? ShoppingBag : key.includes('heart') ? Heart : Flower2;

    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-gradient-to-br from-[#F8EDE3] via-[#F2E1D1] to-[#EAD2BD] flex flex-col items-center justify-center p-5 text-center border border-[#E2C8B2]/60"
      >
        <div className="w-16 h-16 rounded-full bg-[#FFFCF8]/90 border border-[#DFC2A9] flex items-center justify-center mb-3 shadow-xs">
          <Icon className="w-7 h-7 text-[#713B13]" strokeWidth={1.6} />
        </div>
        <span className="font-display text-base font-semibold text-[#48270F] leading-snug max-w-[180px]">
          {alt}
        </span>
        <span className="mt-1.5 inline-block rounded-full bg-[#FFFCF8]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#713B13] border border-[#DFC2A9]">
          {lang === 'bn' ? 'আসল ছবি শীঘ্রই যুক্ত হবে' : 'Real Photo Coming Soon'}
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={className}
      />
      {showSampleBadge && (
        <span className="absolute bottom-2 left-2 rounded-full bg-[#342014]/75 backdrop-blur-xs px-2 py-0.5 text-[10px] font-medium text-[#FFFCF8]">
          {lang === 'bn' ? 'নমুনা ছবি' : 'Sample Preview'}
        </span>
      )}
    </div>
  );
};
