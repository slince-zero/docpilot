import type { ButtonHTMLAttributes } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md';
}

export function IconButton({ label, size = 'md', className = '', children, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid shrink-0 place-items-center rounded-lg text-ink-3 transition-colors hover:bg-sand hover:text-ink ${
        size === 'sm' ? 'size-7' : 'size-8'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
