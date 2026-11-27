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
      ? 'bg-[#FFF9F0] text-[#171717] border-[#D4A853] shadow-[0px_4px_0px_0px_#D4A853] hover:bg-[#FFEDD5]'
      : 'bg-[#F97316] text-white border-[#171717] shadow-[0px_4px_0px_0px_#171717,inset_0_0_0_2px_#FB923C] hover:brightness-105';

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'border-2 px-8 py-1 w-fit rounded transition-transform active:translate-y-0.5 duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed',
        variantClasses,
        className
      )}
    >
      {children}
    </button>
  );
}
