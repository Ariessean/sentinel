import React from 'react';
import { Upload } from 'lucide-react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

export const GlassFileUploader: React.FC<{ className?: string }> = ({ className }) => (
  <label className={cn('cursor-pointer', className)}>
    <div
      style={glassStyles}
      className="border-2 border-dashed border-black/20 dark:border-white/20 p-6 hover:brightness-105 transition-all text-center"
    >
      <div
        style={{ ...glassStyles, borderRadius: '50%' }}
        className="inline-flex items-center justify-center w-12 h-12 mb-3"
      >
        <Upload size={20} className="text-foreground" />
      </div>
      <p className="text-sm text-foreground mb-1">Click to upload</p>
      <p className="text-xs text-foreground/50">or drag and drop</p>
    </div>
    <input type="file" className="hidden" />
  </label>
);
