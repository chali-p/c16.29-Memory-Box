import { forwardRef } from 'react';
import { Keyboard, Laptop, Tablet } from 'lucide-react';
import type { BagEditionYear } from '../types';

interface CanvasBagMockupProps {
  editionYear?: BagEditionYear;
  size?: number; // rendered width in px
  showDimensions?: boolean;
  className?: string;
}

/**
 * Clean minimalist icon badges highlighting multi-device capacity
 * (Full-Size 100% Keyboard, Tablet, MacBook Neo).
 */
export function BagCompatibilityBadges({
  surfaceColor = '#F1ECE3',
  textColor = '#24211F',
  compact = false,
}: {
  surfaceColor?: string;
  textColor?: string;
  compact?: boolean;
}) {
  const badges = [
    { icon: Keyboard, label: 'คีย์บอร์ดไซส์มาตรฐาน' },
    { icon: Tablet, label: 'แท็บเล็ต' },
    { icon: Laptop, label: 'MacBook Neo' },
  ];

  return (
    <div className={`flex flex-wrap items-center justify-center ${compact ? 'gap-1.5' : 'gap-2'}`}>
      {badges.map(({ icon: Icon, label }) => (
        <span
          key={label}
          className={`inline-flex items-center gap-1.5 rounded-xl font-medium ${
            compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
          }`}
          style={{
            backgroundColor: surfaceColor,
            color: textColor,
            border: '1px solid rgba(36, 33, 31, 0.08)',
          }}
        >
          <Icon
            className={
              compact ? 'h-3 w-3 opacity-75 shrink-0' : 'h-3.5 w-3.5 opacity-75 shrink-0'
            }
          />
          <span className="whitespace-nowrap">{label}</span>
        </span>
      ))}
    </div>
  );
}

/**
 * Exclusive pre-designed Annual Edition c16.29 Bear keychain illustration
 * (2026 Classic Navy-Gold or 2027 Cloud Rose-Pearl — not available in standard wardrobe).
 * Exported separately with forwardRef so Admin can export crisp 2000x2000 transparent PNGs.
 */
export const AnnualEditionBearCharmSvg = forwardRef<
  SVGSVGElement,
  { year: BagEditionYear; width: number; height: number }
