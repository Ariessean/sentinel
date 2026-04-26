import React, { useState } from 'react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

export const GlassToggle: React.FC<{ className?: string }> = ({ className }) => {
  const [enabled, setEnabled] = useState(false);

  return (
    <button
      onClick={() => setEnabled(!enabled)}
      style={glassStyles}
      className={cn('relative w-12 h-6 transition-all', className)}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-lg transition-transform duration-200',
          enabled && 'translate-x-6'
        )}
      />
    </button>
  );
};
