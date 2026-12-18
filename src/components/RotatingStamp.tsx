import React from "react";

/**
 * Badge Rotatif "100% HALAL" — Version Apple Liquid Glass.
 */
export function RotatingStamp({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full apple-glass-pill flex items-center justify-center select-none hover:scale-105 transition-transform duration-300 ${className}`}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full animate-[spin_18s_linear_infinite]"
      >
        <defs>
          <path
            id="halalSoftCirclePath"
            d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
          />
        </defs>
        <text
          fill="#18181B"
          className="font-sans font-semibold uppercase tracking-[0.14em]"
          fontSize="7.4"
        >
          <textPath href="#halalSoftCirclePath" startOffset="0%">
            • 100% HALAL • FAIT MINUTE • GARE BRAS DE FER • ÉVRY 
          </textPath>
        </text>
      </svg>

      {/* Centre fixe du badge */}
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-sans font-bold text-lg sm:text-xl tracking-[-0.03em] text-[#C8232C]">
          100%
        </span>
        <span className="font-sans text-[10px] font-bold uppercase tracking-[0.16em] text-[#18181B] mt-0.5">
          HALAL
        </span>
      </div>
    </div>
  );
}
