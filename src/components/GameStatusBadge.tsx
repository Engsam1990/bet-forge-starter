import { Badge } from "@/components/ui/badge";
import { Clock, Zap } from "lucide-react";

interface GameStatusBadgeProps {
  startsAt: string;
}

export default function GameStatusBadge({ startsAt }: GameStatusBadgeProps) {
  const now = new Date();
  const gameTime = new Date(startsAt);
  const diffMinutes = Math.floor((gameTime.getTime() - now.getTime()) / (1000 * 60));
  const diffHours = Math.floor(diffMinutes / 60);

  // Game already started (within last 3 hours)
  if (diffMinutes < 0 && diffMinutes > -180) {
    return (
      <Badge className="bg-destructive text-destructive-foreground animate-pulse-glow">
        <Zap className="h-3 w-3 mr-1" />
        LIVE
      </Badge>
    );
  }

  // Starting within 30 minutes
  if (diffMinutes >= 0 && diffMinutes <= 30) {
    return (
      <Badge className="bg-warning text-warning-foreground animate-pulse">
        <Clock className="h-3 w-3 mr-1" />
        Starting Soon
      </Badge>
    );
  }

  // Starting within 2 hours
  if (diffMinutes > 30 && diffHours < 2) {
    return (
      <Badge variant="outline" className="border-primary text-primary">
        <Clock className="h-3 w-3 mr-1" />
        {diffHours > 0 ? `${diffHours}h ${diffMinutes % 60}m` : `${diffMinutes}m`}
      </Badge>
    );
  }

  // Upcoming
  return (
    <Badge variant="secondary">
      <Clock className="h-3 w-3 mr-1" />
      {diffHours < 24 ? `${diffHours}h` : `${Math.floor(diffHours / 24)}d`}
    </Badge>
  );
}
