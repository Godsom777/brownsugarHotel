import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils/format";

const FIELD_INPUT_BASE = [
  "w-full min-h-[var(--size-touch-min)]",
  "rounded-[var(--radius-xs)] border border-[var(--color-border-strong)]",
  "bg-[var(--color-bg-paper)] px-[var(--space-2)] py-[var(--space-1)]",
  "type-body text-[var(--color-ink-primary)] placeholder:text-[var(--color-ink-secondary)]/70",
  "transition-[border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
  "hover:border-[var(--color-ink-primary)]",
  "disabled:cursor-not-allowed disabled:bg-[var(--color-bg-subtle)] disabled:opacity-70",
].join(" ");

const FIELD_INPUT_ERROR = "border-[var(--color-status-claret)]";

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function FormField({
  id,
  label,
  hint,
  error,
  required,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-[var(--space-1)]", className)}>
      <label htmlFor={id} className="type-small font-medium text-[var(--color-ink-primary)]">
        {label}
        {required ? (
          <span
            className="ml-[var(--space-0-5)] text-[var(--color-accent-primary)]"
            aria-hidden="true"
          >
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="type-caption text-[var(--color-ink-secondary)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="type-caption font-medium text-[var(--color-status-claret)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function TextInput({ hasError, className, ...props }: TextInputProps) {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={cn(FIELD_INPUT_BASE, hasError && FIELD_INPUT_ERROR, className)}
      {...props}
    />
  );
}

export interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export function SelectInput({ hasError, className, children, ...props }: SelectInputProps) {
  return (
    <select
      aria-invalid={hasError || undefined}
      className={cn(FIELD_INPUT_BASE, hasError && FIELD_INPUT_ERROR, className)}
      {...props}
    >
      {children}
    </select>
  );
}

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export function TextArea({ hasError, className, rows = 4, ...props }: TextAreaProps) {
  return (
    <textarea
      rows={rows}
      aria-invalid={hasError || undefined}
      className={cn(
        FIELD_INPUT_BASE,
        "py-[var(--space-2)]",
        hasError && FIELD_INPUT_ERROR,
        className,
      )}
      {...props}
    />
  );
}
