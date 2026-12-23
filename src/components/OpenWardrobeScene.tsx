import { motion } from 'motion/react';
import type { BearOutfitSelection, FestivalConfig } from '../types';
import { BearMascot } from './BearMascot';

interface OpenWardrobeSceneProps {
  festival: FestivalConfig;
  outfit: BearOutfitSelection;
}

/**
 * Consistent storybook open wooden wardrobe shown as the very first screen
 * whenever a receiver enters a 4-digit PIN across ALL 17 festival editions.
 */
export function OpenWardrobeScene({ festival, outfit }: OpenWardrobeSceneProps) {
  const accent = festival.palette.accent;
  const gold = festival.palette.gold;
  const heart = festival.palette.heart;

  return (
    <div className="relative mx-auto w-full max-w-[440px] pt-3 pb-2 select-none">
      {/* Warm outer stage glow */}
      <div
        className="pointer-events-none absolute inset-x-10 top-6 bottom-6 rounded-full blur-2xl opacity-35"
        style={{ backgroundColor: gold }}
        aria-hidden="true"
      />

      <div className="relative flex items-stretch justify-center">
        {/* LEFT SWUNG-OPEN WARDROBE DOOR */}
        <motion.div
          initial={{ rotateY: 75, opacity: 0.5 }}
          animate={{ rotateY: 0, opacity: 1 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-14 sm:w-[74px] shrink-0 origin-right rounded-l-2xl border-y-2 border-l-2 border-[#C8B296] bg-gradient-to-l from-[#E8DAC6] to-[#F3E9DA] shadow-md flex flex-col justify-between p-2 sm:p-2.5 my-3"
        >
          {/* Upper recessed door panel + tiny oval mirror */}
          <div className="h-[46%] rounded-lg border border-[#D4C0A6] bg-[#EFE3D1] flex items-center justify-center p-1">
            <div className="h-full w-full rounded-full border border-[#D6B87A] bg-gradient-to-br from-white/80 via-[#F8F4EE] to-[#E6DCCD]" />
          </div>
          {/* Lower recessed door panel */}
          <div className="h-[42%] rounded-lg border border-[#D4C0A6] bg-[#EFE3D1] flex flex-col items-center justify-center gap-1.5">
            <span className="h-1 w-6 rounded-full bg-[#D8C5AC]" />
            <span className="h-1 w-4 rounded-full bg-[#D8C5AC]" />
          </div>
          {/* Brass knob + tiny festival ribbon */}
          <div className="absolute left-1.5 top-1/2 -translate-y-1/2 flex items-center">
            <span className="h-3 w-3 rounded-full bg-[#C9A45C] shadow-xs ring-1 ring-[#9E7B38]" />
          </div>
        </motion.div>

        {/* CENTER OPEN WARDROBE CABINET */}
        <div className="relative z-20 flex-1 max-w-[292px] rounded-t-3xl rounded-b-2xl border-2 border-[#BFA88B] bg-[#DFCBB2] p-2.5 shadow-xl">
          {/* Decorative Top Crown Molding */}
          <div className="absolute -top-3 inset-x-2 h-4 rounded-t-2xl border-2 border-[#BFA88B] bg-gradient-to-b from-[#EFE3D2] to-[#DEC9AE] shadow-xs" />

          {/* Tiny crest emblem on top molding */}
          <div
            className="absolute -top-4 left-1/2 -translate-x-1/2 flex h-5 w-10 items-center justify-center rounded-full border border-[#C5A35D] bg-[#FAF6F0] text-[9px] font-mono font-semibold text-[#5C4938] shadow-xs"
            aria-hidden="true"
          >
            c16
          </div>

          {/* Warm Fairy Light String draped across the open top */}
          <svg
            viewBox="0 0 260 36"
            className="pointer-events-none absolute top-1 left-2 right-2 z-30 w-[calc(100%-16px)] overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M2 6C56 28 204 28 258 6"
              stroke="#9C8468"
              strokeWidth="1.6"
              fill="none"
            />
            {[
              { x: 26, y: 13 },
              { x: 64, y: 20 },
              { x: 106, y: 23 },
              { x: 154, y: 23 },
              { x: 196, y: 20 },
              { x: 234, y: 13 },
            ].map((b, idx) => (
              <g key={b.x}>
                <circle
                  cx={b.x}
                  cy={b.y + 3}
                  r="8"
                  fill={idx % 2 === 0 ? '#FFE799' : heart}
                  fillOpacity="0.34"
                />
                <circle
                  cx={b.x}
                  cy={b.y + 3}
                  r="3.2"
                  fill={idx % 2 === 0 ? '#FFF7D1' : '#FFFFFF'}
                />
              </g>
            ))}
          </svg>

          {/* Interior Wallpaper Backdrop */}
          <div className="relative overflow-hidden rounded-2xl border border-[#CBB69A] bg-[#FAF4EB] pt-7 pb-3 px-2">
            {/* Subtle vertical cozy wallpaper stripes */}
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, transparent, transparent 18px, rgba(186, 162, 132, 0.22) 18px, rgba(186, 162, 132, 0.22) 20px)',
              }}
              aria-hidden="true"
            />

            {/* Top Wooden Shelf with Hatbox & Folded Sweaters */}
            <div className="relative z-10 mx-1 mb-2 flex items-end justify-between border-b-[3px] border-[#CBB496] pb-1 px-2">
              {/* Mini folded clothes stack (left) */}
              <div className="flex flex-col items-start gap-0.5">
                <span className="h-2 w-8 rounded-xs" style={{ backgroundColor: heart }} />
                <span className="h-2 w-10 rounded-xs bg-[#E8DAC6]" />
                <span className="h-2 w-11 rounded-xs" style={{ backgroundColor: accent, opacity: 0.78 }} />
              </div>
              {/* Mini round hatbox (center-right) */}
              <div className="flex items-end gap-2">
                <div className="relative h-6 w-9 rounded-sm bg-[#F2E6D8] border border-[#D4C0A6]">
                  <div className="h-1.5 w-full rounded-t-sm" style={{ backgroundColor: accent }} />
                  <div className="mx-auto mt-1 h-2 w-2 rounded-full" style={{ backgroundColor: gold }} />
                </div>
                {/* Tiny potted sprig */}
                <div className="flex flex-col items-center">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#62906C]" />
                  <span className="h-2.5 w-4 rounded-b-sm bg-[#C98E6B]" />
                </div>
              </div>
            </div>

            {/* Brass Hanging Rod + Mini Hangers on both sides */}
            <div className="relative z-10 mx-2 h-1.5 rounded-full bg-gradient-to-b from-[#DFC178] to-[#B08A3C] shadow-xs">
              {/* Left hanging mini sweater */}
              <div className="absolute left-2 top-1.5 flex flex-col items-center opacity-80">
                <span className="h-2 w-0.5 bg-[#9C8468]" />
                <div
                  className="h-7 w-7 rounded-t-md rounded-b-xs border border-black/5"
                  style={{ backgroundColor: heart }}
                />
              </div>
              {/* Right hanging mini coat */}
              <div className="absolute right-2 top-1.5 flex flex-col items-center opacity-80">
                <span className="h-2 w-0.5 bg-[#9C8468]" />
                <div
                  className="h-8 w-7 rounded-t-md rounded-b-xs border border-black/5"
                  style={{ backgroundColor: accent }}
                />
              </div>
            </div>

            {/* Center Stage: Live Customized c16.29 Bear */}
            <div className="relative z-20 flex flex-col items-center justify-center pt-1">
              <motion.div
                key={`${outfit.hat}-${outfit.face}-${outfit.top}-${outfit.neck}-${outfit.prop}`}
                initial={{ scale: 0.95, y: 2 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <BearMascot festival={festival} outfit={outfit} size={208} />
              </motion.div>

              {/* Soft woven oval rug beneath the bear */}
              <div
                className="-mt-4 h-5 w-44 rounded-full border border-dashed opacity-75"
                style={{
                  backgroundColor: festival.palette.surface,
                  borderColor: gold,
                }}
                aria-hidden="true"
              />
            </div>

            {/* Warm wooden floor strip */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[#D8C1A5]/65 to-transparent" />
          </div>

          {/* Bottom Wardrobe Drawer */}
          <div className="mt-2 grid grid-cols-2 gap-2 px-0.5">
            <div className="flex h-6 items-center justify-center rounded-lg border border-[#C6AE90] bg-[#EFE3D2]">
              <span className="h-2 w-2 rounded-full bg-[#C9A45C]" />
            </div>
            <div className="flex h-6 items-center justify-center rounded-lg border border-[#C6AE90] bg-[#EFE3D2]">
              <span className="h-2 w-2 rounded-full bg-[#C9A45C]" />
            </div>
          </div>

          {/* Little Wooden Feet */}
          <div className="pointer-events-none absolute -bottom-2 left-5 h-2.5 w-6 rounded-b-md bg-[#A98E6F]" />
          <div className="pointer-events-none absolute -bottom-2 right-5 h-2.5 w-6 rounded-b-md bg-[#A98E6F]" />
        </div>

        {/* RIGHT SWUNG-OPEN WARDROBE DOOR */}
        <motion.div
          initial={{ rotateY: -75, opacity: 0.5 }}
          animate={{ rotateY: 0, opacity: 1 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-14 sm:w-[74px] shrink-0 origin-left rounded-r-2xl border-y-2 border-r-2 border-[#C8B296] bg-gradient-to-r from-[#E8DAC6] to-[#F3E9DA] shadow-md flex flex-col justify-between p-2 sm:p-2.5 my-3"
        >
          {/* Upper recessed door panel + cute accessory hooks */}
          <div className="h-[46%] rounded-lg border border-[#D4C0A6] bg-[#EFE3D1] flex flex-col items-center justify-center gap-2 p-1">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#C9A45C]" />
              <span className="h-2 w-2 rounded-full bg-[#C9A45C]" />
            </div>
            <span className="h-6 w-3 rounded-full opacity-75" style={{ backgroundColor: accent }} />
          </div>
          {/* Lower recessed door panel */}
          <div className="h-[42%] rounded-lg border border-[#D4C0A6] bg-[#EFE3D1] flex flex-col items-center justify-center gap-1.5">
            <span className="h-1 w-6 rounded-full bg-[#D8C5AC]" />
            <span className="h-1 w-4 rounded-full bg-[#D8C5AC]" />
          </div>
          {/* Brass knob */}
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center">
            <span className="h-3 w-3 rounded-full bg-[#C9A45C] shadow-xs ring-1 ring-[#9E7B38]" />
          </div>
        </motion.div>
      </div>
    </div>
  );
}
