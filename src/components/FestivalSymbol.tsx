import { forwardRef } from 'react';
import type { FestivalId } from '../types';

interface FestivalSymbolProps {
  edition: FestivalId;
  stage: number; // 0 = base, 1 = layer 1, 2 = layer 2, 3 = fully decorated
  size?: number;
  className?: string;
}

export const FestivalSymbol = forwardRef<SVGSVGElement, FestivalSymbolProps>(function FestivalSymbol(
  { edition, stage, size = 210, className = '' },
  ref,
) {
  const s = Math.max(0, Math.min(3, stage));

  const renderSparkles = (color = '#F5D67B') => (
    <g fill={color}>
      <path d="M36 52L39 44L42 52L50 55L42 58L39 66L36 58L28 55Z" fillOpacity="0.9" />
      <path d="M178 44L180.5 38L183 44L189 46.5L183 49L180.5 55L178 49L172 46.5Z" fillOpacity="0.85" />
      <circle cx="46" cy="108" r="3.2" fillOpacity="0.65" />
      <circle cx="176" cy="112" r="3.5" fillOpacity="0.65" />
    </g>
  );

  const renderSymbol = () => {
    switch (edition) {
      case 'christmas':
        return (
          <g>
            {/* Soft snow rug */}
            <ellipse cx="110" cy="208" rx="74" ry="10" fill="#FFFFFF" fillOpacity="0.45" />
            {/* Trunk */}
            <rect x="97" y="182" width="26" height="30" rx="5" fill="#7D543B" />
            {/* Base pine tiers */}
            <polygon points="110,98 40,186 180,186" fill="#1F4A36" />
            <polygon points="110,68 54,144 166,144" fill="#275B42" />
            <polygon points="110,38 68,104 152,104" fill="#327052" />
            {/* Delicate snow dusting on branches */}
            <path d="M68 104C78 96 86 104 94 100M152 104C142 96 134 104 126 100" stroke="#FAF6F0" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.7" />
            <path d="M54 144C66 136 74 144 84 140M166 144C154 136 146 144 136 140" stroke="#FAF6F0" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.65" />

            {/* Stage 1: Warm gold garland & fairy light bulbs */}
            {s >= 1 && (
              <g>
                <g stroke="#E5C675" strokeWidth="3.8" fill="none" strokeLinecap="round">
                  <path d="M77 96C98 110 124 108 144 96" />
                  <path d="M62 136C96 154 128 152 158 136" />
                  <path d="M49 176C94 196 130 192 171 176" />
                </g>
                {[
                  { x: 86, y: 102 }, { x: 112, y: 106 }, { x: 135, y: 101 },
                  { x: 74, y: 142 }, { x: 104, y: 148 }, { x: 136, y: 146 },
                  { x: 64, y: 181 }, { x: 100, y: 187 }, { x: 142, y: 185 },
                ].map((b, i) => (
                  <g key={i}>
                    <circle cx={b.x} cy={b.y} r="6.5" fill="#FDE696" fillOpacity="0.32" />
                    <circle cx={b.x} cy={b.y} r="2.8" fill="#FFF7D6" />
                  </g>
                ))}
              </g>
            )}
            {/* Stage 2: Pastel ornaments + velvet bows */}
            {s >= 2 && (
              <g>
                <circle cx="96" cy="88" r="7" fill="#D46666" />
                <circle cx="94" cy="86" r="2" fill="#FFFFFF" fillOpacity="0.45" />
                <circle cx="128" cy="90" r="6.5" fill="#F4E7D7" />
                <circle cx="82" cy="130" r="7.5" fill="#E8A5AE" />
                <circle cx="114" cy="126" r="7" fill="#C9A45C" />
                <circle cx="112" cy="124" r="2" fill="#FFFFFF" fillOpacity="0.45" />
                <circle cx="140" cy="132" r="7" fill="#D46666" />
                <circle cx="72" cy="168" r="8" fill="#C9A45C" />
                <circle cx="106" cy="164" r="7.5" fill="#D46666" />
                <circle cx="144" cy="168" r="8" fill="#F4E7D7" />
                {/* Cute mini red ribbon bows */}
                <path d="M110 74L103 70V78L110 74ZM110 74L117 70V78L110 74Z" fill="#E8A5AE" />
                <path d="M126 154L119 150V158L126 154ZM126 154L133 150V158L126 154Z" fill="#B84A4A" />
              </g>
            )}
            {/* Stage 3: Glowing gold star topper + twin gift boxes + sparkles */}
            {s >= 3 && (
              <g>
                <circle cx="110" cy="34" r="26" fill="#F3D67B" fillOpacity="0.30" />
                <polygon
                  points="110,12 116,25.5 130,27 119.5,36.5 122.5,50 110,43 97.5,50 100.5,36.5 90,27 104,25.5"
                  fill="#F3D26B"
                />
                {/* Left gift */}
                <rect x="56" y="190" width="26" height="22" rx="4" fill="#E5C675" />
                <rect x="66" y="190" width="6" height="22" fill="#B84A4A" />
                {/* Right gift */}
                <rect x="136" y="188" width="30" height="24" rx="4" fill="#B84A4A" />
                <rect x="148" y="188" width="6" height="24" fill="#E5C675" />
                <rect x="136" y="197" width="30" height="5" fill="#E5C675" />
                {renderSparkles('#F5D67B')}
              </g>
            )}
          </g>
        );

      case 'mothers_day':
      case 'fathers_day': {
        const isMom = edition === 'mothers_day';
        const mainColor = isMom ? '#6B9ED1' : '#DFBA4C';
        const softColor = isMom ? '#A9CCF0' : '#F7E292';
        const petal = isMom ? '#FFFFFF' : '#FFF4C2';
        return (
          <g>
            <circle cx="110" cy="104" r="52" stroke={mainColor} strokeWidth="22" fill="none" />
            <circle cx="110" cy="104" r="40" stroke={softColor} strokeWidth="4" strokeDasharray="6 6" fill="none" />
            {s >= 1 && (
              <g>
                {Array.from({ length: 14 }, (_, i) => {
                  const angle = (i / 14) * Math.PI * 2;
                  return (
                    <circle
                      key={i}
                      cx={110 + Math.cos(angle) * 52}
                      cy={104 + Math.sin(angle) * 52}
                      r="7.8"
                      fill={petal}
                    />
                  );
                })}
              </g>
            )}
            {s >= 2 && (
              <g>
                {[84, 110, 136].map((x, idx) => (
                  <g key={x}>
                    <line x1={x} y1="154" x2={x} y2={idx === 1 ? 196 : 186} stroke="#5C8763" strokeWidth="3.5" />
                    <ellipse cx={x} cy={idx === 1 ? 200 : 190} rx="9" ry="12" fill={softColor} />
                    <circle cx={x} cy={idx === 1 ? 189 : 180} r="5" fill={petal} />
                    <circle cx={x} cy={idx === 1 ? 174 : 168} r="3.5" fill="#FFFFFF" />
                  </g>
                ))}
              </g>
            )}
            {s >= 3 && (
              <g>
                <path d="M110 154L82 138C78 136 76 142 79 147L100 164Z" fill={mainColor} />
                <path d="M110 154L138 138C142 136 144 142 141 147L120 164Z" fill={mainColor} />
                <circle cx="110" cy="154" r="10" fill="#FFFFFF" stroke={mainColor} strokeWidth="3" />
                {renderSparkles(softColor)}
              </g>
            )}
          </g>
        );
      }

      case 'birthday':
      case 'new_year':
        return (
          <g>
            <ellipse cx="110" cy="196" rx="70" ry="12" fill="#E8DFD3" />
            <rect x="98" y="196" width="24" height="14" rx="4" fill="#D4C7B8" />
            <rect x="50" y="128" width="120" height="66" rx="14" fill="#F4E3D1" />
            <line x1="52" y1="164" x2="168" y2="164" stroke="#E8D2BD" strokeWidth="4" />
            {s >= 1 && (
              <g>
                <path
                  d="M50 140C50 128 58 124 70 124H150C162 124 170 128 170 140V152C162 162 152 154 146 148C138 164 122 162 114 149C104 166 88 162 82 148C72 160 58 158 50 150V140Z"
                  fill={edition === 'new_year' ? '#E5C675' : '#E89AA5'}
                />
                {/* Cream swirls */}
                {[66, 88, 110, 132, 154].map((x) => (
                  <circle key={x} cx={x} cy="126" r="7" fill="#FFFDF9" />
                ))}
              </g>
            )}
            {s >= 2 && (
              <g>
                <rect x="74" y="88" width="72" height="38" rx="10" fill="#FCF7F0" />
                {/* Strawberries / gold pearls */}
                <circle cx="80" cy="88" r="6" fill={edition === 'new_year' ? '#D9AE53' : '#D45B6A'} />
                <circle cx="140" cy="88" r="6" fill={edition === 'new_year' ? '#D9AE53' : '#D45B6A'} />
                <rect x="88" y="54" width="9" height="34" rx="4" fill="#E38D98" />
                <rect x="105.5" y="46" width="9" height="42" rx="4" fill="#C9A45C" />
                <rect x="123" y="54" width="9" height="34" rx="4" fill="#8BB5D1" />
                <circle cx="88" cy="108" r="3.5" fill="#E38D98" />
                <circle cx="110" cy="104" r="3.5" fill="#C9A45C" />
                <circle cx="132" cy="109" r="3.5" fill="#8BB5D1" />
                <circle cx="98" cy="114" r="2.8" fill="#8BB5D1" />
                <circle cx="122" cy="114" r="2.8" fill="#E38D98" />
              </g>
            )}
            {s >= 3 && (
              <g>
                {[
                  { x: 92.5, y: 44 },
                  { x: 110, y: 36 },
                  { x: 127.5, y: 44 },
                ].map((f) => (
                  <g key={f.x}>
                    <circle cx={f.x} cy={f.y} r="15" fill="#F8D878" fillOpacity="0.34" />
                    <path
                      d={`M${f.x} ${f.y - 10}C${f.x + 6} ${f.y - 1} ${f.x + 6} ${f.y + 7} ${f.x} ${f.y + 7}C${f.x - 6} ${f.y + 7} ${f.x - 6} ${f.y - 1} ${f.x} ${f.y - 10}Z`}
                      fill="#F7C443"
                    />
                  </g>
                ))}
                {renderSparkles('#F3CF6A')}
              </g>
            )}
          </g>
        );

      case 'loy_krathong':
        return (
          <g>
            <ellipse cx="110" cy="196" rx="80" ry="12" fill="#8BA6C4" fillOpacity="0.30" />
            <ellipse cx="110" cy="198" rx="60" ry="7" stroke="#FFF8E8" strokeWidth="1.5" strokeOpacity="0.35" fill="none" />
            <path d="M44 150H176C170 182 146 194 110 194C74 194 50 182 44 150Z" fill="#3B6E4C" />
            {s >= 1 && (
              <g>
                <g fill="#4F8A62">
                  {[52, 72, 92, 112, 132, 152].map((x) => (
                    <polygon key={x} points={`${x},150 ${x + 10},120 ${x + 20},150`} />
                  ))}
                </g>
                {[62, 110, 158].map((x) => (
                  <circle key={x} cx={x} cy="152" r="5" fill="#F3D26B" />
                ))}
              </g>
            )}
            {s >= 2 && (
              <g>
                <ellipse cx="82" cy="134" rx="15" ry="22" transform="rotate(-28 82 134)" fill="#EAA5B8" />
                <ellipse cx="138" cy="134" rx="15" ry="22" transform="rotate(28 138 134)" fill="#EAA5B8" />
                <ellipse cx="96" cy="130" rx="14" ry="23" transform="rotate(-12 96 130)" fill="#F2BED0" />
                <ellipse cx="124" cy="130" rx="14" ry="23" transform="rotate(12 124 130)" fill="#F2BED0" />
                <ellipse cx="110" cy="126" rx="15" ry="25" fill="#FAD7E3" />
              </g>
            )}
            {s >= 3 && (
              <g>
                <line x1="98" y1="114" x2="93" y2="70" stroke="#C9A882" strokeWidth="3" />
                <line x1="122" y1="114" x2="127" y2="70" stroke="#C9A882" strokeWidth="3" />
                <rect x="104" y="82" width="12" height="38" rx="4" fill="#F5D371" />
                <circle cx="110" cy="70" r="22" fill="#F8D878" fillOpacity="0.34" />
                <path d="M110 55C116 66 116 76 110 76C104 76 104 66 110 55Z" fill="#FFCB47" />
                {renderSparkles('#F5D67B')}
              </g>
            )}
          </g>
        );

      case 'valentine':
      case 'anniversary':
        return (
          <g>
            <polygon points="110,208 54,110 166,110" fill="#E4D2BA" />
            <polygon points="110,208 70,116 150,116" fill="#EFE2CF" />
            {s >= 1 && (
              <g fill="#4E7E5B">
                <ellipse cx="66" cy="96" rx="15" ry="28" transform="rotate(-34 66 96)" />
                <ellipse cx="154" cy="96" rx="15" ry="28" transform="rotate(34 154 96)" />
                <ellipse cx="90" cy="74" rx="13" ry="24" transform="rotate(-12 90 74)" fill="#5E916B" />
                <ellipse cx="130" cy="74" rx="13" ry="24" transform="rotate(12 130 74)" fill="#5E916B" />
                <ellipse cx="110" cy="68" rx="16" ry="28" />
              </g>
            )}
            {s >= 2 && (
              <g>
                {[
                  { x: 78, y: 100, c: '#C45368' },
                  { x: 142, y: 100, c: '#D87488' },
                  { x: 110, y: 82, c: '#B03D52' },
                  { x: 96, y: 112, c: '#E698A8' },
                  { x: 124, y: 112, c: '#C45368' },
                ].map((r, i) => (
                  <g key={i}>
                    <circle cx={r.x} cy={r.y} r="18" fill={r.c} />
                    <path d={`M${r.x - 7} ${r.y}C${r.x - 4} ${r.y - 7} ${r.x + 6} ${r.y - 6} ${r.x + 6} ${r.y + 2}`} stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.35" strokeLinecap="round" fill="none" />
                  </g>
                ))}
                {/* Baby's breath tiny white blossoms */}
                {[{ x: 64, y: 108 }, { x: 156, y: 106 }, { x: 94, y: 74 }, { x: 128, y: 74 }].map((b, i) => (
                  <circle key={i} cx={b.x} cy={b.y} r="4.5" fill="#FFFDF9" />
                ))}
              </g>
            )}
            {s >= 3 && (
              <g>
                <path d="M110 162L82 148V176L110 162Z" fill="#B84A5E" />
                <path d="M110 162L138 148V176L110 162Z" fill="#B84A5E" />
                <path d="M104 166L92 192M116 166L128 192" stroke="#B84A5E" strokeWidth="5" strokeLinecap="round" />
                <circle cx="110" cy="162" r="8" fill="#8C2F41" />
                {renderSparkles('#F2B2BF')}
              </g>
            )}
          </g>
        );

      case 'halloween':
        return (
          <g>
            <rect x="103" y="70" width="14" height="26" rx="5" fill="#4B6642" />
            <path d="M117 76C128 70 134 78 128 84" stroke="#5B7D4F" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <ellipse cx="110" cy="144" rx="70" ry="52" fill="#C96D33" />
            <ellipse cx="110" cy="144" rx="46" ry="52" fill="#D97C3E" />
            <ellipse cx="110" cy="144" rx="22" ry="52" fill="#E38A4B" />
            {s >= 1 && (
              <g fill="#2F2633">
                <polygon points="82,126 96,138 74,142" />
                <polygon points="138,126 124,138 146,142" />
              </g>
            )}
            {s >= 2 && (
              <path
                d="M78 162C94 178 126 178 142 162C132 168 120 168 110 164C100 168 88 168 78 162Z"
                fill="#2F2633"
              />
            )}
            {s >= 3 && (
              <g>
                <polygon points="82,128 94,138 76,141" fill="#F8D26A" />
                <polygon points="138,128 126,138 144,141" fill="#F8D26A" />
                <ellipse cx="110" cy="144" rx="78" ry="60" fill="#F8D26A" fillOpacity="0.16" />
                {renderSparkles('#F8D26A')}
              </g>
            )}
          </g>
        );

      case 'chinese_new_year':
        return (
          <g>
            <line x1="110" y1="22" x2="110" y2="54" stroke="#D9AE53" strokeWidth="4" />
            <ellipse cx="110" cy="116" rx="60" ry="54" fill="#B5302E" />
            <rect x="78" y="54" width="64" height="14" rx="4" fill="#D9AE53" />
            <rect x="78" y="164" width="64" height="14" rx="4" fill="#D9AE53" />
            {s >= 1 && (
              <g stroke="#D9AE53" strokeWidth="2.5" fill="none">
                <ellipse cx="110" cy="116" rx="38" ry="52" />
                <ellipse cx="110" cy="116" rx="18" ry="52" />
              </g>
            )}
            {s >= 2 && (
              <g>
                <rect x="92" y="98" width="36" height="36" rx="4" transform="rotate(45 110 116)" fill="#D9AE53" />
                <rect x="99" y="105" width="22" height="22" rx="2" transform="rotate(45 110 116)" stroke="#9E2A2B" strokeWidth="2" fill="none" />
                <circle cx="110" cy="116" r="5" fill="#9E2A2B" />
              </g>
            )}
            {s >= 3 && (
              <g>
                <line x1="110" y1="178" x2="110" y2="208" stroke="#D9AE53" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="97" y1="178" x2="92" y2="204" stroke="#C9413B" strokeWidth="3.8" strokeLinecap="round" />
                <line x1="123" y1="178" x2="128" y2="204" stroke="#C9413B" strokeWidth="3.8" strokeLinecap="round" />
                <circle cx="110" cy="116" r="72" fill="#F2CE6B" fillOpacity="0.16" />
                {renderSparkles('#F2CE6B')}
              </g>
            )}
          </g>
        );

      default:
        return (
          <g>
            <rect x="44" y="98" width="132" height="92" rx="16" fill="#F4EBE0" stroke="#D8CCB9" strokeWidth="2.5" />
            <path d="M46 108L110 154L174 108" stroke="#D2C2AB" strokeWidth="2.5" fill="none" />
            {s >= 1 && (
              <g>
                <ellipse cx="76" cy="86" rx="17" ry="24" transform="rotate(-22 76 86)" fill="#5B8F67" />
                <ellipse cx="144" cy="86" rx="17" ry="24" transform="rotate(22 144 86)" fill="#5B8F67" />
                <ellipse cx="110" cy="76" rx="14" ry="22" fill="#6DA37A" />
              </g>
            )}
            {s >= 2 && (
              <g>
                <circle cx="90" cy="78" r="16" fill="#E69AA4" />
                <circle cx="130" cy="78" r="16" fill="#DFC178" />
                <circle cx="110" cy="64" r="18" fill="#FFFFFF" stroke="#E2D8C8" strokeWidth="1.5" />
                <circle cx="110" cy="64" r="6" fill="#DFC178" />
                <circle cx="72" cy="90" r="5" fill="#FFFDF9" />
                <circle cx="148" cy="90" r="5" fill="#FFFDF9" />
              </g>
            )}
            {s >= 3 && (
              <g>
                <path d="M110 148L88 138V158L110 148ZM110 148L132 138V158L110 148Z" fill="#DFC178" />
                <circle cx="110" cy="148" r="16" fill="#C46476" />
                <path
                  d="M110 156C110 156 101 150 101 145C101 142 103.5 140 106 140C107.8 140 109.2 141 110 142.5C110.8 141 112.2 140 114 140C116.5 140 119 142 119 145C119 150 110 156 110 156Z"
                  fill="#FFF8F5"
                />
                {renderSparkles('#E5C675')}
              </g>
            )}
          </g>
        );
    }
  };

  return (
    <svg
      ref={ref}
      viewBox="0 0 220 220"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      aria-label={`Festival decoration stage ${s} of 3`}
    >
      {renderSymbol()}
    </svg>
  );
});
