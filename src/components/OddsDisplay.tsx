import React, { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";

interface OddsDisplayProps {
  initialOdd: number;
  outcomeId: string;
  className?: string;
}

export default function OddsDisplay({ initialOdd, outcomeId, className }: OddsDisplayProps) {
  const [odd, setOdd] = useState(initialOdd);
  const [isUpdated, setIsUpdated] = useState(false);

  useEffect(() => {
    if (initialOdd !== odd) {
      setOdd(initialOdd);
      setIsUpdated(true);
      
      // Reset the animation after a short delay
      const timer = setTimeout(() => {
        setIsUpdated(false);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [initialOdd, odd]);

  return (
    <Badge
      variant={isUpdated ? "destructive" : "outline"}
      className={`font-bold transition-colors duration-300 ${className} ${
        isUpdated ? 'animate-pulse' : ''
      }`}
    >
      @{odd.toFixed(2)}
    </Badge>
  );
}