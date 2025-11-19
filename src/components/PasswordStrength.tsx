import { useMemo } from "react";
import { Progress } from "@/components/ui/progress";

interface PasswordStrengthProps {
  password: string;
}

export default function PasswordStrength({ password }: PasswordStrengthProps) {
  const strength = useMemo(() => {
    if (!password) return { score: 0, label: "", color: "" };

    let score = 0;
    
    // Length check
    if (password.length >= 8) score += 20;
    if (password.length >= 12) score += 10;
    if (password.length >= 16) score += 10;
    
    // Character variety
    if (/[a-z]/.test(password)) score += 15;
    if (/[A-Z]/.test(password)) score += 15;
    if (/[0-9]/.test(password)) score += 15;
    if (/[^a-zA-Z0-9]/.test(password)) score += 15;

    // Get label and color
    let label = "";
    let color = "";
    
    if (score < 30) {
      label = "Weak";
      color = "bg-destructive";
    } else if (score < 60) {
      label = "Fair";
      color = "bg-warning";
    } else if (score < 80) {
      label = "Good";
      color = "bg-primary";
    } else {
      label = "Strong";
      color = "bg-success";
    }

    return { score, label, color };
  }, [password]);

  if (!password) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Password strength:</span>
        <span className={`font-medium ${
          strength.label === "Weak" ? "text-destructive" :
          strength.label === "Fair" ? "text-warning" :
          strength.label === "Good" ? "text-primary" :
          "text-success"
        }`}>
          {strength.label}
        </span>
      </div>
      <Progress value={strength.score} className="h-2" indicatorClassName={strength.color} />
      <p className="text-xs text-muted-foreground">
        Use 12+ characters with a mix of letters, numbers & symbols
      </p>
    </div>
  );
}
