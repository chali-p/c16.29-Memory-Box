import { forwardRef } from 'react';
import type { BagEditionYear } from '../types';
import { AnnualEditionBearCharmSvg } from './CanvasBagMockup';

interface KeychainMockupProps {
  editionYear?: BagEditionYear;
  pinCode?: string; // optional 4-digit PIN preview on the mini QR/PIN tag
  size?: number; // rendered width in px
  className?: string;
}

/**
 * Clean studio mockup of the standalone Annual Limited-Edition c16.29 Bear Keychain
 * (2026 Classic Navy-Gold or 2027 Cloud Rose-Pearl) hanging from a metallic swivel clasp
 * beside a matching vertical `c16.29` QR Code & 4-digit PIN tag.
 * Forwards `ref` to the inner AnnualEditionBearCharmSvg for crisp PNG export.
 */
export const KeychainMockup = forwardRef<SVGSVGElement, KeychainMockupProps>(
  function KeychainMockup({ editionYear = '2026', pinCode, size = 180, className = '' }, ref) {
    const is2026 = editionYear === '2026';
    const metal = is2026 ? '#CFA65B' : '#B7C0CE';
    const metalDark = is2026 ? '#9D7837' : '#8791A3';
    const metalLight = is2026 ? '#F3DFB0' : '#E7ECF4';
    const tagBg = is2026 ? '#263447' : '#43383F';
    const tagAccent = is2026 ? '#E8C984' : '#F3C7D5';
    const cleanPin = (pinCode ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const displayPin = cleanPin.length === 4 ? cleanPin : '----';

    const height = Math.round(size * 1.08);
    const bearW = Math.round(size * 0.62);
    const bearH = Math.round(bearW * (280 / 260));

    return (
      <div
        className={`relative inline-flex select-none items-center justify-center ${className}`}
        style={{ width: size, height }}
      >
        {/* Top metallic split keyring + swivel lobster clasp + soft ground shadow */}
        <svg
          viewBox="0 0 220 238"
          className="pointer-events-none absolute inset-0 h-full w-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Soft ambient shadow underneath */}
          <ellipse cx="102" cy="222" rx="64" ry="8" fill="#24211F" fillOpacity="0.1" />

          {/* Split Keyring */}
          <circle cx="110" cy="24" r="16" stroke={metalDark} strokeWidth="4.2" />
          <circle cx="110" cy="24" r="16" stroke={metal} strokeWidth="2.8" />
          <path
            d="M99 15 A14 14 0 0 1 120 14"
            stroke={metalLight}
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Swivel connector collar */}
          <rect x="104" y="38" width="12" height="7" rx="3" fill={metal} stroke={metalDark} strokeWidth="1" />

          {/* Left jump ring leading to Bear Charm */}
          <path
            d="M106 44 C97 49, 91 56, 89 66"
            stroke={metalDark}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M106 44 C97 49, 91 56, 89 66"
            stroke={metal}
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Right jump ring leading to QR + 4-digit PIN vertical tag */}
          <path
            d="M114 44 C129 50, 144 62, 152 78"
            stroke={metalDark}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M114 44 C129 50, 144 62, 152 78"
            stroke={metal}
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Hanging vertical c16.29 QR + 4-digit PIN tag (slightly tilted for natural hang) */}
          <g transform="translate(154 76) rotate(-7)">
            <rect
              x="-22"
              y="0"
              width="44"
              height="86"
              rx="10"
              fill={tagBg}
              stroke={metal}
              strokeWidth="1.6"
              filter="drop-shadow(0 6px 10px rgba(36,33,31,0.18))"
            />
            {/* Eyelet hole */}
            <circle cx="0" cy="10" r="3.4" fill="#ECE7DE" stroke={metal} strokeWidth="1.4" />
            {/* Brand mark */}
            <text
              x="0"
              y="26"
              textAnchor="middle"
              fill={tagAccent}
              fontFamily="'JetBrains Mono', ui-monospace, monospace"
              fontSize="7.4"
              fontWeight="700"
              letterSpacing="0.5"
            >
              c16.29
            </text>
            {/* Mini crisp QR code card inside tag */}
            <rect x="-13" y="32" width="26" height="26" rx="3.5" fill="#FFFFFF" />
            {/* Stylized crisp 3-corner QR pattern */}
            <rect x="-10" y="35" width="7" height="7" rx="1" fill={tagBg} />
            <rect x="-8.4" y="36.6" width="3.8" height="3.8" fill="#FFFFFF" />
            <rect x="-7.4" y="37.6" width="1.8" height="1.8" fill={tagBg} />

            <rect x="3" y="35" width="7" height="7" rx="1" fill={tagBg} />
            <rect x="4.6" y="36.6" width="3.8" height="3.8" fill="#FFFFFF" />
            <rect x="5.6" y="37.6" width="1.8" height="1.8" fill={tagBg} />

            <rect x="-10" y="48" width="7" height="7" rx="1" fill={tagBg} />
            <rect x="-8.4" y="49.6" width="3.8" height="3.8" fill="#FFFFFF" />
            <rect x="-7.4" y="50.6" width="1.8" height="1.8" fill={tagBg} />

            {/* QR data dots */}
            <rect x="-1" y="36" width="2.2" height="2.2" fill={tagBg} />
            <rect x="-1" y="40" width="2.2" height="2.2" fill={tagBg} />
            <rect x="-8" y="44" width="2.5" height="2.5" fill={tagBg} />
            <rect x="-3.5" y="44" width="2.5" height="2.5" fill={tagBg} />
            <rect x="1.5" y="44" width="2.5" height="2.5" fill={tagBg} />
            <rect x="6.5" y="44" width="2.5" height="2.5" fill={tagBg} />
            <rect x="-1" y="49" width="2.5" height="2.5" fill={tagBg} />
            <rect x="3" y="49" width="2.5" height="2.5" fill={tagBg} />
            <rect x="7" y="49" width="2.5" height="2.5" fill={tagBg} />
            <rect x="1" y="52.5" width="2.5" height="2.5" fill={tagBg} />
            <rect x="5.5" y="52.5" width="2.5" height="2.5" fill={tagBg} />

            {/* Live 4-digit PIN */}
            <text
              x="0"
              y="69"
              textAnchor="middle"
              fill="#FFFFFF"
              fillOpacity="0.72"
              fontFamily="'JetBrains Mono', ui-monospace, monospace"
              fontSize="4.6"
              letterSpacing="0.8"
            >
              PIN
            </text>
            <text
              x="0"
              y="78.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="'JetBrains Mono', ui-monospace, monospace"
              fontSize="8.2"
              fontWeight="700"
              letterSpacing="1.1"
            >
              {displayPin}
            </text>
          </g>
        </svg>

        {/* Exclusive Annual Edition Die-Cut Acrylic Bear Charm */}
        <div
          className="relative z-10 drop-shadow-[0_10px_18px_rgba(36,33,31,0.16)]"
          style={{
            transform: `translate(${-Math.round(size * 0.11)}px, ${Math.round(size * 0.13)}px) rotate(3deg)`,
          }}
        >
          <AnnualEditionBearCharmSvg ref={ref} year={editionYear} width={bearW} height={bearH} />
        </div>
      </div>
    );
  },
);
