import { forwardRef, useId, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import {
  buildDefaultLayoutFromCharmsMap,
  clampCharmPoint,
  FRAME_SAFE_ZONE,
  isCharmOverlappingSafeZone,
  MAX_FRAME_CHARMS,
} from '../data/handmadeFrame';
import type { FrameCharmId, FrameCharmsMap, FramePlacedCharm, FrameStyle } from '../types';

interface HandmadeFrameMockupProps {
  frameStyle?: FrameStyle;
  frameCharms?: FrameCharmsMap;
  frameCharmLayout?: FramePlacedCharm[];
  frameInitial?: string;
  pinCode?: string;
  size?: number; // rendered width in px
  showSpecLabel?: boolean;
  showSafeZoneGuide?: boolean;
  showPlacementNumbers?: boolean;
  previewDefaultCharms?: boolean;
  interactiveDrag?: boolean;
  selectedCharmId?: string | null;
  onSelectCharm?: (id: string | null) => void;
  onMoveCharm?: (id: string, x: number, y: number) => void;
  className?: string;
}

const DEFAULT_SHOWCASE_CHARMS: FrameCharmsMap = {
  ribbon_bow: 1,
  bear_charm: 1,
  pearl_heart: 1,
};

function CharmGraphic({
  type,
  initialText,
}: {
  type: FrameCharmId;
  initialText: string;
}) {
  switch (type) {
    case 'ribbon_bow':
      return (
        <g filter="drop-shadow(0 2px 3px rgba(36,33,31,0.18))">
          <path
            d="M-3 3 L-11 16 L-5 14 L-1 6 Z"
            fill="#E38FA3"
            stroke="#C97086"
            strokeWidth="0.9"
          />
          <path
            d="M3 3 L11 16 L5 14 L1 6 Z"
            fill="#E38FA3"
            stroke="#C97086"
            strokeWidth="0.9"
          />
          <path
            d="M-1 0 C-9 -10, -17 -5, -14 3 C-12 7, -4 5, -1 1 Z"
            fill="#F4B2C2"
            stroke="#C97086"
            strokeWidth="1"
          />
          <path
            d="M1 0 C9 -10, 17 -5, 14 3 C12 7, 4 5, 1 1 Z"
            fill="#F4B2C2"
            stroke="#C97086"
            strokeWidth="1"
          />
          <circle cx="0" cy="0.5" r="3.4" fill="#F9DCE3" stroke="#C97086" strokeWidth="1" />
        </g>
      );

    case 'bear_charm':
      return (
        <g filter="drop-shadow(0 2px 3px rgba(36,33,31,0.2))">
          <circle cx="0" cy="0" r="14" fill="#FFFFFF" fillOpacity="0.92" stroke="#E2D7CA" strokeWidth="1.1" />
          <circle cx="-7.5" cy="-7" r="4" fill="#B68A67" />
          <circle cx="-7.5" cy="-7" r="2" fill="#E9C6B4" />
          <circle cx="7.5" cy="-7" r="4" fill="#B68A67" />
          <circle cx="7.5" cy="-7" r="2" fill="#E9C6B4" />
          <ellipse cx="0" cy="1" rx="10" ry="8.5" fill="#B68A67" />
          <ellipse cx="0" cy="3.2" rx="4.5" ry="3.3" fill="#FBF5EC" />
          <circle cx="-3.6" cy="-0.4" r="1.15" fill="#2A211C" />
          <circle cx="3.6" cy="-0.4" r="1.15" fill="#2A211C" />
          <ellipse cx="0" cy="2.1" rx="1.5" ry="1" fill="#3B2B23" />
          <circle cx="-5.8" cy="2.4" r="1.6" fill="#EE9AA9" fillOpacity="0.8" />
          <circle cx="5.8" cy="2.4" r="1.6" fill="#EE9AA9" fillOpacity="0.8" />
        </g>
      );

    case 'pearl_heart':
      return (
        <g filter="drop-shadow(0 2px 3px rgba(36,33,31,0.16))">
          <path
            d="M0 10 C0 10 -12 2.2 -12 -4.8 C-12 -8.6 -8.8 -11.4 -5.2 -11.4 C-2.6 -11.4 -0.9 -10 0 -8.2 C0.9 -10 2.6 -11.4 5.2 -11.4 C8.8 -11.4 12 -8.6 12 -4.8 C12 2.2 0 10 0 10 Z"
            fill="#F9F2EE"
            stroke="#DFC8C2"
            strokeWidth="1.2"
          />
          <path
            d="M0 6.5 C0 6.5 -8 1 -8 -4 C-8 -6.3 -6.2 -8 -4 -8 C-2.2 -8 -0.8 -7 0 -5.6 C0.8 -7 2.2 -8 4 -8 C6.2 -8 8 -6.3 8 -4 C8 1 0 6.5 0 6.5 Z"
            fill="#F3B8C4"
          />
          <circle cx="-4.2" cy="-5" r="1.5" fill="#FFFFFF" fillOpacity="0.85" />
        </g>
      );

    case 'dried_flower':
      return (
        <g filter="drop-shadow(0 2px 3px rgba(36,33,31,0.16))">
          <path d="M0 3 L-2 15" stroke="#859A7B" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M-1 10 C-6 8, -7 12, -1 12 Z" fill="#9BB18F" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-6.8"
              rx="3.3"
              ry="5.5"
              transform={`rotate(${deg})`}
              fill="#FAF3E6"
              stroke="#E2D1B7"
              strokeWidth="0.9"
            />
          ))}
          <circle cx="0" cy="0" r="3.8" fill="#E3B962" stroke="#C5983E" strokeWidth="0.8" />
        </g>
      );

    case 'sparkle_star':
      return (
        <g filter="drop-shadow(0 2px 3px rgba(36,33,31,0.18))">
          <path
            d="M0 -13 L3.1 -3.1 L13 0 L3.1 3.1 L0 13 L-3.1 3.1 L-13 0 L-3.1 -3.1 Z"
            fill="#EAD07D"
            stroke="#BE9841"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M0 -8 L1.8 -1.8 L8 0 L1.8 1.8 L0 8 L-1.8 1.8 L-8 0 L-1.8 -1.8 Z"
            fill="#FFF7D8"
          />
          <circle cx="10" cy="-9" r="2" fill="#F2D785" />
        </g>
      );

    case 'letter_initial':
      return (
        <g filter="drop-shadow(0 2px 3px rgba(36,33,31,0.2))">
          <rect
            x="-11"
            y="-11"
            width="22"
            height="22"
            rx="6"
            fill="#FFFDF9"
            stroke="#CFA968"
            strokeWidth="1.5"
          />
          <rect
            x="-8.5"
            y="-8.5"
            width="17"
            height="17"
            rx="4.2"
            fill="#263447"
          />
          <text
            x="0"
            y="3.8"
            textAnchor="middle"
            fill="#F4DFB2"
            fontFamily="'Cormorant Garamond', Georgia, serif"
            fontSize={initialText.length > 1 ? '9.5' : '12'}
            fontWeight="700"
            letterSpacing="0.4"
          >
            {initialText || 'A'}
          </text>
        </g>
      );
  }
}

