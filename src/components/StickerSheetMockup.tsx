import { forwardRef, useId } from 'react';
import { getFestival } from '../data/festivals';
import type { BagEditionYear, BearCustomization, StickerStyle } from '../types';
import { BearMascot } from './BearMascot';

interface StickerSheetMockupProps {
  stickerStyle?: StickerStyle;
  editionYear?: BagEditionYear;
  customization?: Partial<BearCustomization>;
  pinCode?: string;
  size?: number; // sheet width in px (height = 105:148 A6 ratio)
  showSpecLabel?: boolean;
  className?: string;
}

/**
 * Clean standalone Annual Edition Bear SVG (no acrylic keyring hole/oval backing)
 * tailored for crisp die-cut sticker sheets and transparent PNG serialization.
 */
export const AnnualStickerBearSvg = forwardRef<
  SVGSVGElement,
  {
    year: BagEditionYear;
    pinCode?: string;
    displayDashesWhenUnset?: boolean;
    width: number;
    height: number;
  }
>(function AnnualStickerBearSvg(
  { year, pinCode, displayDashesWhenUnset = false, width, height },
  ref,
) {
  const is2026 = year === '2026';
  const fur = is2026 ? '#B68A67' : '#C49A78';
  const furDark = is2026 ? '#9A7050' : '#A9805F';
  const snout = '#FBF5EC';
  const earInner = is2026 ? '#E7C8B5' : '#F2D0D6';
  const heart = is2026 ? '#E89AA6' : '#E9A7BE';
  const cleanPin = (pinCode ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const heartPinText = cleanPin.length === 4 ? cleanPin : displayDashesWhenUnset ? '----' : '';

  return (
    <svg
      ref={ref}
      viewBox="0 0 260 280"
      width={width}
      height={height}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Bear Ears */}
      <circle cx="78" cy="96" r="24" fill={fur} />
      <circle cx="78" cy="96" r="12" fill={earInner} />
      <circle cx="182" cy="96" r="24" fill={fur} />
      <circle cx="182" cy="96" r="12" fill={earInner} />

      {/* Bear Legs */}
      <ellipse cx="98" cy="228" rx="22" ry="15" fill={furDark} />
      <ellipse cx="162" cy="228" rx="22" ry="15" fill={furDark} />
      <ellipse cx="98" cy="229" rx="11" ry="7" fill={earInner} opacity="0.75" />
      <ellipse cx="162" cy="229" rx="11" ry="7" fill={earInner} opacity="0.75" />

      {/* Bear Torso */}
      <ellipse cx="130" cy="186" rx="54" ry="48" fill={fur} />
      <ellipse cx="130" cy="192" rx="34" ry="30" fill={snout} opacity="0.92" />

      {/* Signature c16.29 Belly Heart */}
      <path
        d="M130 207 C130 207 112 195.5 112 184.5 C112 178.5 116.8 174 122.4 174 C126 174 128.6 175.8 130 178.4 C131.4 175.8 134 174 137.6 174 C143.2 174 148 178.5 148 184.5 C148 195.5 130 207 130 207 Z"
        fill={heart}
      />
      {heartPinText && (
        <text
          x="130"
          y="192"
          textAnchor="middle"
          fill="#FFFFFF"
          fillOpacity="0.94"
          fontFamily="'JetBrains Mono', ui-monospace, monospace"
          fontSize="7.4"
          fontWeight="700"
          letterSpacing="0.8"
        >
          {heartPinText}
        </text>
      )}

      {/* Exclusive Annual Outfit */}
      {is2026 ? (
        <g>
          <rect
            x="96"
            y="148"
            width="68"
            height="17"
            rx="8.5"
            fill="#F8F2E7"
            stroke="#DFD4C2"
            strokeWidth="1.5"
          />
          <line x1="112" y1="150" x2="112" y2="163" stroke="#E5DAC8" strokeWidth="1.4" />
          <line x1="130" y1="150" x2="130" y2="163" stroke="#E5DAC8" strokeWidth="1.4" />
          <line x1="148" y1="150" x2="148" y2="163" stroke="#E5DAC8" strokeWidth="1.4" />
          <path d="M130 164 L110 156 C106 164 108 171 116 171 Z" fill="#D5B26B" />
          <path d="M130 164 L150 156 C154 164 152 171 144 171 Z" fill="#D5B26B" />
          <path d="M126 167 L119 182" stroke="#C6A055" strokeWidth="4" strokeLinecap="round" />
          <path d="M134 167 L141 182" stroke="#C6A055" strokeWidth="4" strokeLinecap="round" />
          <circle cx="130" cy="164" r="5.5" fill="#E8CA89" stroke="#B69047" strokeWidth="1.2" />
        </g>
      ) : (
        <g>
          <path
            d="M84 156 Q130 176 176 156 L168 177 Q130 189 92 177 Z"
            fill="#C7D7E8"
            stroke="#A5BBD3"
            strokeWidth="1.5"
          />
          <path d="M95 171 Q130 181 165 171" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
          <circle cx="130" cy="167" r="6" fill="#FAFBFD" stroke="#B9C4D2" strokeWidth="1.3" />
          <circle cx="122" cy="166" r="3" fill="#F2E4EA" />
          <circle cx="138" cy="166" r="3" fill="#F2E4EA" />
        </g>
      )}

      {/* Bear Arms */}
      <ellipse cx="78" cy="182" rx="16" ry="26" transform="rotate(20 78 182)" fill={fur} />
      <ellipse cx="182" cy="182" rx="16" ry="26" transform="rotate(-20 182 182)" fill={fur} />

      {/* Exclusive Annual Mini Prop */}
      {is2026 ? (
        <g transform="translate(166 178) rotate(12)">
          <rect
            x="0"
            y="0"
            width="32"
            height="22"
            rx="4"
            fill="#FFFDF8"
            stroke="#D5B26B"
            strokeWidth="1.8"
          />
          <path d="M2 3 L16 13 L30 3" stroke="#D5B26B" strokeWidth="1.5" fill="none" />
          <circle cx="16" cy="12" r="3.2" fill="#C9646F" />
        </g>
      ) : (
        <g transform="translate(168 176) rotate(-8)">
          <path
            d="M12 22 H28 C33 22 36 18.5 36 14.5 C36 11 33.4 8 30 7.6 C28.8 3.2 24.8 0 20 0 C14.5 0 10 4.5 10 10 C6.2 10.6 3.5 13.6 3.5 17.2 C3.5 20.1 6.5 22 12 22 Z"
            fill="#F4F7FB"
            stroke="#B4C6DA"
            strokeWidth="1.6"
          />
          <circle cx="20" cy="12" r="2.2" fill="#E8A9BD" />
        </g>
      )}

      {/* Bear Head */}
      <ellipse cx="130" cy="116" rx="54" ry="47" fill={fur} />
      <ellipse cx="130" cy="126" rx="22" ry="15" fill={snout} />
      <ellipse cx="130" cy="120" rx="6.2" ry="4.4" fill="#3B2D26" />
      <path
        d="M123 128 Q126.5 132 130 128 Q133.5 132 137 128"
        stroke="#3B2D26"
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="107" cy="113" r="5" fill="#2A211C" />
      <circle cx="105.5" cy="111.5" r="1.6" fill="#FFFFFF" />
      <circle cx="153" cy="113" r="5" fill="#2A211C" />
      <circle cx="151.5" cy="111.5" r="1.6" fill="#FFFFFF" />
      <ellipse cx="94" cy="124" rx="8" ry="4.6" fill={heart} opacity="0.55" />
      <ellipse cx="166" cy="124" rx="8" ry="4.6" fill={heart} opacity="0.55" />

      {/* Exclusive Annual Headwear */}
      {is2026 ? (
        <g>
          <path
            d="M78 82 C75 56, 118 42, 166 53 C191 59, 196 74, 178 82 C152 74, 108 74, 78 82 Z"
            fill="#1E2B42"
          />
          <path
            d="M129 44 C131 37, 135 36, 137 41"
            stroke="#1E2B42"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <path d="M84 81 Q130 72 174 81" stroke="#D5B26B" strokeWidth="2.5" fill="none" />
          <circle cx="156" cy="66" r="10" fill="#D5B26B" stroke="#F8E7BA" strokeWidth="1.2" />
          <text
            x="156"
            y="69.5"
            textAnchor="middle"
            fill="#1E2B42"
            fontSize="9"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            26
          </text>
        </g>
      ) : (
        <g>
          <path
            d="M78 82 C76 56, 120 42, 166 53 C191 59, 195 74, 178 82 C152 74, 108 74, 78 82 Z"
            fill="#C98A9B"
          />
          <circle cx="132" cy="43" r="4.5" fill="#FAF7FA" stroke="#B68090" strokeWidth="1" />
          {[96, 108, 120, 132, 144, 156].map((px) => (
            <circle key={px} cx={px} cy={77} r="2.1" fill="#FFFDFD" />
          ))}
          <circle cx="156" cy="65" r="10" fill="#F6F8FC" stroke="#AEBACB" strokeWidth="1.2" />
          <text
            x="156"
            y="68.5"
            textAnchor="middle"
            fill="#4B5668"
            fontSize="9"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            27
          </text>
        </g>
      )}
    </svg>
  );
});

