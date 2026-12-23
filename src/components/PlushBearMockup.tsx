import { forwardRef } from 'react';
import type { BagEditionYear } from '../types';

interface PlushBearMockupProps {
  editionYear?: BagEditionYear;
  pinCode?: string;
  size?: number; // rendered width in px
  showSpecLabel?: boolean;
  className?: string;
}

/**
 * Cozy studio illustration of the c16.29 Collector's Plush Bear (22 cm)
 * wearing the shop's exclusive Annual Edition outfit (2026 or 2027 — not in standard wardrobe),
 * featuring an embroidered pink belly heart and a sleek `c16.29` satin neck ribbon hang tag
 * displaying a live QR Code + 4-digit PIN preview.
 */
export const PlushBearMockup = forwardRef<SVGSVGElement, PlushBearMockupProps>(
  function PlushBearMockup(
    { editionYear = '2026', pinCode, size = 200, showSpecLabel = false, className = '' },
    ref,
  ) {
    const is2026 = editionYear === '2026';
    const cleanPin = (pinCode ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const displayPin = cleanPin.length === 4 ? cleanPin : '----';

    // Warm plush palette
    const fur = is2026 ? '#B88D6B' : '#C69D7C';
    const furShadow = is2026 ? '#9C7252' : '#AB8262';
    const furHighlight = is2026 ? '#CEAA8B' : '#D9B699';
    const bellyCream = '#FBF4EA';
    const earInner = is2026 ? '#E9C9B6' : '#F3D1D7';
    const heartCol = is2026 ? '#E89AA6' : '#E9A7BE';
    const heartStitch = is2026 ? '#F6CBD2' : '#F8D4E0';

    // Ribbon & Hang Tag palette
    const ribbonCol = is2026 ? '#1E2B42' : '#B57286';
    const ribbonTrim = is2026 ? '#D5B26B' : '#F3DCE4';
    const hardware = is2026 ? '#D5B26B' : '#B9C3D1';
    const tagBg = is2026 ? '#263447' : '#43383F';
    const tagAccent = is2026 ? '#E8C984' : '#F3C7D5';

    const height = Math.round(size * (300 / 280));

    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`}>
        <svg
          ref={ref}
          viewBox="0 0 280 300"
          width={size}
          height={height}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_14px_24px_rgba(36,33,31,0.14)]"
        >
          <defs>
            <radialGradient id={`plushBody_${editionYear}`} cx="45%" cy="38%" r="65%">
              <stop offset="0%" stopColor={furHighlight} />
              <stop offset="65%" stopColor={fur} />
              <stop offset="100%" stopColor={furShadow} />
            </radialGradient>
            <radialGradient id={`plushHead_${editionYear}`} cx="42%" cy="34%" r="68%">
              <stop offset="0%" stopColor={furHighlight} />
              <stop offset="62%" stopColor={fur} />
              <stop offset="100%" stopColor={furShadow} />
            </radialGradient>
          </defs>

          {/* Soft studio ground shadow */}
          <ellipse cx="140" cy="274" rx="84" ry="12" fill="#24211F" fillOpacity="0.11" />

          {/* Plush Ears (chubby rounded silhouette) */}
          <circle cx="80" cy="88" r="27" fill={`url(#plushHead_${editionYear})`} stroke={furShadow} strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="80" cy="88" r="13.5" fill={earInner} />
          <circle cx="200" cy="88" r="27" fill={`url(#plushHead_${editionYear})`} stroke={furShadow} strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="200" cy="88" r="13.5" fill={earInner} />

          {/* Plush Seated Feet */}
          <ellipse cx="98" cy="248" rx="28" ry="20" transform="rotate(-14 98 248)" fill={furShadow} />
          <ellipse cx="98" cy="246" rx="25" ry="17" transform="rotate(-14 98 246)" fill={fur} />
          <ellipse cx="96" cy="247" rx="14" ry="9" transform="rotate(-14 96 247)" fill={earInner} opacity="0.88" />
          <circle cx="88" cy="236" r="2.6" fill={earInner} opacity="0.85" />
          <circle cx="95" cy="234" r="2.6" fill={earInner} opacity="0.85" />
          <circle cx="102" cy="236" r="2.6" fill={earInner} opacity="0.85" />

          <ellipse cx="182" cy="248" rx="28" ry="20" transform="rotate(14 182 248)" fill={furShadow} />
          <ellipse cx="182" cy="246" rx="25" ry="17" transform="rotate(14 182 246)" fill={fur} />
          <ellipse cx="184" cy="247" rx="14" ry="9" transform="rotate(14 184 247)" fill={earInner} opacity="0.88" />
          <circle cx="178" cy="236" r="2.6" fill={earInner} opacity="0.85" />
          <circle cx="185" cy="234" r="2.6" fill={earInner} opacity="0.85" />
          <circle cx="192" cy="236" r="2.6" fill={earInner} opacity="0.85" />

          {/* Plush Chubby Torso */}
          <ellipse
            cx="140"
            cy="202"
            rx="64"
            ry="56"
            fill={`url(#plushBody_${editionYear})`}
            stroke={furShadow}
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          {/* Cream Plush Belly Patch */}
          <ellipse cx="140" cy="210" rx="40" ry="35" fill={bellyCream} opacity="0.95" />

          {/* Signature Embroidered Pink Belly Heart */}
          <path
            d="M140 229 C140 229 117 214.5 117 200.5 C117 193 123 187.5 130.2 187.5 C134.8 187.5 138.2 189.8 140 193 C141.8 189.8 145.2 187.5 149.8 187.5 C157 187.5 163 193 163 200.5 C163 214.5 140 229 140 229 Z"
            fill={heartCol}
          />
          <path
            d="M140 225.5 C140 225.5 120.5 213 120.5 200.5 C120.5 194.8 125 190.8 130.2 190.8 C134.4 190.8 137.8 193.2 140 196.6 C142.2 193.2 145.6 190.8 149.8 190.8 C155 190.8 159.5 194.8 159.5 200.5 C159.5 213 140 225.5 140 225.5 Z"
            stroke={heartStitch}
            strokeWidth="1.3"
            strokeDasharray="2.5 2"
            fill="none"
          />

          {/* Soft Plush Arms */}
          <ellipse cx="78" cy="194" rx="18" ry="30" transform="rotate(22 78 194)" fill={fur} stroke={furShadow} strokeWidth="1.2" strokeDasharray="3 2.5" />
          <ellipse cx="202" cy="194" rx="18" ry="30" transform="rotate(-22 202 194)" fill={fur} stroke={furShadow} strokeWidth="1.2" strokeDasharray="3 2.5" />

          {/* Exclusive Annual Outfit Collar */}
          {is2026 ? (
            /* 2026 Exclusive: Cream Cable-Knit Turtleneck + Champagne Satin Ribbon Bow */
            <g>
              <rect x="98" y="156" width="84" height="19" rx="9.5" fill="#F8F2E7" stroke="#DFD4C2" strokeWidth="1.6" />
              <line x1="116" y1="159" x2="116" y2="172" stroke="#E5DAC8" strokeWidth="1.5" />
              <line x1="132" y1="159" x2="132" y2="172" stroke="#E5DAC8" strokeWidth="1.5" />
              <line x1="148" y1="159" x2="148" y2="172" stroke="#E5DAC8" strokeWidth="1.5" />
              <line x1="164" y1="159" x2="164" y2="172" stroke="#E5DAC8" strokeWidth="1.5" />
              {/* Champagne-gold satin bow centered cleanly above belly heart */}
              <path d="M140 174 L118 165 C113 173 116 181 124 181 Z" fill="#D5B26B" />
              <path d="M140 174 L162 165 C167 173 164 181 156 181 Z" fill="#D5B26B" />
              <circle cx="140" cy="174" r="5.8" fill="#E8CA89" stroke="#B69047" strokeWidth="1.2" />
            </g>
          ) : (
            /* 2027 Exclusive: Mist-Blue Pleated Sailor Collar + Pearl Cluster Brooch */
            <g>
              <path
                d="M88 164 Q140 186 192 164 L183 187 Q140 200 97 187 Z"
                fill="#C7D7E8"
                stroke="#A5BBD3"
                strokeWidth="1.6"
              />
              <path d="M100 181 Q140 192 180 181" stroke="#FFFFFF" strokeWidth="2.4" fill="none" />
              <circle cx="140" cy="177" r="6.2" fill="#FAFBFD" stroke="#B9C4D2" strokeWidth="1.3" />
              <circle cx="131.5" cy="176" r="3.2" fill="#F2E4EA" />
              <circle cx="148.5" cy="176" r="3.2" fill="#F2E4EA" />
            </g>
          )}

          {/* Sleek c16.29 Neck Ribbon + Hang Tag (QR Code & 4-Digit PIN preview) draped to right side */}
          <g>
            {/* Satin neck ribbon wrapping neatly around the bear's collar */}
            <path
              d="M93 164 Q140 182 187 164"
              stroke={ribbonCol}
              strokeWidth="6.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M95 164 Q140 182 185 164"
              stroke={ribbonTrim}
              strokeWidth="1.4"
              strokeDasharray="2 3"
              fill="none"
            />
            {/* Ribbon drop tail + gold/silver grommet ring */}
            <path d="M174 169 L196 186" stroke={ribbonCol} strokeWidth="5.2" strokeLinecap="round" />
            <circle cx="198" cy="188" r="4.2" fill="none" stroke={hardware} strokeWidth="2" />

            {/* Sleek vertical c16.29 Neck Hang Tag */}
            <g transform="translate(211 190) rotate(-6)">
              <rect
                x="-24"
                y="0"
                width="48"
                height="86"
                rx="10"
                fill={tagBg}
                stroke={hardware}
                strokeWidth="1.6"
                filter="drop-shadow(0 6px 10px rgba(36,33,31,0.20))"
              />
              {/* Ribbon eyelet */}
              <circle cx="0" cy="9" r="3.2" fill="#ECE7DE" stroke={hardware} strokeWidth="1.3" />
              {/* Brand mark */}
              <text
                x="0"
                y="24"
                textAnchor="middle"
                fill={tagAccent}
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
                fontSize="7.4"
                fontWeight="700"
                letterSpacing="0.5"
              >
                c16.29
              </text>

              {/* Mini crisp QR code card */}
              <rect x="-14" y="30" width="28" height="28" rx="3.5" fill="#FFFFFF" />
              <rect x="-11" y="33" width="7.2" height="7.2" rx="1" fill={tagBg} />
              <rect x="-9.3" y="34.7" width="3.8" height="3.8" fill="#FFFFFF" />
              <rect x="-8.3" y="35.7" width="1.8" height="1.8" fill={tagBg} />

              <rect x="3.8" y="33" width="7.2" height="7.2" rx="1" fill={tagBg} />
              <rect x="5.5" y="34.7" width="3.8" height="3.8" fill="#FFFFFF" />
              <rect x="6.5" y="35.7" width="1.8" height="1.8" fill={tagBg} />

              <rect x="-11" y="47.8" width="7.2" height="7.2" rx="1" fill={tagBg} />
              <rect x="-9.3" y="49.5" width="3.8" height="3.8" fill="#FFFFFF" />
              <rect x="-8.3" y="50.5" width="1.8" height="1.8" fill={tagBg} />

              {/* QR center dots */}
              <rect x="-1.2" y="34.5" width="2.4" height="2.4" fill={tagBg} />
              <rect x="-1.2" y="39" width="2.4" height="2.4" fill={tagBg} />
              <rect x="-9" y="43" width="2.6" height="2.6" fill={tagBg} />
              <rect x="-4" y="43" width="2.6" height="2.6" fill={tagBg} />
              <rect x="1.5" y="43" width="2.6" height="2.6" fill={tagBg} />
              <rect x="7" y="43" width="2.6" height="2.6" fill={tagBg} />
              <rect x="-1" y="48.5" width="2.6" height="2.6" fill={tagBg} />
              <rect x="3.5" y="48.5" width="2.6" height="2.6" fill={tagBg} />
              <rect x="7.8" y="48.5" width="2.6" height="2.6" fill={tagBg} />
              <rect x="1" y="52.5" width="2.6" height="2.6" fill={tagBg} />
              <rect x="6" y="52.5" width="2.6" height="2.6" fill={tagBg} />

              {/* Live 4-digit PIN preview */}
              <text
                x="0"
                y="68"
                textAnchor="middle"
                fill="#FFFFFF"
                fillOpacity="0.7"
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
                fontSize="8.6"
                fontWeight="700"
                letterSpacing="1.1"
              >
                {displayPin}
              </text>
            </g>
          </g>

          {/* Exclusive Annual Mini Plush Prop on left paw */}
          {is2026 ? (
            /* 2026 Gold-sealed felt love letter */
            <g transform="translate(52 178) rotate(-14)">
              <rect x="0" y="0" width="34" height="24" rx="4.5" fill="#FFFDF8" stroke="#D5B26B" strokeWidth="1.8" />
              <path d="M2.5 3.5 L17 14 L31.5 3.5" stroke="#D5B26B" strokeWidth="1.5" fill="none" />
              <circle cx="17" cy="12.5" r="3.4" fill="#C9646F" />
            </g>
          ) : (
            /* 2027 Pearl crescent plush cloud */
            <g transform="translate(50 176) rotate(8)">
              <path
                d="M12 24 H30 C35.5 24 38.5 20 38.5 15.8 C38.5 12 35.8 8.8 32 8.2 C30.6 3.5 26.4 0 21.2 0 C15.2 0 10.4 4.8 10.4 10.6 C6.4 11.2 3.5 14.5 3.5 18.4 C3.5 21.6 6.8 24 12 24 Z"
                fill="#F4F7FB"
                stroke="#B4C6DA"
                strokeWidth="1.6"
              />
              <circle cx="21" cy="13" r="2.5" fill="#E8A9BD" />
            </g>
          )}

          {/* Plush Head */}
          <ellipse
            cx="140"
            cy="118"
            rx="62"
            ry="54"
            fill={`url(#plushHead_${editionYear})`}
            stroke={furShadow}
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />

          {/* Soft Plush Snout & Stitched Smile */}
          <ellipse cx="140" cy="131" rx="25" ry="18" fill={bellyCream} />
          <ellipse cx="140" cy="124" rx="7.2" ry="5" fill="#3B2D26" />
          <path
            d="M131.5 133.5 Q135.8 138.2 140 133.5 Q144.2 138.2 148.5 133.5"
            stroke="#3B2D26"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />

          {/* Shiny Glass Button Eyes */}
          <circle cx="114" cy="115" r="5.8" fill="#2A211C" />
          <circle cx="112.2" cy="113" r="1.9" fill="#FFFFFF" />
          <circle cx="166" cy="115" r="5.8" fill="#2A211C" />
          <circle cx="164.2" cy="113" r="1.9" fill="#FFFFFF" />

          {/* Rosy Airbrushed Cheeks */}
          <ellipse cx="99" cy="128" rx="9.5" ry="5.4" fill={is2026 ? '#EB9EA3' : '#F2A9C0'} opacity="0.6" />
          <ellipse cx="181" cy="128" rx="9.5" ry="5.4" fill={is2026 ? '#EB9EA3' : '#F2A9C0'} opacity="0.6" />

          {/* Exclusive Annual Plush Headwear */}
          {is2026 ? (
            /* 2026 Exclusive: Tailored Midnight-Navy Velvet Beret with Gold "26" Pin */
            <g>
              <path
                d="M82 82 C78 52, 128 36, 180 48 C208 55, 214 72, 194 82 C164 73, 116 73, 82 82 Z"
                fill="#1E2B42"
              />
              <path d="M139 40 C141 32, 146 31, 148 36" stroke="#1E2B42" strokeWidth="4.4" strokeLinecap="round" />
              <path d="M88 81 Q140 71 190 81" stroke="#D5B26B" strokeWidth="2.8" fill="none" />
              <circle cx="170" cy="64" r="11.5" fill="#D5B26B" stroke="#F8E7BA" strokeWidth="1.3" />
              <text
                x="170"
                y="68"
                textAnchor="middle"
                fill="#1E2B42"
                fontSize="10.2"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                26
              </text>
            </g>
          ) : (
            /* 2027 Exclusive: Dusty-Rose Pearl-Trimmed Beret with Silver-Pearl "27" Pin */
            <g>
              <path
                d="M82 82 C80 52, 130 36, 180 48 C208 55, 212 72, 194 82 C164 73, 116 73, 82 82 Z"
                fill="#C98A9B"
              />
              <circle cx="142" cy="38" r="5" fill="#FAF7FA" stroke="#B68090" strokeWidth="1" />
              {[102, 116, 130, 144, 158, 172].map((px) => (
                <circle key={px} cx={px} cy={76} r="2.4" fill="#FFFDFD" />
              ))}
              <circle cx="170" cy="63" r="11.5" fill="#F6F8FC" stroke="#AEBACB" strokeWidth="1.4" />
              <text
                x="170"
                y="67"
                textAnchor="middle"
                fill="#4B5668"
                fontSize="10.2"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                27
              </text>
            </g>
          )}
        </svg>

        {showSpecLabel && (
          <div className="mt-1 flex items-center gap-2 text-[10px] font-mono tabular-nums opacity-65">
            <span>22 cm Plush</span>
            <span>·</span>
            <span>รุ่นปี {editionYear}</span>
            {cleanPin.length === 4 && (
              <>
                <span>·</span>
                <span>PIN {cleanPin}</span>
              </>
            )}
          </div>
        )}
      </div>
    );
  },
);
