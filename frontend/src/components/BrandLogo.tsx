import { useId } from "react";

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
  const gradId = useId();
  const s = SIZES[size];

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="8"
            y1="4"
            x2="56"
            y2="60"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="55%" stopColor="#059669" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
        </defs>
        <path
          d="M32 4C18.745 4 8 14.745 8 28c0 15.2 19.6 30.2 22.7 32.5a2.2 2.2 0 0 0 2.6 0C36.4 58.2 56 43.2 56 28 56 14.745 45.255 4 32 4Z"
          fill={`url(#${gradId})`}
        />
        <rect x="25" y="14" width="3.6" height="6.5" rx="1.8" fill="#ECFDF5" />
        <rect x="35.4" y="14" width="3.6" height="6.5" rx="1.8" fill="#ECFDF5" />
        <path
          d="M34.2 21.5L22.5 34.5h9.2l-2.3 11.5L41.5 32.5h-9.2l1.9-11Z"
          fill="#FFFFFF"
        />
      </svg>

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
