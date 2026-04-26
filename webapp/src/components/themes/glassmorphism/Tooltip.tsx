import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

interface GlassTooltipProps {
  content: string;
  className?: string;
}

export const GlassTooltip: React.FC<GlassTooltipProps> = ({ content, className }) => {
  const [show, setShow] = useState(false);

  return (
    <div className={cn('relative inline-block', className)}>
      <button
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        style={glassStyles}
        className="p-2 hover:brightness-110 transition-all"
      >
        <Info size={16} className="text-foreground" />
      </button>
      {show ? (
        <div
          style={glassStyles}
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 whitespace-nowrap z-50"
        >
          <p className="text-xs text-foreground">{content}</p>
        </div>
      ) : null}
    </div>
  );
};
