import { cn } from "@/lib/utils";

interface ChessKnightMarkProperties {
  size?: "sm" | "md";
  className?: string;
}

export function ChessKnightMark({
  size = "md",
  className,
}: ChessKnightMarkProperties) {
  const containerSizeClass = size === "sm" ? "w-8 h-8" : "w-9 h-9";
  const iconSizeClass = size === "sm" ? "w-4 h-4" : "w-5 h-5";

  return (
    <div
      className={cn(
        "rounded-[8px]  text-on-primary flex items-center justify-center shrink-0",
        containerSizeClass,
        className
      )}
      aria-hidden="true"
    >
      <img width="100" height="100" src="https://img.icons8.com/comic/100/knight.png" alt="knight" />
      {/* <svg viewBox="0 0 24 24" className={cn("fill-current", iconSizeClass)}>
        <path d="M19 22H5v-2h14v2M13 2c-1.25 0-2.42.62-3.11 1.66L7 8l2 1 1-1v3l-4 3v3h12v-3l-2-2.5V8c0-2.5-1.3-4.67-3-6z" />
      </svg> */}
    </div>
  );
}