/**
 * Clean minimalist preview of a die-cut A6 white-border waterproof PVC sticker sheet
 * (105x148mm proportion), including the Hero Bear (Annual 2026/2027 or Custom dressed Bear),
 * `c16.29 | NO. XXXX` tag sticker, coordinated mini die-cut icons, and a scannable-style
 * bottom-right QR Code + 4-digit PIN sticker.
 *
 * Forwards `ref` to the inner Bear SVG element so Admin can serialize it cleanly to high-res PNG.
 */
export const StickerSheetMockup = forwardRef<SVGSVGElement, StickerSheetMockupProps>(
  function StickerSheetMockup(
    {
      stickerStyle = 'annual',
      editionYear = '2026',
      customization,
      pinCode,
      size = 210,
      showSpecLabel = false,
      className = '',
    },
    ref,
  ) {
    const rawFilterId = useId();
    const filterId = `diecut_${rawFilterId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const cleanPin = (pinCode ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const displayPin = cleanPin.length === 4 ? cleanPin : '----';
    const isAnnual = stickerStyle === 'annual';
    const is2026 = editionYear === '2026';

    const height = Math.round(size * (148 / 105));
    const scale = size / 210;
    const customFest = getFestival('sticker_pack');

    const accentBg = isAnnual ? (is2026 ? '#263447' : '#43383F') : '#2F3640';
    const accentFg = isAnnual ? (is2026 ? '#E8C984' : '#F3C7D5') : '#CFA968';
    const heartCol = isAnnual ? (is2026 ? '#E89AA6' : '#E9A7BE') : '#E89EA8';

    // Tiny thumbnail fallback keeps clean silhouette without tiny text clutter
    const isThumb = size < 90;

    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`}>
        {/* SVG Filter creating a crisp white PVC die-cut border around the Bear */}
        <svg className="sr-only" width="0" height="0" aria-hidden="true">
          <defs>
            <filter id={filterId} x="-18%" y="-18%" width="136%" height="136%">
              <feMorphology in="SourceAlpha" result="DILATED" operator="dilate" radius="4.2" />
              <feFlood floodColor="#FFFFFF" floodOpacity="1" result="WHITE" />
              <feComposite in="WHITE" in2="DILATED" operator="in" result="OUTLINE" />
              <feDropShadow
                in="OUTLINE"
                dx="0"
                dy="1.5"
                stdDeviation="1.6"
                floodColor="#24211F"
                floodOpacity="0.14"
                result="SHADOW_OUTLINE"
              />
              <feMerge>
                <feMergeNode in="SHADOW_OUTLINE" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
        </svg>

        {/* A6 Waterproof Backing Sheet */}
        <div
          className="relative overflow-hidden rounded-[12px] bg-[#E9E3D7] shadow-[0_10px_24px_rgba(36,33,31,0.14)]"
          style={{
            width: size,
            height,
            border: `${Math.max(1, scale)}px solid rgba(36, 33, 31, 0.08)`,
          }}
        >
          {/* Subtle waterproof vinyl diagonal sheen */}
          <div
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 38%, rgba(255,255,255,0.22) 64%, rgba(255,255,255,0) 100%)',
            }}
            aria-hidden="true"
          />

          {/* Micro A6 Sheet Header Strip */}
          {!isThumb && (
            <div
              className="relative z-10 flex items-center justify-between px-3 pt-2 font-mono uppercase tracking-wider"
              style={{
                fontSize: Math.max(6, Math.round(6.5 * scale)),
                color: '#736B63',
              }}
            >
              <span className="font-semibold">c16.29 · PVC A6</span>
              <span>{isAnnual ? `${editionYear} ED.` : 'CUSTOM'}</span>
            </div>
          )}

          {/* Top-Right Die-Cut Serial Spec Tag Sticker (`c16.29 | NO. XXXX`) */}
          <div
            className="absolute right-[7%] top-[10%] z-10 rotate-[3deg] rounded-[7px] bg-white p-[2.5px] shadow-[0_2px_5px_rgba(36,33,31,0.14)]"
            style={{ padding: Math.max(1.5, Math.round(2.6 * scale)) }}
          >
            <div
              className="flex items-center gap-1 rounded-[4.5px] px-1.5 py-0.5 font-mono font-bold text-white"
              style={{
                backgroundColor: accentBg,
                fontSize: isThumb ? 4 : Math.max(6, Math.round(6.8 * scale)),
                padding: isThumb
                  ? '1px 3px'
                  : `${Math.round(2.5 * scale)}px ${Math.round(5.5 * scale)}px`,
              }}
            >
              <span style={{ color: accentFg }}>c16.29</span>
              <span className="opacity-45">|</span>
              <span className="tabular-nums">NO.{displayPin}</span>
            </div>
          </div>

          {/* Main Hero Bear Die-Cut Sticker (Left-Center) */}
          <div
            className="absolute left-[4%] top-[14%] z-10 -rotate-[2deg]"
            style={{ filter: `url(#${filterId})` }}
          >
            {isAnnual ? (
              <AnnualStickerBearSvg
                ref={ref}
                year={editionYear}
                pinCode={cleanPin}
                width={Math.round(size * 0.54)}
                height={Math.round(size * 0.54 * (280 / 260))}
              />
            ) : (
              <BearMascot
                ref={ref}
                festival={customFest}
                outfit={customization}
                chestPin={cleanPin}
                size={Math.round(size * 0.54)}
              />
            )}
          </div>

          {/* Mini Sticker 1: Signature Pink Heart (Top-Right below serial tag) */}
          <div
            className="absolute right-[10%] top-[27%] z-10 rotate-[9deg] rounded-full bg-white shadow-[0_2px_5px_rgba(36,33,31,0.13)]"
            style={{ padding: Math.max(1.5, Math.round(3.5 * scale)) }}
          >
            <svg
              width={Math.round(24 * scale)}
              height={Math.round(22 * scale)}
              viewBox="0 0 28 26"
              fill="none"
            >
              <path
                d="M14 23.5C14 23.5 3 16 3 8.8C3 4.8 6.2 2 9.8 2C12 2 13.5 3.1 14 4.6C14.5 3.1 16 2 18.2 2C21.8 2 25 4.8 25 8.8C25 16 14 23.5 14 23.5Z"
                fill={heartCol}
              />
              <path
                d="M14 20.8C14 20.8 5.8 15 5.8 9.2C5.8 6.4 8 4.6 10.4 4.6C12 4.6 13.3 5.6 14 7C14.7 5.6 16 4.6 17.6 4.6C20 4.6 22.2 6.4 22.2 9.2C22.2 15 14 20.8 14 20.8Z"
                stroke="#FFFFFF"
                strokeOpacity="0.6"
                strokeWidth="1.1"
                strokeDasharray="2 1.5"
              />
            </svg>
          </div>

          {/* Mini Sticker 2: Themed Love Letter / Pearl Cloud (Middle-Right) */}
          <div
            className="absolute right-[8%] top-[44%] z-10 -rotate-[8deg] rounded-[8px] bg-white shadow-[0_2px_5px_rgba(36,33,31,0.13)]"
            style={{ padding: Math.max(1.5, Math.round(3.2 * scale)) }}
          >
            {isAnnual && !is2026 ? (
              <svg
                width={Math.round(30 * scale)}
                height={Math.round(22 * scale)}
                viewBox="0 0 38 26"
                fill="none"
              >
                <path
                  d="M11 23H28C33 23 36 19.5 36 15.5C36 12 33.4 9 30 8.5C28.8 4 24.8 1 20 1C14.5 1 10 5.5 10 11C6.2 11.6 3.5 14.5 3.5 18C3.5 21 6.5 23 11 23Z"
                  fill="#F4F7FB"
                  stroke="#B4C6DA"
                  strokeWidth="1.6"
                />
                <circle cx="20" cy="13" r="2.4" fill="#E8A9BD" />
              </svg>
            ) : (
              <svg
                width={Math.round(30 * scale)}
                height={Math.round(22 * scale)}
                viewBox="0 0 36 26"
                fill="none"
              >
                <rect
                  x="2"
                  y="2"
                  width="32"
                  height="22"
                  rx="4"
                  fill="#FFFDF8"
                  stroke="#D5B26B"
                  strokeWidth="1.8"
                />
                <path d="M4 5L18 15L32 5" stroke="#D5B26B" strokeWidth="1.6" />
                <circle cx="18" cy="14" r="3.2" fill="#C9646F" />
              </svg>
            )}
          </div>

          {/* Mini Sticker 3: Satin Ribbon Bow (Bottom-Left) */}
          <div
            className="absolute bottom-[17%] left-[8%] z-10 -rotate-[7deg] rounded-[9px] bg-white shadow-[0_2px_5px_rgba(36,33,31,0.13)]"
            style={{ padding: Math.max(1.5, Math.round(3.2 * scale)) }}
          >
            <svg
              width={Math.round(34 * scale)}
              height={Math.round(22 * scale)}
              viewBox="0 0 40 26"
              fill="none"
            >
              <path
                d="M20 12L6 5C3 10 5 16 11 16Z"
                fill={isAnnual && !is2026 ? '#E8A9BD' : '#D5B26B'}
              />
              <path
                d="M20 12L34 5C37 10 35 16 29 16Z"
                fill={isAnnual && !is2026 ? '#E8A9BD' : '#D5B26B'}
              />
              <path
                d="M17 14L12 24"
                stroke={isAnnual && !is2026 ? '#D58DA4' : '#B89249'}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M23 14L28 24"
                stroke={isAnnual && !is2026 ? '#D58DA4' : '#B89249'}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="20" cy="12" r="4" fill="#FFFDF8" stroke="#D5B26B" strokeWidth="1.2" />
            </svg>
          </div>

          {/* Mini Sticker 4: Four-Point Champagne Sparkle Badge (Bottom-Left-Center) */}
          <div
            className="absolute bottom-[8%] left-[29%] z-10 rotate-[12deg] rounded-full bg-white shadow-[0_2px_5px_rgba(36,33,31,0.13)]"
            style={{ padding: Math.max(1.5, Math.round(3 * scale)) }}
          >
            <svg
              width={Math.round(20 * scale)}
              height={Math.round(20 * scale)}
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7Z"
                fill={accentFg}
              />
            </svg>
          </div>

          {/* Mini Sticker 5: Memory Box Postage Stamp (Lower Middle-Left above bow) */}
          {!isThumb && (
            <div
              className="absolute bottom-[30%] left-[9%] z-10 rotate-[5deg] rounded-[5px] bg-white shadow-[0_2px_4px_rgba(36,33,31,0.12)]"
              style={{ padding: Math.max(1.5, Math.round(2.4 * scale)) }}
            >
              <div
                className="rounded-[3px] border border-dashed px-1.5 py-0.5 font-mono font-semibold"
                style={{
                  borderColor: `${accentBg}55`,
                  color: accentBg,
                  backgroundColor: '#FAF7F2',
                  fontSize: Math.max(5.5, Math.round(6 * scale)),
                }}
              >
                MEMORY BOX
              </div>
            </div>
          )}

          {/* Bottom-Right Hero Corner Sticker: Die-Cut QR Code + 4-Digit PIN */}
          <div
            className="absolute bottom-[6.5%] right-[6.5%] z-20 -rotate-[2deg] rounded-[11px] bg-white shadow-[0_4px_10px_rgba(36,33,31,0.16)]"
            style={{ padding: Math.max(2, Math.round(3.6 * scale)) }}
          >
            <div
              className="flex flex-col items-center rounded-[7.5px]"
              style={{
                backgroundColor: accentBg,
                padding: isThumb
                  ? '3px 4px'
                  : `${Math.round(5.5 * scale)}px ${Math.round(7 * scale)}px`,
              }}
            >
              <span
                className="font-mono font-bold tracking-wider"
                style={{
                  color: accentFg,
                  fontSize: isThumb ? 4 : Math.max(5.5, Math.round(6.4 * scale)),
                }}
              >
                c16.29
              </span>

              {/* Crisp Mini QR Matrix */}
              <div
                className="my-1 rounded-[3px] bg-white"
                style={{
                  padding: Math.max(1, Math.round(2 * scale)),
                }}
              >
                <svg
                  width={Math.round(36 * scale)}
                  height={Math.round(36 * scale)}
                  viewBox="0 0 28 28"
                  fill="none"
                >
                  <rect x="2" y="2" width="7.5" height="7.5" rx="1" fill={accentBg} />
                  <rect x="3.8" y="3.8" width="3.9" height="3.9" fill="#FFFFFF" />
                  <rect x="4.8" y="4.8" width="1.9" height="1.9" fill={accentBg} />

                  <rect x="18.5" y="2" width="7.5" height="7.5" rx="1" fill={accentBg} />
                  <rect x="20.3" y="3.8" width="3.9" height="3.9" fill="#FFFFFF" />
                  <rect x="21.3" y="4.8" width="1.9" height="1.9" fill={accentBg} />

                  <rect x="2" y="18.5" width="7.5" height="7.5" rx="1" fill={accentBg} />
                  <rect x="3.8" y="20.3" width="3.9" height="3.9" fill="#FFFFFF" />
                  <rect x="4.8" y="21.3" width="1.9" height="1.9" fill={accentBg} />

                  <rect x="12" y="3" width="2.6" height="2.6" fill={accentBg} />
                  <rect x="12" y="8" width="2.6" height="2.6" fill={accentBg} />
                  <rect x="4" y="12" width="2.8" height="2.8" fill={accentBg} />
                  <rect x="9" y="12" width="2.8" height="2.8" fill={accentBg} />
                  <rect x="14.5" y="12" width="2.8" height="2.8" fill={accentBg} />
                  <rect x="20" y="12" width="2.8" height="2.8" fill={accentBg} />
                  <rect x="12.5" y="17.5" width="2.8" height="2.8" fill={accentBg} />
                  <rect x="17.5" y="17.5" width="2.8" height="2.8" fill={accentBg} />
                  <rect x="22.5" y="17.5" width="2.8" height="2.8" fill={accentBg} />
                  <rect x="14.5" y="22" width="2.8" height="2.8" fill={accentBg} />
                  <rect x="20" y="22" width="2.8" height="2.8" fill={accentBg} />
                </svg>
              </div>

              <span
                className="font-mono font-bold tracking-wider text-white tabular-nums"
                style={{
                  fontSize: isThumb ? 4.5 : Math.max(6, Math.round(7.4 * scale)),
                }}
              >
                NO. {displayPin}
              </span>
            </div>
          </div>
        </div>

        {showSpecLabel && (
          <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px] tabular-nums opacity-65">
            <span>A6 PVC กันน้ำ</span>
            <span>·</span>
            <span>{isAnnual ? `รุ่นปี ${editionYear}` : 'Custom Bear'}</span>
            {cleanPin.length === 4 && (
              <>
                <span>·</span>
                <span>NO. {cleanPin}</span>
              </>
            )}
          </div>
        )}
      </div>
    );
  },
);
