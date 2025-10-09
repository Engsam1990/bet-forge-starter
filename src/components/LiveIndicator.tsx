import { Badge } from "@/components/ui/badge";

export default function LiveIndicator() {
  return (
    <Badge className="bg-destructive text-destructive-foreground animate-pulse-glow">
      <span className="flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
        </span>
        LIVE
      </span>
    </Badge>
  );
}
