import React from 'react';
import { Package } from 'lucide-react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

interface GlassEmptyStateProps {
  title: string;
  description?: string;
  className?: string;
}

export const GlassEmptyState: React.FC<GlassEmptyStateProps> = ({ title, description, className }) => (
  <div style={glassStyles} className={cn('p-8 text-center', className)}>
    <div style={glassStyles} className="inline-flex items-center justify-center w-16 h-16 mb-4">
      <Package size={32} className="text-foreground/50" />
    </div>
    <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
    {description ? <p className="text-sm text-foreground/70">{description}</p> : null}
  </div>
);
