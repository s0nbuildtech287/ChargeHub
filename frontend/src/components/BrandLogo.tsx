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
            x1="4"
            y1="4"
            x2="60"
            y2="60"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="55%" stopColor="#059669" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
        </defs>
        {/* Rounded Squircle Badge */}
        <rect
          x="4"
          y="4"
          width="56"
          height="56"
          rx="16"
          fill={`url(#${gradId})`}
        />
        <rect
          x="5"
          y="5"
          width="54"
          height="54"
          rx="15"
          stroke="#A7F3D0"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        {/* Open "C" Power Arc */}
        <path
          d="M44.5 21.5A16 16 0 1 0 44.5 42.5"
          stroke="#FFFFFF"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        {/* Center EV Lightning Bolt */}
        <path
          d="M35.5 18.5L24.5 33h7.8l-2.3 12.5L41.5 31h-7.8l1.8-12.5Z"
          fill="#ECFDF5"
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
