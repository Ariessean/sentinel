import React from 'react';
import { Camera } from 'lucide-react';
import { cn } from '@/lib/utils';

const circleGlass = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: '50%',
};

export const GlassProfileUploader: React.FC<{ className?: string }> = ({ className }) => (
  <label className={cn('relative inline-block cursor-pointer', className)}>
    <div style={circleGlass} className="w-24 h-24 flex items-center justify-center hover:brightness-105 transition-all">
      <Camera size={32} className="text-foreground/50" />
    </div>
    <div style={circleGlass} className="absolute bottom-0 right-0 w-8 h-8 flex items-center justify-center">
      <Camera size={14} className="text-foreground" />
    </div>
    <input type="file" accept="image/*" className="hidden" />
  </label>
);
