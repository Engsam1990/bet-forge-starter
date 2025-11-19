import { useState, useEffect } from "react";
import { Clock } from "lucide-react";

interface CountdownTimerProps {
  startsAt: string;
  className?: string;
}

export default function CountdownTimer({ startsAt, className = "" }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const gameTime = new Date(startsAt);
      const diff = gameTime.getTime() - now.getTime();

      if (diff < 0) {
        // Game has started
        const elapsed = Math.abs(diff);
        const minutes = Math.floor(elapsed / (1000 * 60));
        const hours = Math.floor(minutes / 60);
        
        if (hours > 0) {
          setTimeLeft(`${hours}h ${minutes % 60}m elapsed`);
        } else {
          setTimeLeft(`${minutes}m elapsed`);
        }
      } else {
        // Game hasn't started
        const totalMinutes = Math.floor(diff / (1000 * 60));
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        const days = Math.floor(hours / 24);

        if (days > 0) {
          setTimeLeft(`${days}d ${hours % 24}h`);
        } else if (hours > 0) {
          setTimeLeft(`${hours}h ${minutes}m`);
        } else {
          setTimeLeft(`${minutes}m`);
        }
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [startsAt]);

  return (
    <div className={`flex items-center gap-1 text-muted-foreground text-sm ${className}`}>
      <Clock className="h-3.5 w-3.5" />
      <span>{timeLeft}</span>
    </div>
  );
}