export const HandmadeFrameMockup = forwardRef<SVGSVGElement, HandmadeFrameMockupProps>(
  function HandmadeFrameMockup(
    {
      frameStyle = 'clear_minimal',
      frameCharms,
      frameCharmLayout,
      frameInitial = 'A',
      pinCode,
      size = 210,
      showSpecLabel = false,
      showSafeZoneGuide = false,
      showPlacementNumbers = false,
      previewDefaultCharms = false,
      interactiveDrag = false,
      selectedCharmId = null,
      onSelectCharm,
      onMoveCharm,
      className = '',
    },
    ref,
  ) {
    const uid = useId().replace(/:/g, '');
    const svgLocalRef = useRef<SVGSVGElement | null>(null);
    const dragRef = useRef<{
      pointerId: number;
      charmId: string;
      offsetX: number;
      offsetY: number;
    } | null>(null);

    const setRefs = (el: SVGSVGElement | null) => {
      svgLocalRef.current = el;
      if (typeof ref === 'function') {
        ref(el);
      } else if (ref) {
        ref.current = el;
      }
    };

    const isClear = frameStyle === 'clear_minimal';
    const cleanPin = (pinCode ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const displayPin = cleanPin.length === 4 ? cleanPin : '----';
    const cleanInitial = (frameInitial ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 2);

    const resolvedLayout: FramePlacedCharm[] =
      frameCharmLayout && frameCharmLayout.length > 0
        ? frameCharmLayout.slice(0, MAX_FRAME_CHARMS)
        : frameCharmLayout !== undefined
          ? []
          : frameCharms && Object.values(frameCharms).some((v) => (v ?? 0) > 0)
            ? buildDefaultLayoutFromCharmsMap(frameCharms)
            : previewDefaultCharms
              ? buildDefaultLayoutFromCharmsMap(DEFAULT_SHOWCASE_CHARMS)
              : [];

    const hasSafeZoneOverlap =
      showSafeZoneGuide &&
      resolvedLayout.some((c) => isCharmOverlappingSafeZone(c.x, c.y));

    const toSvgCoords = (clientX: number, clientY: number): { x: number; y: number } => {
      const svgEl = svgLocalRef.current;
      if (!svgEl) return { x: 110, y: 146 };
      const ctm = svgEl.getScreenCTM();
      if (ctm) {
        const pt = svgEl.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const transformed = pt.matrixTransform(ctm.inverse());
        return { x: transformed.x, y: transformed.y };
      }
      const rect = svgEl.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * 260,
        y: ((clientY - rect.top) / Math.max(1, rect.height)) * 306,
      };
    };

    const handleCharmPointerDown = (
      e: ReactPointerEvent<SVGGElement>,
      charm: FramePlacedCharm,
    ) => {
      if (!interactiveDrag) return;
      e.stopPropagation();
      e.preventDefault();
      onSelectCharm?.(charm.id);
      const svgPt = toSvgCoords(e.clientX, e.clientY);
      dragRef.current = {
        pointerId: e.pointerId,
        charmId: charm.id,
        offsetX: charm.x - svgPt.x,
        offsetY: charm.y - svgPt.y,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    };

    const handleCharmPointerMove = (e: ReactPointerEvent<SVGGElement>) => {
      if (!interactiveDrag) return;
      const active = dragRef.current;
      if (!active || active.pointerId !== e.pointerId) return;
      e.stopPropagation();
      const svgPt = toSvgCoords(e.clientX, e.clientY);
      const next = clampCharmPoint(svgPt.x + active.offsetX, svgPt.y + active.offsetY);
      onMoveCharm?.(active.charmId, next.x, next.y);
    };

    const handleCharmPointerEnd = (e: ReactPointerEvent<SVGGElement>) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== e.pointerId) return;
      dragRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    };

    const height = Math.round(size * 1.18);

    return (
      <svg
        ref={setRefs}
        viewBox="0 0 260 306"
        width={size}
        height={height}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`select-none ${interactiveDrag ? 'touch-none' : ''} ${className}`}
        onPointerDown={() => {
          if (interactiveDrag) {
            onSelectCharm?.(null);
          }
        }}
      >
        <defs>
          <linearGradient id={`${uid}_glass`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#E9F2FA" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#F5FAFE" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id={`${uid}_sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id={`${uid}_card`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3B312E" />
            <stop offset="100%" stopColor="#26201E" />
          </linearGradient>
        </defs>

        {/* Soft Desk Ground Shadow */}
        <ellipse cx="118" cy="276" rx="74" ry="10" fill="#24211F" fillOpacity="0.11" />

        {/* Gold Ball-Chain Loop at Top Left */}
        <path
          d="M66 56 C55 34, 70 16, 86 22 C100 28, 92 48, 72 56"
          stroke="#C7A054"
          strokeWidth="2.8"
          strokeDasharray="1.5 3.6"
          strokeLinecap="round"
        />
        <circle cx="67" cy="57" r="4" fill="#ECE7DE" stroke="#C7A054" strokeWidth="1.4" />

        {/* Right Side Hanging Mini Tag Chain + QR/PIN Acrylic Tag */}
        <path
          d="M174 64 C194 64, 206 72, 210 88"
          stroke="#C7A054"
          strokeWidth="2.4"
          strokeDasharray="1.5 3.2"
          strokeLinecap="round"
        />
        <g transform="translate(212 86) rotate(7)">
          <rect
            x="-21"
            y="0"
            width="42"
            height="82"
            rx="9"
            fill="#263447"
            stroke="#CFA968"
            strokeWidth="1.5"
            filter="drop-shadow(0 6px 10px rgba(36,33,31,0.18))"
          />
          <circle cx="0" cy="9" r="3" fill="#ECE7DE" stroke="#CFA968" strokeWidth="1.2" />
          <text
            x="0"
            y="24"
            textAnchor="middle"
            fill="#E8C984"
            fontFamily="'JetBrains Mono', ui-monospace, monospace"
            fontSize="7"
            fontWeight="700"
            letterSpacing="0.5"
          >
            c16.29
          </text>
          <rect x="-12" y="30" width="24" height="24" rx="3" fill="#FFFFFF" />
          <rect x="-9" y="33" width="6" height="6" rx="1" stroke="#263447" strokeWidth="1.4" />
          <rect x="-7" y="35" width="2" height="2" fill="#263447" />
          <rect x="3" y="33" width="6" height="6" rx="1" stroke="#263447" strokeWidth="1.4" />
          <rect x="5" y="35" width="2" height="2" fill="#263447" />
          <rect x="-9" y="45" width="6" height="6" rx="1" stroke="#263447" strokeWidth="1.4" />
          <rect x="-7" y="47" width="2" height="2" fill="#263447" />
          <rect x="1" y="42" width="3" height="3" fill="#263447" />
          <rect x="5" y="46" width="4" height="4" fill="#263447" />
          <rect x="-1" y="48" width="4" height="3" fill="#263447" />
          <text
            x="0"
            y="64"
            textAnchor="middle"
            fill="#E8C984"
            fillOpacity="0.72"
            fontFamily="'JetBrains Mono', ui-monospace, monospace"
            fontSize="5"
            fontWeight="600"
            letterSpacing="0.8"
          >
            PIN
          </text>
          <text
            x="0"
            y="74.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="'JetBrains Mono', ui-monospace, monospace"
            fontSize="8"
            fontWeight="700"
            letterSpacing="1"
          >
            {displayPin}
          </text>
        </g>

        {/* Main Card Frame Outer Shell (Clear Minimal vs Cream White) */}
        <g filter="drop-shadow(0 12px 22px rgba(36,33,31,0.14))">
          <rect
            x="40"
            y="48"
            width="140"
            height="196"
            rx="16"
            fill={isClear ? `url(#${uid}_glass)` : '#FBF7EE'}
            stroke={isClear ? '#C9D8E6' : '#E3D8C8'}
            strokeWidth="2.2"
          />

          {/* Bevel Inner Rim */}
          <rect
            x="46"
            y="54"
            width="128"
            height="184"
            rx="12"
            fill={isClear ? 'none' : '#F4ECE0'}
            stroke={isClear ? '#FFFFFF' : '#E8DEC8'}
            strokeWidth="1.2"
            strokeOpacity={isClear ? '0.9' : '1'}
          />

          {/* Cream White Inner Frame Lip */}
          {!isClear && (
            <rect
              x="50"
              y="58"
              width="120"
              height="176"
              rx="10"
              fill="#FFFDF9"
              stroke="#EADFD1"
              strokeWidth="1"
            />
          )}
        </g>

        {/* Top-Right Eyelet Ring for QR Tag */}
        <circle cx="171" cy="64" r="3.8" fill="#ECE7DE" stroke="#C7A054" strokeWidth="1.4" />

        {/* Inner Slot Memory Card Insert (3x4 inch / B8 window) */}
        <rect
          x="56"
          y="64"
          width="108"
          height="164"
          rx="9"
          fill={`url(#${uid}_card)`}
          stroke="#4F4440"
          strokeWidth="1"
        />

        {/* Subtle Inner Card Frame Line */}
        <rect
          x="62"
          y="70"
          width="96"
          height="152"
          rx="6"
          stroke="#D6B26B"
          strokeOpacity="0.32"
          strokeWidth="0.9"
        />

        {/* Mini c16.29 Card Title inside Frame */}
        <text
          x="110"
          y="87"
          textAnchor="middle"
          fill="#FAF7F2"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontSize="11.5"
          fontWeight="600"
          letterSpacing="0.4"
        >
          c16.29 · Memory
        </text>

        {/* Mini Bear Illustration inside the Framed Card */}
        <g transform="translate(110 140) scale(0.54)">
          <circle cx="-40" cy="-42" r="20" fill="#B68A67" />
          <circle cx="-40" cy="-42" r="10" fill="#E9C6B4" />
          <circle cx="40" cy="-42" r="20" fill="#B68A67" />
          <circle cx="40" cy="-42" r="10" fill="#E9C6B4" />
          <ellipse cx="0" cy="40" rx="48" ry="42" fill="#B68A67" />
          <ellipse cx="0" cy="46" rx="28" ry="25" fill="#FBF5EC" opacity="0.92" />
          <path
            d="M0 58 C0 58 -15 47.5 -15 38 C-15 33 -11 29 -6.5 29 C-3.5 29 -1.2 30.8 0 33 C1.2 30.8 3.5 29 6.5 29 C11 29 15 33 15 38 C15 47.5 0 58 0 58 Z"
            fill="#EFA8B8"
          />
          <ellipse cx="0" cy="-14" rx="52" ry="44" fill="#B68A67" />
          <ellipse cx="0" cy="-2" rx="22" ry="15" fill="#FBF5EC" />
          <circle cx="-18" cy="-18" r="5" fill="#2A211C" />
          <circle cx="18" cy="-18" r="5" fill="#2A211C" />
          <circle cx="-16.5" cy="-19.5" r="1.7" fill="#FFFFFF" />
          <circle cx="19.5" cy="-19.5" r="1.7" fill="#FFFFFF" />
          <ellipse cx="0" cy="-6" rx="7" ry="4.8" fill="#3B2B23" />
          <path d="M-7 1 Q0 7 7 1" stroke="#3B2B23" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <circle cx="-27" cy="-4" r="7" fill="#F3A6B4" fillOpacity="0.65" />
          <circle cx="27" cy="-4" r="7" fill="#F3A6B4" fillOpacity="0.65" />
        </g>

        <text
          x="110"
          y="198"
          textAnchor="middle"
          fill="#E8C984"
          fontFamily="'JetBrains Mono', ui-monospace, monospace"
          fontSize="7.2"
          fontWeight="600"
          letterSpacing="1.1"
        >
          {cleanPin.length === 4 ? `NO. ${cleanPin}` : 'HANDMADE DIY'}
        </text>

        {/* Subtle Dashed Inner 3x4 inch (B8) Photo Safe-Zone Guide */}
        {showSafeZoneGuide && (
          <g pointerEvents="none">
            <rect
              x={FRAME_SAFE_ZONE.x}
              y={FRAME_SAFE_ZONE.y}
              width={FRAME_SAFE_ZONE.width}
              height={FRAME_SAFE_ZONE.height}
              rx="6"
              fill={hasSafeZoneOverlap ? '#F59E0B' : '#FFFFFF'}
              fillOpacity={hasSafeZoneOverlap ? '0.09' : '0.03'}
              stroke={hasSafeZoneOverlap ? '#FCD34D' : '#FAF7F2'}
              strokeOpacity={hasSafeZoneOverlap ? '0.9' : '0.68'}
              strokeWidth="1.15"
              strokeDasharray="4 3"
            />
            <text
              x={FRAME_SAFE_ZONE.x + FRAME_SAFE_ZONE.width / 2}
              y={FRAME_SAFE_ZONE.y + FRAME_SAFE_ZONE.height - 6}
              textAnchor="middle"
              fill={hasSafeZoneOverlap ? '#FDE68A' : '#FAF7F2'}
              fillOpacity="0.88"
              fontFamily="'Noto Sans Thai', 'Plus Jakarta Sans', sans-serif"
              fontSize="6.4"
              fontWeight="600"
            >
              พื้นที่โชว์รูปการ์ด 3x4 นิ้ว
            </text>
          </g>
        )}

        {/* Acrylic Gloss Diagonal Sheen */}
        <path
          d="M52 54 L112 54 L52 148 Z"
          fill={`url(#${uid}_sheen)`}
          pointerEvents="none"
        />

        {/* Selected DIY Charms (Freely Positioned or Default Border Anchors) */}
        {resolvedLayout.map((charm, idx) => {
          const isSelected = interactiveDrag && selectedCharmId === charm.id;
          return (
            <g
              key={charm.id}
              transform={`translate(${charm.x} ${charm.y}) rotate(${charm.rot ?? 0})${isSelected ? ' scale(1.08)' : ''}`}
              style={interactiveDrag ? { cursor: 'grab', touchAction: 'none' } : undefined}
              onPointerDown={(e) => handleCharmPointerDown(e, charm)}
              onPointerMove={handleCharmPointerMove}
              onPointerUp={handleCharmPointerEnd}
              onPointerCancel={handleCharmPointerEnd}
            >
              {/* Invisible generous hit target for smooth touch & mouse dragging */}
              {interactiveDrag && <circle cx="0" cy="0" r="21" fill="transparent" />}

              {/* Active Selection Ring */}
              {isSelected && (
                <circle
                  cx="0"
                  cy="0"
                  r="18"
                  fill="#FBF7EE"
                  fillOpacity="0.28"
                  stroke="#C97086"
                  strokeWidth="1.5"
                  strokeDasharray="3 2.4"
                />
              )}

              <CharmGraphic type={charm.type} initialText={cleanInitial || 'A'} />

              {/* Craftsman Placement Index Badge (#1..#6) for Admin Fulfillment Blueprint */}
              {showPlacementNumbers && (
                <g transform="translate(11 -11)" pointerEvents="none">
                  <circle cx="0" cy="0" r="6.8" fill="#24211F" stroke="#FFFFFF" strokeWidth="1.1" />
                  <text
                    x="0"
                    y="2.4"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="'JetBrains Mono', ui-monospace, monospace"
                    fontSize="7"
                    fontWeight="700"
                  >
                    {idx + 1}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Optional Bottom Caption Spec Label */}
        {showSpecLabel && (
          <text
            x="130"
            y="296"
            textAnchor="middle"
            fill="#6E6761"
            fontFamily="'JetBrains Mono', ui-monospace, monospace"
            fontSize="9.5"
            fontWeight="600"
            letterSpacing="0.8"
          >
            {isClear ? 'CLEAR MINIMAL FRAME' : 'CREAM WHITE FRAME'} · DIY ({resolvedLayout.length}/6)
          </text>
        )}
      </svg>
    );
  },
);
