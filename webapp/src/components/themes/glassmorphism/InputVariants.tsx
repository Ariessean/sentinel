import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Eye, EyeOff, Search, Mail, Phone, Calendar, Minus, Plus } from 'lucide-react';

const glassStyles = {
  background: 'var(--glass-bg)',
  boxShadow: 'var(--glass-shadow)',
  backdropFilter: 'var(--glass-blur)',
  borderRadius: 'var(--glass-radius)',
};

const inputCls = `w-full px-4 py-3 text-foreground placeholder:text-foreground/50
  focus:outline-none focus:ring-2 focus:ring-primary/50
  transition-all duration-300 hover:brightness-110`;

export const GlassInputWithLeftIcon = () => (
  <div className="relative max-w-full">
    <input
      type="email"
      placeholder="Enter your email"
      style={glassStyles}
      className={cn(inputCls, 'pl-12')}
    />
    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/50 pointer-events-none z-10">
      <Mail size={20} />
    </div>
  </div>
);

export const GlassInputWithRightIcon = () => (
  <div className="relative max-w-full">
    <input
      type="text"
      placeholder="Search..."
      style={glassStyles}
      className={cn(inputCls, 'pr-12')}
    />
    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-foreground/50 pointer-events-none z-10">
      <Search size={20} />
    </div>
  </div>
);

export const GlassPasswordInput = () => {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="relative max-w-full">
      <input
        type={showPassword ? 'text' : 'password'}
        placeholder="Enter password"
        style={glassStyles}
        className={cn(inputCls, 'pr-12')}
      />
      <button
        type="button"
        onClick={() => setShowPassword(!showPassword)}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-foreground/50 hover:text-foreground transition-colors z-10"
      >
        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
  );
};

export const GlassSearchWithButton = () => (
  <div className="flex max-w-full">
    <input
      type="text"
      placeholder="Search..."
      style={{ ...glassStyles, borderRadius: 'var(--glass-radius) 0 0 var(--glass-radius)' }}
      className={cn(inputCls, 'flex-1')}
    />
    <button
      style={{ ...glassStyles, borderRadius: '0 var(--glass-radius) var(--glass-radius) 0' }}
      className="px-6 py-3 text-foreground hover:brightness-110 transition-all duration-300"
    >
      <Search size={20} />
    </button>
  </div>
);

export const GlassNumberInput = () => {
  const [count, setCount] = useState(1);
  const increment = () => setCount((p) => Math.min(p + 1, 99));
  const decrement = () => setCount((p) => Math.max(p - 1, 0));

  return (
    <div className="flex max-w-full">
      <button
        onClick={decrement}
        disabled={count <= 0}
        style={{ ...glassStyles, borderRadius: 'var(--glass-radius) 0 0 var(--glass-radius)' }}
        className="w-12 flex items-center justify-center text-foreground hover:brightness-110 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Minus size={20} />
      </button>
      <input
        type="number"
        value={count}
        onChange={(e) => setCount(Math.max(0, Math.min(99, parseInt(e.target.value) || 0)))}
        style={{ ...glassStyles, borderRadius: '0' }}
        className={cn(inputCls, 'flex-1 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none')}
        min="0"
        max="99"
      />
      <button
        onClick={increment}
        disabled={count >= 99}
        style={{ ...glassStyles, borderRadius: '0 var(--glass-radius) var(--glass-radius) 0' }}
        className="w-12 flex items-center justify-center text-foreground hover:brightness-110 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Plus size={20} />
      </button>
    </div>
  );
};

export const GlassPhoneInput = () => (
  <div className="relative max-w-full">
    <input
      type="tel"
      placeholder="+1 (555) 123-4567"
      style={glassStyles}
      className={cn(inputCls, 'pl-12')}
    />
    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/50 pointer-events-none z-10">
      <Phone size={20} />
    </div>
  </div>
);

export const GlassDateInput = () => (
  <div className="relative max-w-full">
    <input
      type="date"
      style={glassStyles}
      className={cn(inputCls, 'pl-12')}
    />
    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/50 pointer-events-none z-10">
      <Calendar size={20} />
    </div>
  </div>
);

export const GlassTextarea = () => (
  <div className="max-w-full">
    <textarea
      placeholder="Enter your message..."
      rows={4}
      style={glassStyles}
      className="w-full px-4 py-3 text-foreground placeholder:text-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300 hover:brightness-110 resize-none"
    />
  </div>
);

export const GlassDisabledInput = () => (
  <div className="max-w-full">
    <input
      type="text"
      placeholder="Disabled input"
      disabled
      style={glassStyles}
      className={cn(inputCls, 'disabled:opacity-50 disabled:cursor-not-allowed')}
    />
  </div>
);
