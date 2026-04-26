import React, { useState } from 'react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

export const GlassColorSwitch: React.FC<{ className?: string }> = ({ className }) => {
  const [selected, setSelected] = useState(0);
  const colors = ['#6366F1', '#EC4899', '#14B8A6', '#F59E0B'];

  return (
    <div style={glassStyles} className={cn('inline-flex items-center gap-2 p-2', className)}>
      {colors.map((color, index) => (
        <button
          key={index}
          onClick={() => setSelected(index)}
          style={{ backgroundColor: color }}
          className={cn(
            'w-8 h-8 rounded-full transition-all',
            selected === index
              ? 'ring-2 ring-white ring-offset-2 ring-offset-transparent scale-110'
              : 'hover:scale-105'
          )}
        />
      ))}
    </div>
  );
};
