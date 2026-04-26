import { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick?: () => void;
    navigateTo?: string;
    icon?: LucideIcon;
  };
  secondaryAction?: {
    label: string;
    onClick?: () => void;
    navigateTo?: string;
  };
  steps?: Array<{
    number: number;
    label: string;
    active?: boolean;
    done?: boolean;
  }>;
  className?: string;
  children?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  steps,
  className,
  children,
}: EmptyStateProps) {
  const navigate = useNavigate();

  return (
    <div className={cn("flex flex-col items-center justify-center py-16 px-6 text-center", className)}>
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-500 mb-5 ring-1 ring-sky-500/20">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-display font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-md leading-relaxed mb-6">{description}</p>

      {steps && steps.length > 0 && (
        <div className="flex items-center gap-3 mb-6 flex-wrap justify-center">
          {steps.map((step, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                step.done ? "bg-emerald-500/20 text-emerald-500 ring-1 ring-emerald-500/30" :
                step.active ? "bg-sky-500/20 text-sky-500 ring-1 ring-sky-500/30 animate-pulse" :
                "bg-secondary/60 text-muted-foreground ring-1 ring-border/40"
              )}>
                {step.done ? "✓" : step.number}
              </div>
              <span className={cn(
                "text-xs font-medium",
                step.done ? "text-emerald-500" :
                step.active ? "text-sky-500" : "text-muted-foreground"
              )}>
                {step.label}
              </span>
              {i < steps.length - 1 && (
                <span className="text-muted-foreground/30 mx-1">→</span>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 justify-center">
        {action && (
          <Button
            onClick={action.onClick ?? (() => action.navigateTo && navigate(action.navigateTo))}
            className="gap-2 bg-sky-600 hover:bg-sky-700 text-white h-10 px-6"
          >
            {action.icon && <action.icon className="h-4 w-4" />}
            {action.label}
          </Button>
        )}
        {secondaryAction && (
          <Button
            variant="outline"
            onClick={secondaryAction.onClick ?? (() => secondaryAction.navigateTo && navigate(secondaryAction.navigateTo))}
            className="h-10 px-6"
          >
            {secondaryAction.label}
          </Button>
        )}
      </div>

      {children}
    </div>
  );
}
