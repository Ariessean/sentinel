import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div>
        {eyebrow && (
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-primary uppercase">{eyebrow.split("\u00b7")[0]?.trim()}</span>
            {eyebrow.includes("\u00b7") && (
              <>
                <span className="text-muted-foreground/40">\u00b7</span>
                <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-muted-foreground/60 uppercase">{eyebrow.split("\u00b7").slice(1).join("\u00b7").trim()}</span>
              </>
            )}
          </div>
        )}
        <h1 className="font-heading text-3xl font-normal text-foreground tracking-wide sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-xl text-[13px] text-muted-foreground leading-relaxed">{description}</p>
        )}
      </div>
      {actions && <div className="mt-3 flex gap-2 sm:mt-0">{actions}</div>}
    </div>
  );
}
