import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import type { Category } from '../../types';
import { pickLang } from '../../utils/formatters';

interface CategoryCardProps {
  category: Category;
  emphasized?: boolean;
  className?: string;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  category,
  emphasized = false,
  className = '',
}) => {
  const { lang, t } = useLanguage();

  return (
    <Link
      to={`/category/${category.slug}`}
      className={`group block rounded-2xl bg-[#FFFCF8] border transition-all boutique-shadow boutique-shadow-hover p-2.5 sm:p-3 text-center ${
        emphasized
          ? 'border-[#C99A73] ring-1 ring-[#E9BFA9]/50'
          : 'border-[#E6D3C1] hover:border-[#C99A73]'
      } ${className}`}
    >
      <div className="relative aspect-square rounded-xl overflow-hidden bg-[#EAD2BD]/45 mb-2.5">
        <img
          src={category.image}
          alt={pickLang(category.name, lang)}
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {category.isPrimary && (
          <span className="absolute top-2 left-2 rounded-full bg-[#48270F]/85 text-[#FFFCF8] px-2 py-0.5 text-[10px] font-medium tracking-wide">
            {t.home.primaryBadge}
          </span>
        )}
      </div>
      <h3 className="font-sans text-xs sm:text-sm font-medium text-[#48270F] group-hover:text-[#713B13] transition-colors truncate px-1">
        {pickLang(category.name, lang)}
      </h3>
    </Link>
  );
};
