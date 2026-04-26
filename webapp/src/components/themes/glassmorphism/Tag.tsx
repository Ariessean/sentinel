import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

interface GlassTagProps {
  children: React.ReactNode;
  onRemove?: () => void;
  className?: string;
}

export const GlassTag: React.FC<GlassTagProps> = ({ children, onRemove, className }) => (
  <span
    style={glassStyles}
    className={cn('inline-flex items-center gap-1 px-3 py-1 text-sm text-foreground', className)}
  >
    {children}
    {onRemove ? (
      <button onClick={onRemove} className="hover:bg-black/10 dark:hover:bg-white/10 rounded-full p-0.5 transition-all">
        <X size={14} />
      </button>
    ) : null}
  </span>
);
