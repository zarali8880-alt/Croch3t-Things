import React from 'react';

interface SectionHeadingProps {
  title: string;
  eyebrow?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  title,
  eyebrow,
  rightSlot,
  className = '',
}) => {
  return (
    <div className={`mb-8 ${className}`}>
      {eyebrow && (
        <p className="text-center text-xs uppercase tracking-[0.2em] text-[#713B13]/80 mb-1.5 font-medium">
          {eyebrow}
        </p>
      )}
      <div className="relative flex items-center justify-center gap-4">
        <div className="hidden sm:block h-px flex-1 bg-gradient-to-r from-transparent to-[#D7B9A0]" />
        <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-semibold text-[#48270F] text-center tracking-tight px-2">
          {title}
        </h2>
        <div className="hidden sm:block h-px flex-1 bg-gradient-to-l from-transparent to-[#D7B9A0]" />
        {rightSlot && <div className="hidden md:block shrink-0">{rightSlot}</div>}
      </div>
      {rightSlot && <div className="mt-4 flex justify-center md:hidden">{rightSlot}</div>}
    </div>
  );
};
