import React from 'react';
import { useApp } from '../../context/AppContext';

interface SchoolLogoProps {
  className?: string;
  size?: number | string;
  logoUrl?: string;
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({ className = 'w-10 h-10', size, logoUrl }) => {
  let contextLogoUrl: string | undefined;
  try {
    const context = useApp();
    contextLogoUrl = context?.schoolProfile?.logoUrl;
  } catch {
    // Outside provider fallback
  }

  const effectiveLogo = logoUrl || contextLogoUrl;
  const style = size ? { width: size, height: size } : undefined;

  if (effectiveLogo) {
    return (
      <img
        src={effectiveLogo}
        alt="Logo Resmi Satuan Pendidikan"
        className={`${className} object-contain`}
        style={style}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 500 520"
      className={className}
      style={style}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Logo SD Negeri 002 Sei Beduk Kota Batam"
    >
      <defs>
        {/* Gradients */}
        <linearGradient id="shieldBg" x1="250" y1="20" x2="250" y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E8E3E" />
          <stop offset="100%" stopColor="#137333" />
        </linearGradient>

        <linearGradient id="goldBorder" x1="50" y1="20" x2="450" y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF200" />
          <stop offset="50%" stopColor="#FFDE00" />
          <stop offset="100%" stopColor="#F5B400" />
        </linearGradient>

        <linearGradient id="innerPentagon" x1="250" y1="70" x2="250" y2="250" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DDF69E" />
          <stop offset="100%" stopColor="#C4EE85" />
        </linearGradient>

        <linearGradient id="flameGrad" x1="250" y1="120" x2="250" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF5722" />
          <stop offset="50%" stopColor="#FF9800" />
          <stop offset="100%" stopColor="#FFEB3B" />
        </linearGradient>

        <linearGradient id="oceanGrad" x1="250" y1="310" x2="250" y2="360" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>

        <filter id="shadowFilter" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Main Pentagon Shield Outer Border */}
      <polygon
        points="250,16 465,160 395,455 105,455 35,160"
        fill="url(#goldBorder)"
        stroke="#0D5325"
        strokeWidth="6"
        strokeLinejoin="round"
      />

      {/* Main Pentagon Shield Inner Green Body */}
      <polygon
        points="250,30 445,168 382,440 118,440 55,168"
        fill="url(#shieldBg)"
        stroke="#0F5132"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Inner Light-Green Pentagon (Upper Center) */}
      <polygon
        points="250,68 360,132 322,250 178,250 140,132"
        fill="url(#innerPentagon)"
        stroke="#0E5E28"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Rice Stalks (Padi) Left */}
      <g fill="#FACC15" stroke="#854D0E" strokeWidth="1.2">
        {/* 17 Grains Left Curve */}
        <ellipse cx="145" cy="140" rx="9" ry="5" transform="rotate(-40 145 140)" />
        <ellipse cx="132" cy="160" rx="9" ry="5" transform="rotate(-30 132 160)" />
        <ellipse cx="124" cy="182" rx="9" ry="5" transform="rotate(-15 124 182)" />
        <ellipse cx="120" cy="205" rx="9" ry="5" transform="rotate(0 120 205)" />
        <ellipse cx="122" cy="228" rx="9" ry="5" transform="rotate(15 122 228)" />
        <ellipse cx="128" cy="250" rx="9" ry="5" transform="rotate(25 128 250)" />
        <ellipse cx="138" cy="272" rx="9" ry="5" transform="rotate(35 138 272)" />
        <ellipse cx="152" cy="292" rx="9" ry="5" transform="rotate(45 152 292)" />
        <ellipse cx="168" cy="308" rx="9" ry="5" transform="rotate(55 168 308)" />
        {/* Inner row left */}
        <ellipse cx="158" cy="155" rx="8" ry="4.5" transform="rotate(-35 158 155)" />
        <ellipse cx="146" cy="175" rx="8" ry="4.5" transform="rotate(-20 146 175)" />
        <ellipse cx="140" cy="198" rx="8" ry="4.5" transform="rotate(-5 140 198)" />
        <ellipse cx="142" cy="220" rx="8" ry="4.5" transform="rotate(10 142 220)" />
        <ellipse cx="148" cy="242" rx="8" ry="4.5" transform="rotate(25 148 242)" />
        <ellipse cx="158" cy="264" rx="8" ry="4.5" transform="rotate(38 158 264)" />
        <ellipse cx="172" cy="284" rx="8" ry="4.5" transform="rotate(48 172 284)" />
        <path d="M148,135 Q115,220 185,320" stroke="#CA8A04" strokeWidth="2.5" fill="none" />
      </g>

