import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GlassBreadcrumbProps {
  items: string[];
  className?: string;
}

export const GlassBreadcrumb: React.FC<GlassBreadcrumbProps> = ({ items, className }) => (
  <nav className={cn('flex items-center gap-2', className)}>
    {items.map((item, index) => (
      <React.Fragment key={index}>
        <span
          className={cn(
            'text-sm',
            index === items.length - 1 ? 'text-foreground font-medium' : 'text-foreground/70'
          )}
        >
          {item}
        </span>
        {index < items.length - 1 ? (
          <ChevronRight size={14} className="text-foreground/50" />
        ) : null}
      </React.Fragment>
    ))}
  </nav>
);
