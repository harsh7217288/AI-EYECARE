import React from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'md' | 'lg';
  loading?: boolean;
  fullWidth?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  iconLeft,
  iconRight,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed active:scale-[0.98]';

  const sizes = {
    md: 'min-h-[44px] px-4 py-2.5 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-[15px]',
  };

  const variants = {
    primary: 'bg-[#0D636A] text-white hover:bg-[#094C52] shadow-xs',
    secondary: 'bg-[#E4F3F3] text-[#094C52] hover:bg-[#CBE7E8]',
    outline:
      'bg-white text-[#10242A] border border-[#DDE5E4] hover:bg-[#EFF3F2] hover:border-[#C2D0CE]',
    danger: 'bg-[#C62828] text-white hover:bg-[#A81E1E]',
    ghost: 'bg-transparent text-[#4A5E64] hover:bg-[#EFF3F2] hover:text-[#10242A]',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${sizes[size]} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" /> : iconLeft}
      <span>{children}</span>
      {!loading && iconRight}
    </button>
  );
}
