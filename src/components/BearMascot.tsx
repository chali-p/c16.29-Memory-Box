import { forwardRef } from 'react';
import type { BearOutfitSelection, FestivalConfig } from '../types';

interface BearMascotProps {
  festival: FestivalConfig;
  outfit?: Partial<BearOutfitSelection>;
  size?: number;
  interactiveHeart?: boolean;
  onHeartClick?: () => void;
  chestPin?: string;
  className?: string;
}

export const BearMascot = forwardRef<SVGSVGElement, BearMascotProps>(function BearMascot(
  { festival, outfit, size = 280, interactiveHeart = false, onHeartClick, chestPin, className = '' },
  ref,
) {
  const hat = outfit?.hat ?? festival.defaultHat;
  const face = outfit?.face ?? 'none';
  const top = outfit?.top ?? 'none';
  const neck = outfit?.neck ?? festival.defaultNeck;
  const prop = outfit?.prop ?? festival.defaultProp;
  const heartColor = festival.palette.heart;
  const accent = festival.palette.accent;
  const gold = festival.palette.gold;

  return (
    <svg
      ref={ref}
      viewBox="0 0 260 280"
      width={size}
      height={size * (280 / 260)}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role={interactiveHeart ? 'img' : undefined}
      aria-label={`c16.29 Bear Mascot — ${festival.nameEn}`}
    >
      {/* Soft ground shadow */}
      <ellipse cx="130" cy="260" rx="64" ry="11" fill="#2A2421" fillOpacity="0.11" />

      {/* Ears */}
      <circle cx="76" cy="78" r="24" fill="#B68B66" />
      <circle cx="76" cy="78" r="13" fill="#E6CCB2" />
      <circle cx="184" cy="78" r="24" fill="#B68B66" />
      <circle cx="184" cy="78" r="13" fill="#E6CCB2" />

      {/* Bunny Ears (behind head/ears slightly) */}
      {hat === 'bunny_ears' && (
        <g>
          <ellipse cx="96" cy="38" rx="13" ry="34" transform="rotate(-12 96 38)" fill="#F9F2EE" stroke="#E5D5CE" strokeWidth="1.8" />
          <ellipse cx="96" cy="39" rx="6.5" ry="22" transform="rotate(-12 96 39)" fill="#F2B8C2" />
          <ellipse cx="164" cy="38" rx="13" ry="34" transform="rotate(12 164 38)" fill="#F9F2EE" stroke="#E5D5CE" strokeWidth="1.8" />
          <ellipse cx="164" cy="39" rx="6.5" ry="22" transform="rotate(12 164 39)" fill="#F2B8C2" />
        </g>
      )}

      {/* Body */}
      <ellipse cx="130" cy="198" rx="64" ry="60" fill="#B68B66" />
      {/* Warm cream belly patch */}
      <ellipse cx="130" cy="202" rx="43" ry="42" fill="#F4E7D7" />

      {/* Subtle plush seam details */}
      <path d="M96 236C118 244 142 244 164 236" stroke="#9F7450" strokeWidth="1.2" strokeOpacity="0.35" strokeDasharray="3 4" />

      {/* Legs / Feet */}
      <ellipse cx="94" cy="246" rx="22" ry="16" fill="#A67B56" />
      <ellipse cx="94" cy="247" rx="12" ry="9" fill="#E6CCB2" />
      <circle cx="88" cy="241" r="2.2" fill="#D5B293" />
      <circle cx="94" cy="239.5" r="2.2" fill="#D5B293" />
      <circle cx="100" cy="241" r="2.2" fill="#D5B293" />

      <ellipse cx="166" cy="246" rx="22" ry="16" fill="#A67B56" />
      <ellipse cx="166" cy="247" rx="12" ry="9" fill="#E6CCB2" />
      <circle cx="160" cy="241" r="2.2" fill="#D5B293" />
      <circle cx="166" cy="239.5" r="2.2" fill="#D5B293" />
      <circle cx="172" cy="241" r="2.2" fill="#D5B293" />

      {/* Left Arm */}
      <ellipse
        cx="69"
        cy="189"
        rx="18"
        ry="28"
        transform="rotate(24 69 189)"
        fill="#A67B56"
      />
      {/* Right Arm */}
      <ellipse
        cx="191"
        cy="189"
        rx="18"
        ry="28"
        transform="rotate(-24 191 189)"
        fill="#A67B56"
      />

      {/* --- TOPS / OUTFITS LAYER --- */}
      {(top === 'knit_sweater' || top === 'forest_sweater') && (
        <g>
          {/* Sweater torso */}
          <path
            d="M78 171C86 158 174 158 182 171C191 186 194 214 185 232C168 242 92 242 75 232C66 214 69 186 78 171Z"
            fill={top === 'knit_sweater' ? '#B84A4A' : '#244E3B'}
          />
          {/* Sleeves */}
          <ellipse cx="69" cy="183" rx="16" ry="20" transform="rotate(24 69 183)" fill={top === 'knit_sweater' ? '#A33E3E' : '#1D4131'} />
          <ellipse cx="191" cy="183" rx="16" ry="20" transform="rotate(-24 191 183)" fill={top === 'knit_sweater' ? '#A33E3E' : '#1D4131'} />
          {/* Cozy ribbed hem & fair-isle dots */}
          <path d="M77 224C104 233 156 233 183 224" stroke="#F6EBDD" strokeWidth="3.2" strokeDasharray="5 6" strokeLinecap="round" />
          <path d="M84 178C108 186 152 186 176 178" stroke={gold} strokeWidth="2.4" strokeDasharray="3 7" strokeLinecap="round" />
          <path d="M76 231C104 240 156 240 184 231" stroke={top === 'knit_sweater' ? '#8C3232' : '#163125'} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}

      {top === 'cream_cardigan' && (
        <g>
          <path
            d="M77 170C88 158 172 158 183 170C192 188 193 216 184 234C166 242 146 243 136 242V165H124V242C114 243 94 242 76 234C67 216 68 188 77 170Z"
            fill="#F3ECE1"
            stroke="#DDD2C2"
            strokeWidth="1.6"
          />
          <ellipse cx="69" cy="183" rx="15.5" ry="19" transform="rotate(24 69 183)" fill="#EBE2D4" stroke="#DDD2C2" strokeWidth="1.2" />
          <ellipse cx="191" cy="183" rx="15.5" ry="19" transform="rotate(-24 191 183)" fill="#EBE2D4" stroke="#DDD2C2" strokeWidth="1.2" />
          {/* Inner soft knit shirt */}
          <rect x="118" y="164" width="24" height="78" fill="#FAF6F0" />
          {/* Wooden buttons */}
          <circle cx="113" cy="188" r="3.4" fill="#9E7654" />
          <circle cx="113" cy="206" r="3.4" fill="#9E7654" />
          <circle cx="113" cy="224" r="3.4" fill="#9E7654" />
          {/* Tiny pockets */}
          <rect x="82" y="210" width="18" height="14" rx="4" fill="#E6DBCB" />
          <rect x="160" y="210" width="18" height="14" rx="4" fill="#E6DBCB" />
        </g>
      )}

      {top === 'overalls' && (
        <g>
          {/* Straps */}
          <rect x="92" y="160" width="13" height="32" rx="4" fill="#547491" />
          <rect x="155" y="160" width="13" height="32" rx="4" fill="#547491" />
          {/* Bib & Shorts */}
          <path
            d="M86 186H174C184 198 187 220 179 238C156 248 104 248 81 238C73 220 76 198 86 186Z"
            fill="#5E81A1"
          />
          {/* Brass buttons */}
          <circle cx="98.5" cy="191" r="4" fill="#E3C16F" />
          <circle cx="161.5" cy="191" r="4" fill="#E3C16F" />
          {/* Stitching */}
          <path d="M84 226C108 234 152 234 176 226" stroke="#A6C1D9" strokeWidth="1.6" strokeDasharray="4 4" />
        </g>
      )}

      {top === 'pink_dress' && (
        <g>
          {/* Flared pastel dress */}
          <path
            d="M84 166C106 158 154 158 176 166L194 232C168 246 92 246 66 232L84 166Z"
            fill="#EBA8B5"
          />
          {/* Scalloped lace trim */}
          <path
            d="M68 231C80 241 94 236 104 240C114 244 122 237 130 241C138 237 146 244 156 240C166 236 180 241 192 231"
            stroke="#FFF7F8"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Puff sleeves */}
          <circle cx="72" cy="176" r="14" fill="#F2BDC7" />
          <circle cx="188" cy="176" r="14" fill="#F2BDC7" />
          {/* Waist ribbon */}
          <path d="M77 202C106 211 154 211 183 202" stroke="#C96D7F" strokeWidth="5" />
        </g>
      )}

      {top === 'velvet_cape' && (
        <g>
          <path
            d="M80 162C104 154 156 154 180 162L202 222C166 236 94 236 58 222L80 162Z"
            fill="#8E323D"
          />
          {/* Plush cream fur trim */}
          <path
            d="M58 222C94 236 166 236 202 222"
            stroke="#FAF6F0"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Gold clasp */}
          <circle cx="122" cy="170" r="4.5" fill={gold} />
          <circle cx="138" cy="170" r="4.5" fill={gold} />
          <line x1="122" y1="170" x2="138" y2="170" stroke={gold} strokeWidth="2.5" />
        </g>
      )}

      {top === 'vest' && (
        <g>
          {/* Crisp cream shirt beneath */}
          <path
            d="M80 168C96 158 164 158 180 168C190 188 190 216 182 234C158 244 102 244 78 234C70 216 70 188 80 168Z"
            fill="#FAF6F0"
          />
          {/* Tailored vest */}
          <path
            d="M84 166L130 198L176 166C188 186 189 214 181 234C158 244 102 244 79 234C71 214 72 186 84 166Z"
            fill="#3B4959"
          />
          <circle cx="130" cy="212" r="3.2" fill={gold} />
          <circle cx="130" cy="227" r="3.2" fill={gold} />
        </g>
      )}

      {top === 'thai_sabai' && (
        <g>
          {/* Draped golden/silk Thai sabai sash */}
          <path
            d="M82 162C96 156 112 158 122 164L185 224C178 235 162 240 148 238L74 182C74 173 77 166 82 162Z"
            fill={festival.id === 'mothers_day' ? '#95BEE6' : festival.id === 'fathers_day' ? '#E5C665' : '#E3C37A'}
          />
          <path
            d="M88 168L173 228"
            stroke="#FFF8E8"
            strokeWidth="2.2"
            strokeDasharray="4 4"
            strokeOpacity="0.8"
          />
          <path
            d="M78 178L158 235"
            stroke={gold}
            strokeWidth="2"
            strokeOpacity="0.6"
          />
        </g>
      )}

      {top === 'apron' && (
        <g>
          <path d="M96 162V182M164 162V182" stroke="#D2B496" strokeWidth="6" strokeLinecap="round" />
          <path
            d="M90 180H170L178 234C152 244 108 244 82 234L90 180Z"
            fill="#F4EAE0"
            stroke="#D6C4B0"
            strokeWidth="1.8"
          />
          <rect x="106" y="212" width="48" height="20" rx="6" fill="#E6D7C6" />
        </g>
      )}

      {/* Belly Heart (Always gently visible; interactive pulsing trigger on home screen) */}
      <g
        onClick={interactiveHeart ? onHeartClick : undefined}
        className={interactiveHeart ? 'cursor-pointer animate-heart-pulse' : ''}
        style={interactiveHeart ? { outline: 'none' } : undefined}
      >
        {interactiveHeart && (
          <circle cx="130" cy="204" r="30" fill={heartColor} fillOpacity="0.22" />
        )}
        <path
          d={
            top === 'none'
              ? 'M130 222.5C130 222.5 109.5 209.5 109.5 196.2C109.5 189.4 114.8 184.5 120.9 184.5C125 184.5 128.2 186.8 130 189.9C131.8 186.8 135 184.5 139.1 184.5C145.2 184.5 150.5 189.4 150.5 196.2C150.5 209.5 130 222.5 130 222.5Z'
              : 'M130 214C130 214 117 205.5 117 197.2C117 193 120.3 190 124.2 190C126.8 190 128.8 191.4 130 193.4C131.2 191.4 133.2 190 135.8 190C139.7 190 143 193 143 197.2C143 205.5 130 214 130 214Z'
          }
          fill={heartColor}
          stroke="#FFFFFF"
          strokeWidth={top === 'none' ? '2.5' : '2'}
          strokeLinejoin="round"
        />
        {top === 'none' && !chestPin && (
          <path
            d="M118.2 192.2C116.5 193.5 115.8 195.8 116.4 198"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
        )}
        {chestPin && (
          <text
            x="130"
            y={top === 'none' ? '202.8' : '201.4'}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#FFFFFF"
            fillOpacity="0.96"
            stroke="#2A2421"
            strokeOpacity="0.2"
            strokeWidth={top === 'none' ? '0.6' : '0.4'}
            paintOrder="stroke"
            fontFamily="'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight="700"
            fontSize={top === 'none' ? '9.6' : '6.4'}
            letterSpacing={top === 'none' ? '0.7' : '0.35'}
          >
            {chestPin}
          </text>
        )}
      </g>

      {/* Head */}
      <ellipse cx="130" cy="116" rx="62" ry="54" fill="#C49A74" />

      {/* Subtle forehead highlight */}
      <ellipse cx="112" cy="86" rx="18" ry="8" fill="#D4AE8B" fillOpacity="0.55" transform="rotate(-14 112 86)" />

      {/* Snout */}
      <ellipse cx="130" cy="129" rx="24" ry="18" fill="#F6EBDD" />
      {/* Nose */}
      <ellipse cx="130" cy="122" rx="8.5" ry="6" fill="#46342A" />
      <ellipse cx="128" cy="120.2" rx="2.8" ry="1.6" fill="#8C7160" />
      {/* Smile */}
      <path
        d="M121.5 131.5C124 135.5 128 135.5 130 132C132 135.5 136 135.5 138.5 131.5"
        stroke="#46342A"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Eyes */}
      <circle cx="103" cy="112" r="5.6" fill="#2E211B" />
      <circle cx="101.3" cy="110.2" r="1.9" fill="#FFFFFF" />
      <circle cx="157" cy="112" r="5.6" fill="#2E211B" />
      <circle cx="155.3" cy="110.2" r="1.9" fill="#FFFFFF" />

      {/* Rosy Cheeks */}
      <ellipse cx="89" cy="125" rx="9" ry="5.2" fill="#E89FA6" fillOpacity="0.65" />
      <ellipse cx="171" cy="125" rx="9" ry="5.2" fill="#E89FA6" fillOpacity="0.65" />

      {/* --- FACE / GLASSES / CHEEK STICKERS --- */}
      {face === 'round_glasses' && (
        <g stroke="#C9A45C" strokeWidth="2.8" fill="#FFFFFF" fillOpacity="0.16">
          <circle cx="103" cy="112" r="14" />
          <circle cx="157" cy="112" r="14" />
          <path d="M117 112C122 109 138 109 143 112" fill="none" />
          <line x1="89" y1="110" x2="73" y2="106" />
          <line x1="171" y1="110" x2="187" y2="106" />
        </g>
      )}
      {face === 'heart_glasses' && (
        <g stroke="#E07D90" strokeWidth="2.6" fill="#F9BFC9" fillOpacity="0.32" strokeLinejoin="round">
          <path d="M103 124C103 124 88 115 88 106.5C88 101.8 91.6 98.5 96 98.5C99 98.5 101.5 100.2 103 102.5C104.5 100.2 107 98.5 110 98.5C114.4 98.5 118 101.8 118 106.5C118 115 103 124 103 124Z" />
          <path d="M157 124C157 124 142 115 142 106.5C142 101.8 145.6 98.5 150 98.5C153 98.5 155.5 100.2 157 102.5C158.5 100.2 161 98.5 164 98.5C168.4 98.5 172 101.8 172 106.5C172 115 157 124 157 124Z" />
          <line x1="118" y1="108" x2="142" y2="108" fill="none" />
        </g>
      )}
      {face === 'sunglasses' && (
        <g>
          <rect x="84" y="100" width="38" height="24" rx="10" fill="#2E2622" />
          <rect x="138" y="100" width="38" height="24" rx="10" fill="#2E2622" />
          <path d="M122 108H138" stroke="#2E2622" strokeWidth="4" />
          <path d="M92 106L100 106L93 114" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.35" strokeLinecap="round" />
          <path d="M146 106L154 106L147 114" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.35" strokeLinecap="round" />
        </g>
      )}
      {face === 'star_cheeks' && (
        <g fill="#F4CF62">
          <polygon points="88,120 90,124 94.5,124.5 91,127.5 92,132 88,129.5 84,132 85,127.5 81.5,124.5 86,124" />
          <polygon points="172,120 174,124 178.5,124.5 175,127.5 176,132 172,129.5 168,132 169,127.5 165.5,124.5 170,124" />
        </g>
      )}
      {face === 'heart_cheeks' && (
        <g fill="#E57A8D">
          <path d="M88 131C88 131 81 126.5 81 122.8C81 120.7 82.6 119.3 84.5 119.3C86 119.3 87.2 120.2 88 121.3C88.8 120.2 90 119.3 91.5 119.3C93.4 119.3 95 120.7 95 122.8C95 126.5 88 131 88 131Z" />
          <path d="M172 131C172 131 165 126.5 165 122.8C165 120.7 166.6 119.3 168.5 119.3C170 119.3 171.2 120.2 172 121.3C172.8 120.2 174 119.3 175.5 119.3C177.4 119.3 179 120.7 179 122.8C179 126.5 172 131 172 131Z" />
        </g>
      )}
      {face === 'bandaid' && (
        <g transform="translate(158 122) rotate(-18)">
          <rect x="0" y="0" width="22" height="9" rx="4.5" fill="#F5DFC9" stroke="#DEC0A2" strokeWidth="1" />
          <rect x="7" y="1" width="8" height="7" rx="1" fill="#FBF1E6" />
        </g>
      )}
      {face === 'monocle' && (
        <g>
          <circle cx="157" cy="112" r="14.5" stroke="#C9A45C" strokeWidth="2.8" fill="#FFFFFF" fillOpacity="0.18" />
          <path d="M170 120C174 134 170 148 162 158" stroke="#C9A45C" strokeWidth="1.6" strokeDasharray="2 2" fill="none" />
        </g>
      )}

      {/* --- NECKWEAR ACCESSORIES --- */}
      {neck === 'red_scarf' && (
        <g>
          <rect x="86" y="156" width="88" height="19" rx="9.5" fill="#B84A4A" />
          <path d="M98 156L108 175M122 156L132 175M146 156L156 175" stroke="#993838" strokeWidth="3" />
          <rect x="148" y="168" width="20" height="36" rx="7" fill="#B84A4A" transform="rotate(-8 148 168)" />
          <path d="M153 203V209M159 203V209M165 202V208" stroke="#FAF6F0" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
      {neck === 'green_scarf' && (
        <g>
          <rect x="86" y="156" width="88" height="19" rx="9.5" fill="#244E3B" />
          <rect x="148" y="168" width="20" height="35" rx="7" fill="#244E3B" transform="rotate(-8 148 168)" />
          <line x1="96" y1="165.5" x2="164" y2="165.5" stroke="#C9A45C" strokeWidth="2.2" strokeDasharray="5 5" />
        </g>
      )}
      {neck === 'cream_scarf' && (
        <g>
          <rect x="86" y="156" width="88" height="19" rx="9.5" fill="#F3ECE1" stroke="#DDD2C2" strokeWidth="1.2" />
          <rect x="148" y="168" width="20" height="35" rx="7" fill="#F3ECE1" stroke="#DDD2C2" strokeWidth="1.2" transform="rotate(-8 148 168)" />
          <path d="M100 156V175M120 156V175M140 156V175M160 156V175" stroke="#E2D6C6" strokeWidth="2" />
        </g>
      )}
      {neck === 'navy_scarf' && (
        <g>
          <rect x="86" y="156" width="88" height="19" rx="9.5" fill="#32465E" />
          <rect x="148" y="168" width="20" height="34" rx="7" fill="#32465E" transform="rotate(-6 148 168)" />
          <line x1="98" y1="165.5" x2="162" y2="165.5" stroke="#E4D7BE" strokeWidth="2" />
        </g>
      )}
      {neck === 'orange_scarf' && (
        <g>
          <rect x="86" y="156" width="88" height="19" rx="9.5" fill="#C9703B" />
          <rect x="148" y="168" width="20" height="34" rx="7" fill="#C9703B" transform="rotate(-8 148 168)" />
          <path d="M104 156V175M128 156V175M152 156V175" stroke="#3B2F42" strokeWidth="3" />
        </g>
      )}
      {(neck === 'gold_bow' || neck === 'pink_bow' || neck === 'blue_bow') && (
        <g>
          <path
            d="M130 165L108 154C105 152.5 103 155 103 158V172C103 175 105 177.5 108 176L130 165Z"
            fill={neck === 'gold_bow' ? gold : neck === 'pink_bow' ? '#E58E9E' : '#7CA8D1'}
          />
          <path
            d="M130 165L152 154C155 152.5 157 155 157 158V172C157 175 155 177.5 152 176L130 165Z"
            fill={neck === 'gold_bow' ? gold : neck === 'pink_bow' ? '#E58E9E' : '#7CA8D1'}
          />
          <circle
            cx="130"
            cy="165"
            r="7"
            fill={neck === 'gold_bow' ? '#B18A3E' : neck === 'pink_bow' ? '#C96D7F' : '#5886B3'}
          />
        </g>
      )}
      {neck === 'bell_collar' && (
        <g>
          <path d="M92 159C112 172 148 172 168 159" stroke="#B84A4A" strokeWidth="8" strokeLinecap="round" />
          <circle cx="130" cy="173" r="9.5" fill="#E8C25B" stroke="#B89032" strokeWidth="1.5" />
          <line x1="122" y1="173" x2="138" y2="173" stroke="#B89032" strokeWidth="1.5" />
          <circle cx="130" cy="176" r="2" fill="#8C6A1B" />
        </g>
      )}
      {neck === 'pearl' && (
        <g>
          {[96, 106, 117, 130, 143, 154, 164].map((x, idx) => (
            <circle
              key={x}
              cx={x}
              cy={161 + Math.sin((idx / 6) * Math.PI) * 11}
              r="5.2"
              fill="#FBF9F5"
              stroke="#D8D0C5"
              strokeWidth="1.2"
            />
          ))}
        </g>
      )}
      {neck === 'jasmine_garland' && (
        <g>
          <path d="M92 158C106 180 154 180 168 158" stroke="#6B9ED1" strokeWidth="10" strokeLinecap="round" />
          {[96, 108, 120, 130, 140, 152, 164].map((x, i) => (
            <circle key={x} cx={x} cy={159 + Math.sin((i / 6) * Math.PI) * 14} r="4.5" fill="#FFFFFF" />
          ))}
          <ellipse cx="130" cy="182" rx="7" ry="11" fill="#8BBBE6" />
          <circle cx="130" cy="176" r="4" fill="#FFFFFF" />
        </g>
      )}
      {neck === 'canna_garland' && (
        <g>
          <path d="M92 158C106 180 154 180 168 158" stroke="#C9A23F" strokeWidth="10" strokeLinecap="round" />
          {[96, 108, 120, 130, 140, 152, 164].map((x, i) => (
            <circle key={x} cx={x} cy={159 + Math.sin((i / 6) * Math.PI) * 14} r="4.5" fill="#F8E28A" />
          ))}
          <ellipse cx="130" cy="182" rx="7" ry="11" fill="#E5C158" />
          <circle cx="130" cy="176" r="4" fill="#FFF7D6" />
        </g>
      )}
      {neck === 'flower_lei' && (
        <g>
          {[
            { x: 94, c: '#F29CA8' },
            { x: 106, c: '#F8D97B' },
            { x: 118, c: '#FFFFFF' },
            { x: 130, c: '#F29CA8' },
            { x: 142, c: '#8CCAD6' },
            { x: 154, c: '#F8D97B' },
            { x: 166, c: '#F29CA8' },
          ].map((f, i) => (
            <circle key={f.x} cx={f.x} cy={160 + Math.sin((i / 6) * Math.PI) * 13} r="7.2" fill={f.c} />
          ))}
        </g>
      )}

      {/* --- HAT / HEADWEAR ACCESSORIES --- */}
      {hat === 'santa' && (
        <g>
          <path d="M84 74C92 34 142 20 176 48C185 55 190 66 192 74H84Z" fill="#B84A4A" />
          <rect x="78" y="65" width="106" height="16" rx="8" fill="#FAF6F0" />
          <circle cx="192" cy="56" r="11" fill="#FAF6F0" />
        </g>
      )}
      {hat === 'antlers' && (
        <g stroke="#7D5538" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M98 66L84 36M90 50L75 47M87 42L96 32" />
          <path d="M162 66L176 36M170 50L185 47M173 42L164 32" />
          <circle cx="84" cy="36" r="3" fill="#B84A4A" stroke="none" />
          <circle cx="176" cy="36" r="3" fill="#E5C675" stroke="none" />
        </g>
      )}
      {hat === 'beanie' && (
        <g>
          <path d="M84 76C86 42 174 42 176 76H84Z" fill={accent} />
          <rect x="78" y="66" width="104" height="15" rx="7.5" fill={festival.palette.cardBg} />
          <circle cx="130" cy="40" r="10" fill="#FAF6F0" />
        </g>
      )}
      {hat === 'ribbon_head' && (
        <g transform="translate(130 62)">
          <path d="M0 0L-34 -18C-40 -20 -44 -14 -42 -6L-36 12C-33 18 -26 18 -20 14L0 0Z" fill="#E68A9A" />
          <path d="M0 0L34 -18C40 -20 44 -14 42 -6L36 12C33 18 26 18 20 14L0 0Z" fill="#E68A9A" />
          <circle cx="0" cy="0" r="10" fill="#CE6D7E" />
          <circle cx="-18" cy="-3" r="3" fill="#FFFFFF" fillOpacity="0.4" />
          <circle cx="18" cy="-3" r="3" fill="#FFFFFF" fillOpacity="0.4" />
        </g>
      )}
      {hat === 'halo' && (
        <g>
          <ellipse cx="130" cy="44" rx="44" ry="11" stroke="#F2CF66" strokeWidth="4.5" fill="none" />
          <polygon points="130,24 133,31 140,32 135,36.5 136.5,43 130,39.5 123.5,43 125,36.5 120,32 127,31" fill="#F8DE82" />
        </g>
      )}
      {(hat === 'crown' || hat === 'pearl_crown') && (
        <g>
          <path
            d="M98 68L104 42L119 56L130 36L141 56L156 42L162 68H98Z"
            fill={hat === 'pearl_crown' ? '#B9D3EE' : gold}
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="104" cy="41" r="4" fill="#FFFFFF" />
          <circle cx="130" cy="35" r="4.5" fill="#FFFFFF" />
          <circle cx="156" cy="41" r="4" fill="#FFFFFF" />
        </g>
      )}
      {hat === 'party_hat' && (
        <g>
          <path d="M104 68L130 22L156 68H104Z" fill={accent} />
          <path d="M114 52L146 52M121 38L139 38" stroke={gold} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="130" cy="20" r="8" fill="#FAF6F0" />
        </g>
      )}
      {hat === 'beret' && (
        <g>
          <ellipse cx="134" cy="60" rx="46" ry="18" transform="rotate(-7 134 60)" fill={accent} />
          <path d="M134 42L137 35" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {hat === 'cny_cap' && (
        <g>
          <path d="M86 72C88 44 172 44 174 72H86Z" fill="#9E2A2B" />
          <rect x="83" y="64" width="94" height="12" rx="6" fill="#D9AE53" />
          <circle cx="130" cy="46" r="7" fill="#D9AE53" />
        </g>
      )}
      {hat === 'heart_band' && (
        <g>
          <path d="M88 76C100 54 160 54 172 76" stroke={heartColor} strokeWidth="5" strokeLinecap="round" />
          <path d="M110 58L106 42" stroke={heartColor} strokeWidth="3" strokeLinecap="round" />
          <path d="M150 58L154 42" stroke={heartColor} strokeWidth="3" strokeLinecap="round" />
          <circle cx="105" cy="39" r="7" fill={heartColor} />
          <circle cx="155" cy="39" r="7" fill={heartColor} />
        </g>
      )}
      {hat === 'flower_clip' && (
        <g transform="translate(162 66)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <circle
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 8}
              cy={Math.sin((deg * Math.PI) / 180) * 8}
              r="6.2"
              fill={festival.id === 'mothers_day' ? '#FFFFFF' : festival.palette.heart}
              stroke="#E6E0D8"
              strokeWidth="0.8"
            />
          ))}
          <circle cx="0" cy="0" r="4.5" fill="#F2CF66" />
        </g>
      )}
      {hat === 'sun_hat' && (
        <g>
          <ellipse cx="130" cy="68" rx="68" ry="14" fill="#DFC38E" />
          <path d="M96 66C98 40 162 40 164 66H96Z" fill="#D2B176" />
          <rect x="96" y="57" width="68" height="8" rx="4" fill={accent} />
        </g>
      )}
      {hat === 'witch' && (
        <g>
          <ellipse cx="130" cy="69" rx="62" ry="12" fill="#3B2F42" />
          <path d="M100 68L128 20L158 68H100Z" fill="#3B2F42" />
          <rect x="102" y="57" width="55" height="9" rx="3" fill="#C9703B" />
        </g>
      )}
      {hat === 'grad_cap' && (
        <g>
          <rect x="96" y="58" width="68" height="15" rx="4" fill="#23322D" />
          <polygon points="130,32 186,52 130,68 74,52" fill="#1C2925" />
          <path d="M174 56V78" stroke="#D8B764" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="174" cy="81" r="4.5" fill="#D8B764" />
        </g>
      )}

      {/* --- HANDHELD PROPS (Right Paw) --- */}
      {prop === 'candy_cane' && (
        <g transform="translate(198 148) rotate(12)">
          <path d="M12 52V14C12 5 26 5 26 14" stroke="#FAF6F0" strokeWidth="9" strokeLinecap="round" />
          <path d="M12 52V14C12 5 26 5 26 14" stroke="#B84A4A" strokeWidth="9" strokeDasharray="6 8" strokeLinecap="round" />
        </g>
      )}
      {prop === 'cocoa' && (
        <g transform="translate(186 174)">
          <rect x="0" y="6" width="28" height="24" rx="6" fill="#FAF6F0" stroke="#D8CFC2" strokeWidth="1.5" />
          <path d="M28 12C35 12 35 24 28 24" stroke="#FAF6F0" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="14" cy="8" rx="11" ry="3.5" fill="#6F4733" />
          <circle cx="11" cy="7.5" r="2.2" fill="#FFFFFF" />
          <circle cx="17" cy="7.5" r="2.2" fill="#FFFFFF" />
        </g>
      )}
      {prop === 'coffee_cup' && (
        <g transform="translate(189 165)">
          <line x1="16" y1="0" x2="12" y2="12" stroke="#5A8761" strokeWidth="3" strokeLinecap="round" />
          <path d="M4 12H26L23 40H7L4 12Z" fill="#A6CFA8" stroke="#7BA67E" strokeWidth="1.4" />
          <rect x="2" y="9" width="26" height="5" rx="2.5" fill="#FFFFFF" stroke="#DDD6CC" strokeWidth="1" />
          <rect x="6" y="21" width="18" height="9" rx="2" fill="#E6D2B8" />
        </g>
      )}
      {prop === 'mini_gift' && (
        <g transform="translate(186 170) rotate(8)">
          <rect x="0" y="10" width="32" height="24" rx="4" fill="#B84A4A" />
          <rect x="-2" y="5" width="36" height="8" rx="3" fill="#CE5A5A" />
          <rect x="13" y="5" width="6" height="29" fill="#E5C675" />
          <path d="M16 5C11 -2 4 0 6 5H16Z" fill="#E5C675" />
          <path d="M16 5C21 -2 28 0 26 5H16Z" fill="#E5C675" />
        </g>
      )}
      {prop === 'camera' && (
        <g transform="translate(182 174) rotate(-8)">
          <rect x="0" y="6" width="36" height="24" rx="6" fill="#3D3531" />
          <rect x="10" y="2" width="12" height="6" rx="2" fill="#5C504A" />
          <circle cx="18" cy="18" r="8" fill="#E8DFD3" />
          <circle cx="18" cy="18" r="5" fill="#2A2421" />
          <circle cx="16.2" cy="16.2" r="1.5" fill="#FFFFFF" />
          <circle cx="29" cy="12" r="2" fill="#E5C675" />
        </g>
      )}
      {prop === 'tulip' && (
        <g transform="translate(196 146) rotate(12)">
          <line x1="12" y1="22" x2="12" y2="58" stroke="#4D7C52" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M12 42C2 38 2 28 10 34" fill="#5D9162" />
          <path d="M2 12C2 24 22 24 22 12L17 4L12 11L7 4L2 12Z" fill="#E88DA2" />
        </g>
      )}
      {prop === 'star_wand' && (
        <g transform="translate(200 144) rotate(10)">
          <line x1="12" y1="22" x2="12" y2="62" stroke="#D2B48C" strokeWidth="4" strokeLinecap="round" />
          <polygon
            points="12,2 15.5,10 24,10.8 17.5,16.5 19.5,24.5 12,20 4.5,24.5 6.5,16.5 0,10.8 8.5,10"
            fill={gold}
          />
        </g>
      )}
      {prop === 'sparkler' && (
        <g transform="translate(202 142) rotate(10)">
          <line x1="10" y1="20" x2="10" y2="62" stroke="#8C7E70" strokeWidth="3" strokeLinecap="round" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1={10 + Math.cos((deg * Math.PI) / 180) * 5}
              y1={16 + Math.sin((deg * Math.PI) / 180) * 5}
              x2={10 + Math.cos((deg * Math.PI) / 180) * 14}
              y2={16 + Math.sin((deg * Math.PI) / 180) * 14}
              stroke="#F3CF6A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ))}
          <circle cx="10" cy="16" r="4" fill="#FFF8DC" />
        </g>
      )}
      {prop === 'angpao' && (
        <g transform="translate(188 166) rotate(12)">
          <rect x="0" y="0" width="28" height="36" rx="5" fill="#B5302E" />
          <path d="M0 10L14 19L28 10" stroke="#D9AE53" strokeWidth="2.2" fill="none" />
          <circle cx="14" cy="19" r="4.5" fill="#D9AE53" />
        </g>
      )}
      {prop === 'orange' && (
        <g transform="translate(190 176)">
          <circle cx="14" cy="14" r="13" fill="#E38A35" />
          <ellipse cx="18" cy="2" rx="6" ry="3" transform="rotate(-20 18 2)" fill="#4D7C52" />
        </g>
      )}
      {prop === 'lantern' && (
        <g transform="translate(194 156)">
          <line x1="12" y1="0" x2="12" y2="10" stroke={gold} strokeWidth="2.5" />
          <ellipse cx="12" cy="24" rx="13" ry="15" fill={festival.id === 'chinese_new_year' ? '#C4322E' : '#F0CB6E'} />
          <rect x="6" y="8" width="12" height="4" rx="1.5" fill={gold} />
          <rect x="6" y="37" width="12" height="4" rx="1.5" fill={gold} />
          <line x1="12" y1="41" x2="12" y2="50" stroke={gold} strokeWidth="2.2" />
        </g>
      )}
      {(prop === 'rose' || prop === 'jasmine' || prop === 'canna' || prop === 'flower_single') && (
        <g transform="translate(196 150) rotate(14)">
          <line x1="12" y1="20" x2="12" y2="56" stroke="#4D7C52" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="6" cy="39" rx="6" ry="3" transform="rotate(-25 6 39)" fill="#5B8F60" />
          <circle
            cx="12"
            cy="14"
            r="11"
            fill={
              prop === 'jasmine'
                ? '#FFFFFF'
                : prop === 'canna'
                  ? '#F2CE5B'
                  : prop === 'flower_single'
                    ? '#F6DF98'
                    : '#C44D64'
            }
            stroke={prop === 'jasmine' ? '#8CBCE6' : 'none'}
            strokeWidth="1.8"
          />
          <circle cx="12" cy="14" r="4.5" fill={prop === 'rose' ? '#8E293D' : '#E8B84B'} />
        </g>
      )}
      {prop === 'letter' && (
        <g transform="translate(186 172) rotate(10)">
          <rect x="0" y="0" width="34" height="24" rx="4" fill="#FCF9F4" stroke="#D8CEC0" strokeWidth="1.5" />
          <path d="M1 2L17 14L33 2" stroke="#D8CEC0" strokeWidth="1.5" fill="none" />
          <circle cx="17" cy="13" r="3.6" fill={heartColor} />
        </g>
      )}
      {prop === 'heart_balloon' && (
        <g transform="translate(194 126)">
          <path d="M16 40C14 54 10 66 4 76" stroke="#A69B8F" strokeWidth="2" />
          <path
            d="M16 38C16 38 0 27 0 15.5C0 9.5 4.8 5 10.2 5C13.5 5 15.5 7 16 9C16.5 7 18.5 5 21.8 5C27.2 5 32 9.5 32 15.5C32 27 16 38 16 38Z"
            fill={heartColor}
          />
        </g>
      )}
      {prop === 'water_bowl' && (
        <g transform="translate(186 178)">
          <path d="M0 8H34C32 22 24 26 17 26C10 26 2 22 0 8Z" fill="#C9D3D8" stroke="#9AA8B0" strokeWidth="1.5" />
          <ellipse cx="17" cy="8" rx="17" ry="4" fill="#9BD1DF" />
        </g>
      )}
      {prop === 'pumpkin' && (
        <g transform="translate(186 176)">
          <rect x="14" y="0" width="5" height="8" rx="2" fill="#4D6B42" />
          <ellipse cx="16.5" cy="18" rx="16" ry="13" fill="#D97A3A" />
          <ellipse cx="16.5" cy="18" rx="9" ry="13" fill="#E38949" />
          <circle cx="11.5" cy="16" r="2" fill="#3B2F42" />
          <circle cx="21.5" cy="16" r="2" fill="#3B2F42" />
        </g>
      )}
      {prop === 'diploma' && (
        <g transform="translate(188 168) rotate(-25)">
          <rect x="0" y="0" width="38" height="12" rx="6" fill="#F5ECD7" stroke="#D5C7A7" strokeWidth="1.5" />
          <rect x="15" y="-1" width="8" height="14" rx="2" fill="#B84A4A" />
        </g>
      )}
    </svg>
  );
});
