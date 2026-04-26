import { cn } from "@/lib/utils";

interface ScoreBadgeProps {
  score: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function ScoreBadge({ score, size = "md", className }: ScoreBadgeProps) {
  const tier = score >= 80 ? "high" : score >= 61 ? "mid" : "low";
  const cls = tier === "high" ? "score-high" : tier === "mid" ? "score-mid" : "score-low";
  const sizeCls =
    size === "sm" ? "h-6 px-1.5 text-[10px]" : size === "lg" ? "h-9 px-3 text-sm" : "h-7 px-2 text-xs";
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center gap-1 rounded-md font-mono font-semibold tabular-nums",
        sizeCls,
        cls,
        className
      )}
    >
      <span className="opacity-60">AI</span>
      <span>{score}</span>
    </span>
  );
}
