import React, { useState } from 'react';
import { ChevronDown, Filter, ArrowUpDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

const hoverCls = 'hover:bg-black/10 dark:hover:bg-white/10';

export const GlassDropdown: React.FC<{ className?: string }> = ({ className }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn('relative inline-block', className)}>
      <button
        onClick={() => setOpen(!open)}
        style={glassStyles}
        className="px-4 py-2 text-foreground flex items-center gap-2 hover:brightness-110 transition-all"
      >
        Select option
        <ChevronDown size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open ? (
        <div style={glassStyles} className="absolute top-full left-0 mt-2 w-48 z-50 overflow-hidden">
          {['Option 1', 'Option 2', 'Option 3'].map((opt) => (
            <button key={opt} className={cn('w-full px-4 py-2 text-left text-foreground transition-all', hoverCls)}>
              {opt}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export const GlassFilterDropdown: React.FC<{ className?: string }> = ({ className }) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (opt: string) =>
    setSelected((p) => (p.includes(opt) ? p.filter((x) => x !== opt) : [...p, opt]));

  return (
    <div className={cn('relative inline-block', className)}>
      <button
        onClick={() => setOpen(!open)}
        style={glassStyles}
        className="px-4 py-2 text-foreground flex items-center gap-2 hover:brightness-110 transition-all"
      >
        <Filter size={16} />
        Filter {selected.length > 0 ? `(${selected.length})` : ''}
        <ChevronDown size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open ? (
        <div style={glassStyles} className="absolute top-full left-0 mt-2 w-48 z-50 overflow-hidden">
          {['Active', 'Pending', 'Completed'].map((opt) => (
            <button
              key={opt}
              onClick={() => toggle(opt)}
              className={cn('w-full px-4 py-2 text-left text-foreground transition-all flex items-center justify-between', hoverCls)}
            >
              {opt}
              {selected.includes(opt) ? <Check size={16} /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export const GlassSortDropdown: React.FC<{ className?: string }> = ({ className }) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('Name');
  const select = (opt: string) => { setSelected(opt); setOpen(false); };

  return (
    <div className={cn('relative inline-block', className)}>
      <button
        onClick={() => setOpen(!open)}
        style={glassStyles}
        className="px-4 py-2 text-foreground flex items-center gap-2 hover:brightness-110 transition-all"
      >
        <ArrowUpDown size={16} />
        Sort: {selected}
        <ChevronDown size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open ? (
        <div style={glassStyles} className="absolute top-full left-0 mt-2 w-48 z-50 overflow-hidden">
          {['Name', 'Date', 'Status', 'Priority'].map((opt) => (
            <button
              key={opt}
              onClick={() => select(opt)}
              className={cn('w-full px-4 py-2 text-left text-foreground transition-all flex items-center justify-between', hoverCls)}
            >
              {opt}
              {selected === opt ? <Check size={16} /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export const GlassGroupedDropdown: React.FC<{ className?: string }> = ({ className }) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('Dashboard');
  const select = (opt: string) => { setSelected(opt); setOpen(false); };

  const groups: Record<string, string[]> = {
    Main: ['Dashboard', 'Analytics', 'Reports'],
    Settings: ['Account', 'Security', 'Preferences'],
  };

  return (
    <div className={cn('relative inline-block', className)}>
      <button
        onClick={() => setOpen(!open)}
        style={glassStyles}
        className="px-4 py-2 text-foreground flex items-center gap-2 hover:brightness-110 transition-all"
      >
        {selected}
        <ChevronDown size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open ? (
        <div style={glassStyles} className="absolute top-full left-0 mt-2 w-48 z-50 overflow-hidden">
          {Object.entries(groups).map(([groupName, options]) => (
            <div key={groupName}>
              <div className="px-4 py-2 text-xs text-foreground/50 uppercase font-medium">{groupName}</div>
              {options.map((opt) => (
                <button
                  key={opt}
                  onClick={() => select(opt)}
                  className={cn('w-full px-4 py-2 text-left text-foreground transition-all flex items-center justify-between', hoverCls)}
                >
                  {opt}
                  {selected === opt ? <Check size={16} /> : null}
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};
