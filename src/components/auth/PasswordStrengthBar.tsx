import { cn } from "@/lib/utils";

interface Props {
  password: string;
}

function getStrength(pw: string): { level: "weak" | "medium" | "strong"; percent: number; label: string } {
  if (!pw || pw.length < 6 || !/\d/.test(pw)) {
    return { level: "weak", percent: 33, label: "Weak" };
  }
  if (pw.length >= 10 && /\d/.test(pw) && /[^a-zA-Z0-9]/.test(pw)) {
    return { level: "strong", percent: 100, label: "Strong" };
  }
  return { level: "medium", percent: 66, label: "Medium" };
}

const colors: Record<string, string> = {
  weak: "bg-destructive",
  medium: "bg-amber-500",
  strong: "bg-green-500",
};

const textColors: Record<string, string> = {
  weak: "text-destructive",
  medium: "text-amber-600",
  strong: "text-green-600",
};

export function PasswordStrengthBar({ password }: Props) {
  if (!password) return null;
  const { level, percent, label } = getStrength(password);

  return (
    <div className="space-y-1">
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-300", colors[level])}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className={cn("text-xs font-medium", textColors[level])}>{label}</p>
    </div>
  );
}
