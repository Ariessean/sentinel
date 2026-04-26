import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

interface GlassCheckboxProps {
  label: string;
  className?: string;
}

export const GlassCheckbox: React.FC<GlassCheckboxProps> = ({ label, className }) => {
  const [checked, setChecked] = useState(false);

  return (
    <label className={cn('flex items-center gap-2 cursor-pointer', className)}>
      <div
        onClick={() => setChecked(!checked)}
        style={glassStyles}
        className="w-5 h-5 flex items-center justify-center transition-all"
      >
        {checked ? <Check size={14} className="text-foreground" /> : null}
      </div>
      <span className="text-sm text-foreground">{label}</span>
    </label>
  );
};
