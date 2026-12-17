import React from 'react';
import { AlertCircle, Check } from 'lucide-react';

interface FormFieldProps {
  id: string;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  description,
  error,
  required,
  children,
}: FormFieldProps) {
  const errorId = `${id}-error`;
  const descId = `${id}-desc`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-[#10242A]">
        {label}
        {required && (
          <span className="text-[#C62828] ml-1" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {description && (
        <p id={descId} className="text-[13px] text-[#4A5E64] leading-snug">
          {description}
        </p>
      )}
      {children}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-[13px] font-medium text-[#C62828] pt-0.5"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

const inputBaseClass =
  'w-full min-h-[46px] px-3.5 py-2.5 text-[15px] text-[#10242A] bg-white border border-[#DDE5E4] rounded-xl transition-colors placeholder:text-[#697C82] focus:border-[#0D636A] focus:outline-none';

export function TextInput({
  hasError,
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }) {
  return (
    <input
      {...props}
      aria-invalid={hasError || undefined}
      className={`${inputBaseClass} ${
        hasError ? 'border-[#C62828] focus:border-[#C62828]' : ''
      } ${className}`}
    />
  );
}

export function SelectInput({
  hasError,
  className = '',
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }) {
  return (
    <select
      {...props}
      aria-invalid={hasError || undefined}
      className={`${inputBaseClass} ${
        hasError ? 'border-[#C62828] focus:border-[#C62828]' : ''
      } ${className}`}
    >
      {children}
    </select>
  );
}

export function TextArea({
  hasError,
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }) {
  return (
    <textarea
      {...props}
      aria-invalid={hasError || undefined}
      className={`w-full min-h-[96px] px-3.5 py-2.5 text-[15px] text-[#10242A] bg-white border border-[#DDE5E4] rounded-xl transition-colors placeholder:text-[#697C82] focus:border-[#0D636A] focus:outline-none ${
        hasError ? 'border-[#C62828] focus:border-[#C62828]' : ''
      } ${className}`}
    />
  );
}

interface SelectableOptionCardProps {
  selected: boolean;
  onToggle: () => void;
  title: string;
  description?: string;
  type?: 'checkbox' | 'radio';
  cautionText?: string;
}

export function SelectableOptionCard({
  selected,
  onToggle,
  title,
  description,
  type = 'checkbox',
  cautionText,
}: SelectableOptionCardProps) {
  return (
    <button
      type="button"
      role={type}
      aria-checked={selected}
      onClick={onToggle}
      className={`w-full min-h-[56px] text-left p-4 rounded-xl border transition-all duration-150 flex items-start gap-3.5 cursor-pointer active:scale-[0.99] ${
        selected
          ? 'bg-[#E4F3F3] border-[#0D636A] shadow-xs'
          : 'bg-white border-[#DDE5E4] hover:border-[#9BB8B9] hover:bg-[#FAFBFB]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 w-5 h-5 shrink-0 flex items-center justify-center border transition-colors ${
          type === 'radio' ? 'rounded-full' : 'rounded-md'
        } ${
          selected
            ? 'bg-[#0D636A] border-[#0D636A] text-white'
            : 'bg-white border-[#9AB0B2]'
        }`}
      >
        {selected &&
          (type === 'radio' ? (
            <span className="w-2 h-2 rounded-full bg-white" />
          ) : (
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
          ))}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-medium text-[#10242A] leading-snug">
          {title}
        </span>
        {description && (
          <span className="block text-[13px] text-[#4A5E64] mt-1 leading-snug">
            {description}
          </span>
        )}
        {cautionText && (
          <span className="block text-[12px] font-medium text-[#A65E0A] mt-1.5">
            {cautionText}
          </span>
        )}
      </span>
    </button>
  );
}

interface ToggleSwitchProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

export function ToggleSwitch({
  id,
  checked,
  onChange,
  label,
  description,
}: ToggleSwitchProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 border-b border-[#EFF3F2] last:border-b-0">
      <div className="flex-1 min-w-0">
        <label htmlFor={id} className="block text-[15px] font-medium text-[#10242A] cursor-pointer">
          {label}
        </label>
        {description && (
          <p className="text-[13px] text-[#4A5E64] mt-0.5 leading-snug">{description}</p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-12 h-7 rounded-full transition-colors cursor-pointer flex items-center px-1 ${
          checked ? 'bg-[#0D636A]' : 'bg-[#C4D0CF]'
        }`}
      >
        <span
          className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
