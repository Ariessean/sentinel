import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Home, User, Settings } from 'lucide-react';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

export const GlassIconTabs: React.FC<{ className?: string }> = ({ className }) => {
  const [active, setActive] = useState(0);
  const tabs = [{ icon: Home }, { icon: User }, { icon: Settings }];

  return (
    <div style={glassStyles} className={cn('p-1 inline-flex gap-1', className)}>
      {tabs.map((tab, index) => {
        const Icon = tab.icon;
        return (
          <button
            key={index}
            onClick={() => setActive(index)}
            className={cn(
              'p-3 rounded-lg transition-all',
              active === index
                ? 'bg-black/15 dark:bg-white/20 text-foreground'
                : 'text-foreground/70 hover:bg-black/10 dark:hover:bg-white/10'
            )}
          >
            <Icon size={18} />
          </button>
        );
      })}
    </div>
  );
};
