import React from 'react';
import { Home, Users, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

export const GlassSideNav: React.FC<{ className?: string }> = ({ className }) => (
  <div style={glassStyles} className={cn('w-full p-4', className)}>
    <div className="space-y-2">
      <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/20 text-foreground transition-all hover:bg-black/15 dark:hover:bg-white/25">
        <Home size={18} />
        <span className="text-sm font-medium">Home</span>
      </button>
      <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-foreground/70 transition-all hover:bg-black/10 dark:hover:bg-white/10">
        <Users size={18} />
        <span className="text-sm">Users</span>
      </button>
      <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-foreground/70 transition-all hover:bg-black/10 dark:hover:bg-white/10">
        <Settings size={18} />
        <span className="text-sm">Settings</span>
      </button>
    </div>
  </div>
);