      {/* Rice Stalks (Padi) Right */}
      <g fill="#FACC15" stroke="#854D0E" strokeWidth="1.2">
        {/* 17 Grains Right Curve */}
        <ellipse cx="355" cy="140" rx="9" ry="5" transform="rotate(40 355 140)" />
        <ellipse cx="368" cy="160" rx="9" ry="5" transform="rotate(30 368 160)" />
        <ellipse cx="376" cy="182" rx="9" ry="5" transform="rotate(15 376 182)" />
        <ellipse cx="380" cy="205" rx="9" ry="5" transform="rotate(0 380 205)" />
        <ellipse cx="378" cy="228" rx="9" ry="5" transform="rotate(-15 378 228)" />
        <ellipse cx="372" cy="250" rx="9" ry="5" transform="rotate(-25 372 250)" />
        <ellipse cx="362" cy="272" rx="9" ry="5" transform="rotate(-35 362 272)" />
        <ellipse cx="348" cy="292" rx="9" ry="5" transform="rotate(-45 348 292)" />
        <ellipse cx="332" cy="308" rx="9" ry="5" transform="rotate(-55 332 308)" />
        {/* Inner row right */}
        <ellipse cx="342" cy="155" rx="8" ry="4.5" transform="rotate(35 342 155)" />
        <ellipse cx="354" cy="175" rx="8" ry="4.5" transform="rotate(20 354 175)" />
        <ellipse cx="360" cy="198" rx="8" ry="4.5" transform="rotate(5 360 198)" />
        <ellipse cx="358" cy="220" rx="8" ry="4.5" transform="rotate(-10 358 220)" />
        <ellipse cx="352" cy="242" rx="8" ry="4.5" transform="rotate(-25 352 242)" />
        <ellipse cx="342" cy="264" rx="8" ry="4.5" transform="rotate(-38 342 264)" />
        <ellipse cx="328" cy="284" rx="8" ry="4.5" transform="rotate(-48 328 284)" />
        <path d="M352,135 Q385,220 315,320" stroke="#CA8A04" strokeWidth="2.5" fill="none" />
      </g>

      {/* Flame of Education (Suluh Api) */}
      <path
        d="M250,115 C242,128 238,138 245,152 C248,146 252,143 250,135 C256,142 262,146 258,154 C268,144 265,126 250,115 Z"
        fill="url(#flameGrad)"
        stroke="#B91C1C"
        strokeWidth="1"
      />

      {/* Open Book (Buku Terbuka) with red/orange pages */}
      <g stroke="#991B1B" strokeWidth="1.5">
        {/* Left page wings */}
        <polygon points="248,154 165,168 180,185 248,168" fill="#EA580C" />
        <polygon points="248,168 180,185 198,198 248,180" fill="#F97316" />
        {/* Right page wings */}
        <polygon points="252,154 335,168 320,185 252,168" fill="#EA580C" />
        <polygon points="252,168 320,185 302,198 252,180" fill="#F97316" />
      </g>

      {/* Jembatan Barelang (Batam Barelang Bridge) Silhouette in Background */}
      <g stroke="#166534" strokeWidth="2" opacity="0.85">
        {/* Main Pylon / Tower Left & Right */}
        <path d="M210,325 L215,255 L220,325" fill="#14532D" />
        <path d="M290,325 L285,255 L280,325" fill="#14532D" />
        {/* Stay Cables */}
        <line x1="215" y1="260" x2="160" y2="325" stroke="#15803D" strokeWidth="1.2" />
        <line x1="215" y1="270" x2="175" y2="325" stroke="#15803D" strokeWidth="1.2" />
        <line x1="215" y1="280" x2="195" y2="325" stroke="#15803D" strokeWidth="1.2" />
        <line x1="215" y1="260" x2="245" y2="325" stroke="#15803D" strokeWidth="1.2" />
        <line x1="285" y1="260" x2="255" y2="325" stroke="#15803D" strokeWidth="1.2" />
        <line x1="285" y1="260" x2="340" y2="325" stroke="#15803D" strokeWidth="1.2" />
        <line x1="285" y1="270" x2="325" y2="325" stroke="#15803D" strokeWidth="1.2" />
        <line x1="285" y1="280" x2="305" y2="325" stroke="#15803D" strokeWidth="1.2" />
      </g>

