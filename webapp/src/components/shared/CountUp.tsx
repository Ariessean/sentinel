import { useEffect, useState } from "react";

interface CountUpProps {
  to: number;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatter?: (n: number) => string;
}

export function CountUp({ to, durationMs = 1100, prefix = "", suffix = "", decimals = 0, formatter }: CountUpProps) {
  const [value, setValue] = useState<number>(0);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(to * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, durationMs]);

  const display = formatter ? formatter(value) : value.toFixed(decimals);
  return (
    <span className="font-mono tabular-nums">
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

export const formatCurrency = (n: number): string => {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${Math.round(n)}`;
};

export const formatNumber = (n: number): string => Math.round(n).toLocaleString("en-US");
