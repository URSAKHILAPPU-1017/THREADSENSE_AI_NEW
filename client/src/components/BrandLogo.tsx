import React from "react";

export interface BrandLogoProps {
  variant?: "full" | "symbol";
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "hero";
  className?: string;
  style?: React.CSSProperties;
  showTagline?: boolean;
  showSubtitle?: boolean;
  onClick?: () => void;
}

export function BrandLogo({
  variant = "full",
  size = "md",
  className = "",
  style,
  showTagline = false,
  showSubtitle = false,
  onClick,
}: BrandLogoProps) {
  const isSymbol = variant === "symbol";
  const src = isSymbol ? "/threadsense-symbol-transparent.png" : "/threadsense-logo-transparent.png";
  const alt = "THREADSENSE AI";

  const sizeClasses = {
    xs: "h-6 w-auto",
    sm: "h-8 w-auto",
    md: "h-11 w-auto",
    lg: "h-16 w-auto",
    xl: "h-24 w-auto",
    hero: "h-36 max-w-full w-auto",
  };

  const imageElement = (
    <img
      src={src}
      alt={alt}
      loading="eager"
      decoding="async"
      className={`brand-logo-img brand-logo-img--${variant} ${sizeClasses[size]} object-contain select-none transition-transform duration-300 ${
        onClick ? "cursor-pointer hover:scale-[1.02]" : ""
      } ${className}`}
      style={style}
    />
  );

  if (!showTagline && !showSubtitle) {
    return onClick ? (
      <button
        type="button"
        onClick={onClick}
        className="brand-logo-button focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-lg p-1"
        aria-label="THREADSENSE AI Home"
      >
        {imageElement}
      </button>
    ) : (
      imageElement
    );
  }

  return (
    <div
      className={`brand-logo-wrapper flex flex-col items-center justify-center ${
        onClick ? "cursor-pointer" : ""
      }`}
      onClick={onClick}
    >
      {imageElement}
      {showTagline && (
        <p className="brand-logo-tagline text-xs font-medium text-slate-300 tracking-wide mt-2 text-center">
          Where Your Style Meets Intelligence.
        </p>
      )}
      {showSubtitle && (
        <p className="brand-logo-subtitle text-[11px] font-normal text-slate-400/80 tracking-normal mt-1 text-center">
          AI Personal Stylist • Digital Wardrobe • Fashion Intelligence
        </p>
      )}
    </div>
  );
}

export default BrandLogo;
