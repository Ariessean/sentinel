import React, { useState } from 'react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: '50%',
};

interface GlassRadioProps {
  label: string;
  className?: string;
}

export const GlassRadio: React.FC<GlassRadioProps> = ({ label, className }) => {
  const [selected, setSelected] = useState(false);

  return (
    <label className={cn('flex items-center gap-2 cursor-pointer', className)}>
      <div
        onClick={() => setSelected(!selected)}
        style={glassStyles}
        className="w-5 h-5 flex items-center justify-center transition-all"
      >
        {selected ? <div className="w-2.5 h-2.5 rounded-full bg-primary" /> : null}
      </div>
      <span className="text-sm text-foreground">{label}</span>
    </label>
  );
};
