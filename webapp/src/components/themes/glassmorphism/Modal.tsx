import React, { useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

export const GlassModal: React.FC<{ className?: string }> = ({ className }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={glassStyles}
        className="px-4 py-2 text-foreground hover:brightness-110 transition-all"
      >
        Open Modal
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div style={glassStyles} className={cn('relative p-6 max-w-md w-full', className)}>
            <button
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-all"
            >
              <X size={18} className="text-foreground" />
            </button>
            <h3 className="text-lg font-semibold text-foreground mb-2">Modal Title</h3>
            <p className="text-sm text-foreground/70 mb-4">Modal content goes here</p>
            <button
              style={glassStyles}
              className="w-full px-4 py-2 text-foreground hover:brightness-110 transition-all"
            >
              Confirm
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
};