      {/* Horizontal Bridge Deck Bars (Two Black Rectangles) */}
      <rect x="130" y="246" width="240" height="13" fill="#111827" stroke="#374151" strokeWidth="1" />
      <rect x="130" y="325" width="240" height="9" fill="#111827" stroke="#374151" strokeWidth="1" />

      {/* Ocean Waves with Foam (Gelombang Laut Batam) */}
      <g>
        <path
          d="M132,328 C160,320 180,340 210,332 C240,324 260,342 290,332 C320,322 345,340 368,328 L368,358 L132,358 Z"
          fill="url(#oceanGrad)"
        />
        {/* White water spray & foam */}
        <path
          d="M132,335 C155,330 170,348 195,338 C220,328 245,350 270,336 C295,326 320,348 345,336 C355,330 362,336 368,335"
          stroke="#E0F2FE"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M140,348 C165,342 190,354 220,346 C250,338 275,356 305,346 C335,336 355,350 365,346"
          stroke="#BAE6FD"
          strokeWidth="2"
          fill="none"
        />
      </g>

      {/* Traditional Golden Sampan Boat */}
      <path
        d="M195,315 Q250,342 305,315 Q250,332 195,315 Z"
        fill="#FFD700"
        stroke="#854D0E"
        strokeWidth="2"
      />
      <path
        d="M205,314 L250,265 L295,314 Z"
        fill="#FFF275"
        opacity="0.5"
      />

      {/* Traditional Kris / Keris Standing Upright in Center */}
      <g>
        {/* Wavy Kris Blade */}
        <path
          d="M249,190 Q253,205 248,220 Q254,235 248,250 Q253,265 247,280 L253,280 Q256,265 251,250 Q257,235 251,220 Q256,205 251,190 Z"
          fill="#5B3A1E"
          stroke="#D97706"
          strokeWidth="1.5"
        />
        {/* Kris Golden Hilt & Sheath Base */}
        <polygon points="235,280 265,280 258,295 242,295" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
        <rect x="245" y="295" width="10" height="18" fill="#B45309" stroke="#78350F" strokeWidth="1" />
      </g>

      {/* Banner / Ribbon: "SD NEGERI 002 SEI BEDUK" */}
      <g filter="url(#shadowFilter)">
        {/* Banner Left Ribbon End */}
        <polygon points="115,372 150,345 150,385 115,395 130,383" fill="#111827" stroke="#FBBF24" strokeWidth="2" />
        {/* Banner Right Ribbon End */}
        <polygon points="385,372 350,345 350,385 385,395 370,383" fill="#111827" stroke="#FBBF24" strokeWidth="2" />
        {/* Banner Main Curved Body */}
        <path
          d="M135,348 Q250,382 365,348 L355,392 Q250,426 145,392 Z"
          fill="#0B0F19"
          stroke="#FACC15"
          strokeWidth="3.5"
        />

        {/* Text along path: SD NEGERI 002 SEI BEDUK */}
        <path id="bannerPath" d="M142,376 Q250,408 358,376" fill="none" />
        <text fill="#FFFFFF" fontWeight="800" fontSize="18.5" fontFamily="'Plus Jakarta Sans', sans-serif" letterSpacing="0.8">
          <textPath href="#bannerPath" startOffset="50%" textAnchor="middle">
            SD NEGERI 002 SEI BEDUK
          </textPath>
        </text>
      </g>

      {/* Bottom Text: "KOTA BATAM" */}
      <text
        x="250"
        y="435"
        textAnchor="middle"
        fill="#FFEB3B"
        stroke="#0F172A"
        strokeWidth="3.5"
        paintOrder="stroke fill"
        fontWeight="900"
        fontSize="24"
        fontFamily="'Plus Jakarta Sans', sans-serif"
        letterSpacing="1.8"
      >
        KOTA BATAM
      </text>
    </svg>
  );
};
