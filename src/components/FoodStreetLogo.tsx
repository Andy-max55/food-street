import React from "react";

interface FoodStreetLogoProps {
  className?: string;
  compact?: boolean;
  darkText?: boolean;
}

/**
 * Logo Food Street — Style Soft Contemporary (Plus Jakarta Sans Semi-Bold + point Rouge Carmin #C8232C).
 */
export function FoodStreetLogo({
  className = "",
  compact = false,
  darkText = true,
}: FoodStreetLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="flex flex-col leading-none">
        <div className="flex items-baseline gap-1">
          <span
            className={`font-sans font-bold tracking-[-0.03em] text-xl sm:text-2xl ${
              darkText ? "text-[#18181B]" : "text-[#FBFBF9]"
            }`}
          >
            Food Street
          </span>
          <span
            className="inline-block w-2 h-2 rounded-full bg-[#C8232C]"
            aria-hidden="true"
          />
        </div>

        {!compact && (
          <span
            className={`text-[11px] font-medium tracking-wide mt-0.5 ${
              darkText ? "text-[#6B6B68]" : "text-zinc-400"
            }`}
          >
            Évry • Gare Bras de Fer
          </span>
        )}
      </div>
    </div>
  );
}
