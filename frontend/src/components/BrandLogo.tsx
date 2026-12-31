interface BrandLogoProps {
  variant?: "mark" | "full";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: { icon: 28, text: "text-base" },
  md: { icon: 34, text: "text-lg" },
  lg: { icon: 42, text: "text-xl" },
};

export function BrandLogo({
  variant = "full",
  size = "md",
  className = "",
}: BrandLogoProps) {
  const s = SIZES[size];

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-mark.png"
        alt="ChargeHub"
        width={s.icon}
        height={s.icon}
        className="shrink-0 object-contain"
      />

      {variant === "full" && (
        <span
          className={`${s.text} font-extrabold tracking-tight text-slate-900 dark:text-slate-50`}
        >
          Charge<span className="text-emerald-600 dark:text-emerald-400">Hub</span>
        </span>
      )}
    </span>
  );
}
