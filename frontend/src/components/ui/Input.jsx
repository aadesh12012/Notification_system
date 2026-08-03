import { forwardRef } from 'react';

/**
 * Form field primitives: Label, ErrorText, Input, Textarea, Select.
 * Every field supports an `error` prop that renders inline validation
 * text and switches the border/focus ring to a danger color, plus
 * standard ARIA wiring (aria-invalid / aria-describedby).
 */

export function Label({ htmlFor, children, required }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">
      {children}
      {required && <span className="ml-0.5 text-red-500">*</span>}
    </label>
  );
}

export function ErrorText({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-red-600">
      {children}
    </p>
  );
}

const fieldBaseClasses =
  'w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none transition-colors duration-200 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400';

function fieldStateClasses(error) {
  return error
    ? 'border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500'
    : 'border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500';
}

export const Input = forwardRef(function Input(
  { label, error, required, id, className = '', ...rest },
  ref
) {
  const inputId = id || rest.name;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div>
      {label && (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      )}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={`${fieldBaseClasses} ${fieldStateClasses(error)} ${className}`}
        {...rest}
      />
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, required, id, className = '', rows = 3, ...rest },
  ref
) {
  const inputId = id || rest.name;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div>
      {label && (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      )}
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={`${fieldBaseClasses} resize-none ${fieldStateClasses(error)} ${className}`}
        {...rest}
      />
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
});

export const Select = forwardRef(function Select(
  { label, error, required, id, className = '', children, ...rest },
  ref
) {
  const inputId = id || rest.name;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div>
      {label && (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      )}
      <select
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={`${fieldBaseClasses} ${fieldStateClasses(error)} ${className}`}
        {...rest}
      >
        {children}
      </select>
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
});
