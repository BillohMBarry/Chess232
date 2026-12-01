import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatPlayerInitials } from "@/lib/format/formatPlayerDisplay";
import { cn } from "@/lib/utils";

interface PlayerAvatarProperties {
  fullName: string;
  avatarUrl: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  highlightedBorder?: boolean;
  className?: string;
}

const avatarDimensionClasses: Record<
  NonNullable<PlayerAvatarProperties["size"]>,
  string
> = {
  sm: "size-9 type-label-sm",
  md: "size-10 type-label-md",
  lg: "size-14 type-headline-sm",
  xl: "size-16 md:size-24 type-headline-md",
};

export function PlayerAvatar({
  fullName,
  avatarUrl,
  size = "sm",
  highlightedBorder = false,
  className,
}: PlayerAvatarProperties) {
  const playerInitials = formatPlayerInitials(fullName);

  return (
    <Avatar
      className={cn(
        "rounded-full shrink-0",
        highlightedBorder
          ? "border-2 border-accent"
          : "border border-outline-variant",
        avatarDimensionClasses[size],
        className
      )}
    >
      {avatarUrl ? (
        <AvatarImage
          src={avatarUrl}
          alt={fullName}
          className="object-cover"
        />
      ) : null}
      <AvatarFallback className="bg-surface-container-high text-primary font-label font-bold">
        {playerInitials}
      </AvatarFallback>
    </Avatar>
  );
}
