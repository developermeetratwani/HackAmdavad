import React from 'react';
import { cn } from '@/lib/utils';

type ButtonProps = {
  children: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  className?: string;
  variant?: 'primary' | 'secondary';
  type?: 'button' | 'submit' | 'reset';
};

export default function Button({
  children,
  onClick,
  disabled = false,
  className = '',
  variant = 'primary',
  type = 'button',
}: ButtonProps) {
  const variantClasses =
    variant === 'secondary'
      ? 'bg-surface-card text-ink-primary border-border-gold shadow-[0px_4px_0px_0px_var(--border-gold)] hover:bg-surface-tint hover:border-[#F97316]'
      : 'bg-[#F97316] text-white border-[#9A3412] dark:border-[#FB923C]/55 shadow-[0px_4px_0px_0px_#9A3412] hover:bg-[#EA580C]';

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'border-2 px-6 py-1.5 w-fit rounded-xl transition-all duration-150 active:translate-y-0.5 active:shadow-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed',
        variantClasses,
        className
      )}
    >
      {children}
    </button>
  );
}
