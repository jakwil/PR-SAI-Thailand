import React from 'react';

interface BeaconRippleDotProps {
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BeaconRippleDot: React.FC<BeaconRippleDotProps> = ({
  size = 'md',
  className = '',
}) => {
  const coreDim = size === 'sm' ? 'w-1.5 h-1.5' : size === 'lg' ? 'w-2 h-2' : 'w-1.5 h-1.5';

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <span className={`inline-block rounded-full bg-[var(--ink-secondary)] ${coreDim}`} />
    </span>
  );
};
