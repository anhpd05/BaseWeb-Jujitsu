import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

/** Uppercase field label. `hint` is the lowercase grey note, `required` adds a red star. */
export function Label({ children, hint, required }: { children: ReactNode; hint?: ReactNode; required?: boolean }) {
  return (
    <span className="lbl">
      {children}
      {required && <span className="req">*</span>}
      {hint && <span className="hint">{hint}</span>}
    </span>
  );
}

/** Label + control + optional help/error, stacked. Renders a <label> so clicking the label focuses the control. The
 *  error line is `role="alert"` so it is announced when it appears; pass `invalid` to the Input to mark the control. */
export function Field({ label, hint, required, error, help, full, as = "label", children }: {
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  error?: ReactNode;
  help?: ReactNode;
  /** Span both columns inside a FormGrid. */
  full?: boolean;
  as?: "label" | "div";
  children: ReactNode;
}) {
  const Tag = as;
  return (
    <Tag className={cn("field", full && "full")}>
      <Label hint={hint} required={required}>
        {label}
      </Label>
      {children}
      {error && (
        <span className="ferr" role="alert">
          {error}
        </span>
      )}
      {help && <span className="fhelp">{help}</span>}
    </Tag>
  );
}

export const FormGrid = ({ children, columns }: { children: ReactNode; columns?: string }) => (
  <div className="fgrid" style={columns ? { gridTemplateColumns: columns } : undefined}>
    {children}
  </div>
);

export function Input({ invalid, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={cn("inp", invalid && "err", className)} aria-invalid={invalid || undefined} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("inp", className)} {...rest} />;
}

export type SelectOption = { value: string; label: string; disabled?: boolean };

export function Select({ options, className, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { options: SelectOption[] }) {
  return (
    <select className={cn("inp", className)} {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Input with a leading search icon. */
export function SearchInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="search">
      <Icon name="search" />
      <input {...props} />
    </div>
  );
}

/** Segmented control (single choice). */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T | undefined; options: { value: T; label: string }[]; onChange: (v: T) => void; label?: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} className={o.value === value ? "on" : ""} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Horizontal filter bar. Children are FilterItem. */
export const FilterBar = ({ children }: { children: ReactNode }) => <div className="filters">{children}</div>;

// Một ô lọc: nhãn + control, gộp thành group mang tên nhãn để trình đọc màn hình đọc được ô đang lọc gì (cả khi control là
// nhiều nút như Segmented, Chips). Ô nhập lẻ vẫn nên có aria-label riêng.
export function FilterItem({ label, width = "md", children }: { label?: ReactNode; width?: "md" | "lg" | "auto"; children: ReactNode }) {
  const id = useId();
  return (
    <div className={cn("f", width === "lg" && "w2", width === "auto" && "auto")} role={label ? "group" : undefined} aria-labelledby={label ? id : undefined}>
      {label && (
        <span className="lbl" id={id}>
          {label}
        </span>
      )}
      {children}
    </div>
  );
}
