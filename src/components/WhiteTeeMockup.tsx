import { forwardRef } from 'react';
import { getFestival } from '../data/festivals';
import type {
  BagEditionYear,
  BearCustomization,
  BearOutfitSelection,
  FestivalConfig,
  TeePrintStyle,
} from '../types';
import { BearMascot } from './BearMascot';
import { AnnualStickerBearSvg } from './StickerSheetMockup';

interface WhiteTeeMockupProps {
  festival?: FestivalConfig;
  customization?: BearCustomization | BearOutfitSelection;
  teeStyle?: TeePrintStyle; // 'custom' (wardrobe) | 'annual' (2026/2027 edition)
  editionYear?: BagEditionYear; // '2026' | '2027' when teeStyle === 'annual'
  pinCode?: string; // 4-digit reserved PIN; shows '----' when unset
  showSerialTag?: boolean; // default true
  size?: number; // rendered width in px
  className?: string;
}

/**
 * Clean, realistic White Crew-Neck T-Shirt mockup with subtle cotton fabric shading,
 * ribbed collar, double-stitch seams, tiny c16.29 neck label, and live customized BearMascot
 * with the bespoke 4-digit serial PIN tucked subtly inside the bear's belly heart.
 * Forwards `ref` to the inner BearMascot SVG for direct DTG/DTF transparent PNG export.
 */
export const WhiteTeeMockup = forwardRef<SVGSVGElement, WhiteTeeMockupProps>(
  function WhiteTeeMockup(
    {
      festival,
      customization,
      teeStyle = 'custom',
      editionYear = '2026',
      pinCode,
      showSerialTag = true,
      size = 300,
      className = '',
    },
    ref,
  ) {
    const fest = festival ?? getFestival('limited_tee');
    const cleanedPin = (pinCode ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const displayPin = cleanedPin.length === 4 ? cleanedPin : '----';
    const bearSize = Math.round(size * 0.36);
    const isAnnual = teeStyle === 'annual';

    return (
      <div
        className={`relative inline-flex select-none items-center justify-center ${className}`}
        style={{ width: size, height: Math.round(size * 1.04) }}
      >
        {/* Realistic White Crew-Neck T-Shirt SVG */}
        <svg
          viewBox="0 0 360 374"
          className="h-full w-full drop-shadow-[0_14px_26px_rgba(36,33,31,0.14)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="teeBodyGrad" x1="180" y1="22" x2="180" y2="356" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#FBFBF9" />
              <stop offset="100%" stopColor="#F1EFEA" />
            </linearGradient>
            <linearGradient id="teeLeftFold" x1="82" y1="120" x2="130" y2="210" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#D9D5CD" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="teeRightFold" x1="278" y1="120" x2="230" y2="210" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#D9D5CD" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="teeNeckInner" x1="180" y1="26" x2="180" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#DCD8D0" />
              <stop offset="100%" stopColor="#ECE9E2" />
            </linearGradient>
          </defs>

          {/* Main T-shirt silhouette */}
          <path
            d="M130 28 C146 42 214 42 230 28 L272 44 C284 49 294 58 302 70 L344 134 C347 139 346 145 341 148 L292 178 C287 181 281 179 278 174 L268 152 L272 340 C272 348 266 354 258 354 L102 354 C94 354 88 348 88 340 L92 152 L82 174 C79 179 73 181 68 178 L19 148 C14 145 13 139 16 134 L58 70 C66 58 76 49 88 44 L130 28 Z"
            fill="url(#teeBodyGrad)"
            stroke="#E5E1D9"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Subtle underarm & cotton drape shading */}
          <path
            d="M92 152 C104 185 110 232 104 342 L90 342 Z"
            fill="url(#teeLeftFold)"
          />
          <path
            d="M268 152 C256 185 250 232 256 342 L270 342 Z"
            fill="url(#teeRightFold)"
          />
          {/* Subtle sleeve shoulder seam lines */}
          <path
            d="M96 42 C96 76 92 118 92 152"
            stroke="#E6E2DA"
            strokeWidth="1.2"
            strokeDasharray="2 2.5"
          />
          <path
            d="M264 42 C264 76 268 118 268 152"
            stroke="#E6E2DA"
            strokeWidth="1.2"
            strokeDasharray="2 2.5"
          />
          {/* Sleeve hem double stitching */}
          <path
            d="M24 142 L74 172"
            stroke="#DFDBD2"
            strokeWidth="1"
            strokeDasharray="2.2 2.2"
          />
          <path
            d="M336 142 L286 172"
            stroke="#DFDBD2"
            strokeWidth="1"
            strokeDasharray="2.2 2.2"
          />
          {/* Bottom hem double stitching */}
          <path
            d="M91 344 L269 344"
            stroke="#E0DCD4"
            strokeWidth="1"
            strokeDasharray="2.5 2.5"
          />

          {/* Inner back collar shadow */}
          <path
            d="M132 29 C148 56 212 56 228 29 C212 39 148 39 132 29 Z"
            fill="url(#teeNeckInner)"
          />
          {/* Tiny woven c16.29 neck label */}
          <rect x="169" y="38" width="22" height="9" rx="1.5" fill="#F5F0E6" stroke="#D8D2C5" strokeWidth="0.7" />
          <path d="M174 42.5 H186" stroke="#9A9185" strokeWidth="1" strokeLinecap="round" opacity="0.7" />

          {/* Ribbed crew-neck collar */}
          <path
            d="M124 30 C142 66 218 66 236 30 L228 27 C212 55 148 55 132 27 Z"
            fill="#F9F8F5"
            stroke="#E0DCD3"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path
            d="M128 33 C145 62 215 62 232 33"
            stroke="#EAE6DE"
            strokeWidth="0.9"
            strokeDasharray="2 2"
          />
        </svg>

        {/* Live Printed Bear (Annual 2026/2027 or Custom Wardrobe) + 4-Digit Serial PIN inside the Heart */}
        <div
          className="pointer-events-none absolute inset-x-0 flex flex-col items-center justify-center"
          style={{ top: '26%' }}
        >
          <div className="opacity-[0.96] mix-blend-multiply">
            {isAnnual ? (
              <AnnualStickerBearSvg
                ref={ref}
                year={editionYear}
                pinCode={showSerialTag ? cleanedPin : undefined}
                displayDashesWhenUnset={showSerialTag}
                width={bearSize}
                height={Math.round(bearSize * (280 / 260))}
              />
            ) : (
              <BearMascot
                ref={ref}
                festival={fest}
                outfit={customization}
                chestPin={showSerialTag ? displayPin : undefined}
                size={bearSize}
              />
            )}
          </div>
        </div>
      </div>
    );
  },
);
