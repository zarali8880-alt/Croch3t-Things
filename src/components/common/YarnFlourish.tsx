import React from 'react';

export const HeroHeartsFlourish: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 80 110"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <path
      d="M28 32C22 22 10 26 12 37C14 47 28 55 28 55C28 55 42 47 44 37C46 26 34 22 28 32Z"
      stroke="#A8744F"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.55"
    />
    <path
      d="M48 66C44 59 35 61 36 69C37 76 48 82 48 82C48 82 59 76 60 69C61 61 52 59 48 66Z"
      stroke="#A8744F"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.45"
    />
  </svg>
);

export const YarnHeartDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 280 34"
    fill="none"
    aria-hidden="true"
    className={`select-none ${className}`}
  >
    <path
      d="M4 22C42 29 94 25 136 16"
      stroke="#8A5129"
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <path
      d="M144 16C186 25 238 29 276 22"
      stroke="#8A5129"
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <path
      d="M140 12C136 6 127 8 128 15C129 21 140 27 140 27C140 27 151 21 152 15C153 8 144 6 140 12Z"
      stroke="#713B13"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const YarnBallSketch: React.FC<{ className?: string; strokeColor?: string }> = ({
  className = '',
  strokeColor = '#713B13',
}) => (
  <svg
    viewBox="0 0 110 85"
    fill="none"
    aria-hidden="true"
    className={`select-none ${className}`}
  >
    <circle cx="48" cy="46" r="24" stroke={strokeColor} strokeWidth="1.5" opacity="0.8" />
    <path
      d="M27 36C39 30 56 32 69 40M25 46C38 40 57 42 71 50M30 58C43 51 56 52 67 59M39 24C34 38 35 55 42 68M53 23C47 38 48 55 56 68"
      stroke={strokeColor}
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.7"
    />
    <path
      d="M22 66L79 18C81 16 84 18 82 21"
      stroke={strokeColor}
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M68 58C80 65 92 61 98 52C102 46 95 41 91 47C88 52 94 60 105 58"
      stroke={strokeColor}
      strokeWidth="1.35"
      strokeLinecap="round"
    />
  </svg>
);

export const YarnLoopHeartSketch: React.FC<{ className?: string; strokeColor?: string }> = ({
  className = '',
  strokeColor = '#8A5129',
}) => (
  <svg
    viewBox="0 0 180 56"
    fill="none"
    aria-hidden="true"
    className={`select-none ${className}`}
  >
    <path
      d="M6 42C36 42 54 24 84 30C98 33 108 42 120 35C128 30 132 16 122 14C115 13 111 20 118 27C126 35 142 40 174 36"
      stroke={strokeColor}
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <path
      d="M122 15C119 10 112 11 113 17C114 22 122 27 122 27C122 27 130 22 131 17C132 11 125 10 122 15Z"
      stroke={strokeColor}
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
);
