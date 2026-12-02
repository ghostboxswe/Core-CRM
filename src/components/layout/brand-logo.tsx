import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
};

const sizes = {
  sm: 32,
  md: 40,
  lg: 120,
} as const;

export function BrandLogo({
  size = "md",
  showText = true,
  className,
}: BrandLogoProps) {
  const dimension = sizes[size];

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Image
        src="/logo.png"
        alt="Core Support Peer Solutions"
        width={dimension}
        height={dimension}
        className="shrink-0 rounded-full"
        priority={size === "lg"}
      />
      {showText && (
        <div className="min-w-0">
          <p
            className={cn(
              "font-semibold text-white",
              size === "lg" ? "text-lg" : "text-sm"
            )}
          >
            Core Support
          </p>
          <p
            className={cn(
              "text-brand-teal-muted",
              size === "lg" ? "text-sm" : "text-xs"
            )}
          >
            Peer Solutions CRM
          </p>
        </div>
      )}
    </div>
  );
}