>(function AnnualEditionBearCharmSvg({ year, width, height }, ref) {
  const is2026 = year === '2026';

  // Exclusive annual palette
  const fur = is2026 ? '#B68A67' : '#C49A78';
  const furDark = is2026 ? '#9A7050' : '#A9805F';
  const snout = '#FBF5EC';
  const earInner = is2026 ? '#E7C8B5' : '#F2D0D6';
  const heart = is2026 ? '#E89AA6' : '#E9A7BE';
  const rimStroke = is2026 ? '#E4D8C3' : '#DCE2EC';
  const hardware = is2026 ? '#CFA65B' : '#B9C0CC';

  return (
    <svg
      ref={ref}
      viewBox="0 0 260 280"
      width={width}
      height={height}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Die-cut glossy acrylic charm white backing */}
      <g>
        <circle cx="130" cy="24" r="11" fill="#FFFFFF" stroke={rimStroke} strokeWidth="3" />
        <circle cx="130" cy="24" r="4.5" fill="none" stroke={hardware} strokeWidth="2.5" />
        <ellipse cx="130" cy="148" rx="96" ry="108" fill="#FFFFFF" stroke={rimStroke} strokeWidth="3.5" />
        {/* Soft specular acrylic sheen */}
        <path
          d="M66 90 C84 58, 126 48, 168 58"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.7"
        />
      </g>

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

      {/* Exclusive Annual Outfit */}
      {is2026 ? (
        /* 2026 Exclusive: Tailored Midnight-Navy Cardigan Trim + Champagne Satin Ribbon */
        <g>
          {/* Cream cable-knit turtleneck collar */}
          <rect x="96" y="148" width="68" height="17" rx="8.5" fill="#F8F2E7" stroke="#DFD4C2" strokeWidth="1.5" />
          <line x1="112" y1="150" x2="112" y2="163" stroke="#E5DAC8" strokeWidth="1.4" />
          <line x1="130" y1="150" x2="130" y2="163" stroke="#E5DAC8" strokeWidth="1.4" />
          <line x1="148" y1="150" x2="148" y2="163" stroke="#E5DAC8" strokeWidth="1.4" />
          {/* Champagne-gold satin ribbon bow */}
          <path d="M130 164 L110 156 C106 164 108 171 116 171 Z" fill="#D5B26B" />
          <path d="M130 164 L150 156 C154 164 152 171 144 171 Z" fill="#D5B26B" />
          <path d="M126 167 L119 182" stroke="#C6A055" strokeWidth="4" strokeLinecap="round" />
          <path d="M134 167 L141 182" stroke="#C6A055" strokeWidth="4" strokeLinecap="round" />
          <circle cx="130" cy="164" r="5.5" fill="#E8CA89" stroke="#B69047" strokeWidth="1.2" />
        </g>
      ) : (
        /* 2027 Exclusive: Mist-Blue Pleated Sailor Collar + Pearl Star Brooch */
        <g>
          <path
            d="M84 156 Q130 176 176 156 L168 177 Q130 189 92 177 Z"
            fill="#C7D7E8"
            stroke="#A5BBD3"
            strokeWidth="1.5"
          />
          <path d="M95 171 Q130 181 165 171" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
          {/* Pearl cluster & tiny star brooch */}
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
        /* 2026 Gold-sealed cream letter */
        <g transform="translate(166 178) rotate(12)">
          <rect x="0" y="0" width="32" height="22" rx="4" fill="#FFFDF8" stroke="#D5B26B" strokeWidth="1.8" />
          <path d="M2 3 L16 13 L30 3" stroke="#D5B26B" strokeWidth="1.5" fill="none" />
          <circle cx="16" cy="12" r="3.2" fill="#C9646F" />
        </g>
      ) : (
        /* 2027 Pearl crescent cloud charm */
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
      <ellipse cx="130" cy="118" rx="56" ry="48" fill={fur} />
      {/* Snout */}
      <ellipse cx="130" cy="130" rx="22" ry="16" fill={snout} />
      <ellipse cx="130" cy="123.5" rx="6.5" ry="4.5" fill="#3B2D26" />
      <path
        d="M122 132 Q126 136.5 130 132 Q134 136.5 138 132"
        stroke="#3B2D26"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Eyes */}
      <circle cx="107" cy="116" r="5.2" fill="#2A211C" />
      <circle cx="105.4" cy="114.2" r="1.7" fill="#FFFFFF" />
      <circle cx="153" cy="116" r="5.2" fill="#2A211C" />
      <circle cx="151.4" cy="114.2" r="1.7" fill="#FFFFFF" />
      {/* Soft blush */}
      <ellipse cx="94" cy="127" rx="8.5" ry="4.8" fill={is2026 ? '#EB9EA3' : '#F2A9C0'} opacity="0.58" />
      <ellipse cx="166" cy="127" rx="8.5" ry="4.8" fill={is2026 ? '#EB9EA3' : '#F2A9C0'} opacity="0.58" />

      {/* Exclusive Annual Headwear */}
      {is2026 ? (
        /* 2026 Exclusive: Tailored Midnight-Navy Velvet Beret with Gold "26" Pin */
        <g>
          <path
            d="M78 86 C74 58, 120 44, 166 54 C192 60, 198 76, 180 86 C152 78, 108 78, 78 86 Z"
            fill="#1E2B42"
          />
          <path d="M129 48 C131 41, 136 40, 138 45" stroke="#1E2B42" strokeWidth="4" strokeLinecap="round" />
          <path d="M84 85 Q130 76 176 85" stroke="#D5B26B" strokeWidth="2.5" fill="none" />
          {/* Tiny Gold "26" Emblem */}
          <circle cx="157" cy="69" r="10.5" fill="#D5B26B" stroke="#F8E7BA" strokeWidth="1.2" />
          <text
            x="157"
            y="72.8"
            textAnchor="middle"
            fill="#1E2B42"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            26
          </text>
        </g>
      ) : (
        /* 2027 Exclusive: Dusty-Rose Pearl-Trimmed Beret with Silver-Gold "27" Pin */
        <g>
          <path
            d="M78 86 C76 58, 122 44, 166 54 C192 60, 196 76, 180 86 C152 78, 108 78, 78 86 Z"
            fill="#C98A9B"
          />
          <circle cx="132" cy="46" r="4.5" fill="#FAF7FA" stroke="#B68090" strokeWidth="1" />
          {/* Delicate pearl trim along hat band */}
          {[96, 109, 122, 135, 148, 161].map((px) => (
            <circle key={px} cx={px} cy={80.5} r="2.2" fill="#FFFDFD" />
          ))}
          {/* Tiny Silver-Pearl "27" Emblem */}
          <circle cx="157" cy="68" r="10.5" fill="#F6F8FC" stroke="#AEBACB" strokeWidth="1.4" />
          <text
            x="157"
            y="71.8"
            textAnchor="middle"
            fill="#4B5668"
            fontSize="9.5"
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
 * Pure solid-white minimalist horizontal canvas carry bag (~50cm x 25cm)
 * with completely blank white fabric surface (no print on the bag itself).
 * Features a D-ring & clasp mounted at the BASE OF THE RIGHT CARRY HANDLE (away from the zipper)
 * holding:
 *   1. A large statement annual c16.29 Bear keychain/bag charm (2026 or 2027 Edition)
 *   2. A matching minimalist `c16.29` enamel charm tag hanging beside the bear.
 */
export const CanvasBagMockup = forwardRef<SVGSVGElement, CanvasBagMockupProps>(
  function CanvasBagMockup(
    { editionYear = '2026', size = 320, showDimensions = false, className = '' },
    ref,
  ) {
    const is2026 = editionYear === '2026';
    const height = Math.round(size * (290 / 440));
    const charmSize = Math.round(size * 0.31);
    const metalMain = is2026 ? '#CFA65B' : '#B4BCC9';
    const metalDark = is2026 ? '#A6803B' : '#8A93A2';
    const tagBg = is2026 ? '#1E2B42' : '#C98A9B';
    const tagText = '#FFFFFF';

    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`}>
        <div className="relative" style={{ width: size, height }}>
          <svg
            viewBox="0 0 440 290"
            className="h-full w-full drop-shadow-[0_14px_26px_rgba(36,33,31,0.12)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="pureWhiteBagBody" x1="220" y1="56" x2="220" y2="262" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="68%" stopColor="#FDFDFD" />
                <stop offset="100%" stopColor="#F3F3F1" />
              </linearGradient>
              <linearGradient id="pureWhiteSideL" x1="20" y1="158" x2="54" y2="158" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#D8D8D4" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="pureWhiteSideR" x1="420" y1="158" x2="386" y2="158" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#D8D8D4" stopOpacity="0.30" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Back subtle white carry handle */}
            <path
              d="M148 58 C148 20, 292 20, 292 58"
              stroke="#E6E6E2"
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />

            {/* Front pure-white cotton webbing handle */}
            <path
              d="M158 60 C158 25, 282 25, 282 60"
              stroke="#FFFFFF"
              strokeWidth="13"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M158 60 C158 25, 282 25, 282 60"
              stroke="#DFDFDB"
              strokeWidth="1.2"
              fill="none"
            />

            {/* Sleek concealed top zipper (pull tucked neatly at FAR LEFT — away from handle charm) */}
            <rect x="30" y="50" width="380" height="9" rx="4.5" fill="#F0F0EC" stroke="#E2E2DE" strokeWidth="0.9" />
            <line x1="36" y1="54.5" x2="404" y2="54.5" stroke="#D2D2CD" strokeWidth="1.2" strokeDasharray="2 2" />
            <rect x="28" y="51.5" width="9" height="6" rx="1.8" fill="#C9C9C4" />
            <rect x="17" y="53" width="12" height="3.6" rx="1.8" fill="#DCDCD8" stroke="#BDBDB8" strokeWidth="0.7" />

            {/* Pure solid-white horizontal canvas body: 400 x 204 (~50cm x 25cm, completely blank front) */}
            <rect
              x="20"
              y="56"
              width="400"
              height="204"
              rx="22"
              fill="url(#pureWhiteBagBody)"
              stroke="#E4E4DF"
              strokeWidth="1.8"
            />

            {/* Soft cotton drape shading at edges */}
            <rect x="20" y="56" width="36" height="204" rx="20" fill="url(#pureWhiteSideL)" />
            <rect x="384" y="56" width="36" height="204" rx="20" fill="url(#pureWhiteSideR)" />

            {/* Subtle bottom gusset shadow */}
            <path
              d="M30 240 Q220 248 410 240"
              stroke="#E2E2DD"
              strokeWidth="1.2"
              fill="none"
              opacity="0.8"
            />

            {/* Clean minimalist tone-on-tone white perimeter stitch */}
            <rect
              x="29"
              y="65"
              width="382"
              height="186"
              rx="15"
              stroke="#EAEAE6"
              strokeWidth="1.1"
              strokeDasharray="3 3"
              fill="none"
            />

            {/* Left carry handle stitched anchor tab */}
            <rect x="150" y="56" width="17" height="19" rx="3" fill="#FFFFFF" stroke="#E2E2DD" strokeWidth="1.1" />
            <path d="M153.5 60 L163.5 71 M163.5 60 L153.5 71" stroke="#E6E6E1" strokeWidth="0.9" />

            {/* Right carry handle stitched anchor tab + D-RING / CLASP (away from zipper!) */}
            <rect x="273" y="56" width="17" height="19" rx="3" fill="#FFFFFF" stroke="#E2E2DD" strokeWidth="1.1" />
            <path d="M276.5 60 L286.5 71 M286.5 60 L276.5 71" stroke="#E6E6E1" strokeWidth="0.9" />

            {/* White leatherette loop holding the D-ring right at the base of the handle */}
            <rect x="277" y="72" width="9" height="11" rx="2" fill="#FAFAFA" stroke="#D8D8D2" strokeWidth="1" />
            {/* Metallic D-ring */}
            <path
              d="M274 82 H289 C291 92, 272 92, 274 82 Z"
              fill="none"
              stroke={metalMain}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <circle cx="281.5" cy="91.5" r="3.4" fill="none" stroke={metalDark} strokeWidth="2.1" />

            {/* Swivel clasp link extending down to the large Bear charm */}
            <path
              d="M281.5 94 L288 106"
              stroke={metalMain}
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Secondary jump ring + minimalist `c16.29` vertical enamel charm tag hanging beside the bear */}
            <g transform="translate(263 92) rotate(13)">
              <circle cx="0" cy="0" r="3" fill="none" stroke={metalDark} strokeWidth="1.8" />
              <line x1="0" y1="3" x2="0" y2="11" stroke={metalMain} strokeWidth="2.1" strokeLinecap="round" />
              {/* Drop shadow on pure white bag */}
              <rect x="-11" y="12" width="24" height="58" rx="9" fill="#000000" opacity="0.07" />
              {/* Minimalist enamel `c16.29` charm tag */}
              <rect
                x="-12"
                y="10"
                width="24"
                height="58"
                rx="9"
                fill={tagBg}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <circle cx="0" cy="16.5" r="2.1" fill={metalMain} />
              <text
                x="0"
                y="43"
                textAnchor="middle"
                fill={tagText}
                fontSize="6.6"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
                letterSpacing="0.4"
                transform="rotate(-90 0 43)"
              >
                c16.29
              </text>
            </g>

            {/* Subtle grounded shadow cast by the large hanging Bear charm onto the pure white bag */}
            <ellipse cx="298" cy="186" rx="44" ry="48" fill="#1F1D1B" opacity="0.06" />
          </svg>

          {/* Large Statement Annual c16.29 Bear Bag Charm hanging from the RIGHT HANDLE BASE D-ring */}
          <div
            className="pointer-events-none absolute origin-top -rotate-[5deg]"
            style={{
              left: '51.5%',
              top: '33%',
              filter: 'drop-shadow(0 8px 14px rgba(36, 33, 31, 0.16))',
            }}
          >
            <AnnualEditionBearCharmSvg
              ref={ref}
              year={editionYear}
              width={charmSize}
              height={Math.round(charmSize * (280 / 260))}
            />
          </div>
        </div>

        {showDimensions && (
          <div className="mt-1 flex items-center gap-2 text-[10px] font-mono tabular-nums opacity-65">
            <span>50 × 25 cm</span>
            <span>·</span>
            <span>Pure White Canvas</span>
            <span>·</span>
            <span>รุ่นปี {editionYear}</span>
          </div>
        )}
      </div>
    );
  },
);
