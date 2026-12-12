import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "default" | "primary" | "dark" | "ok" | "danger" | "ghost";

const VARIANT: Record<ButtonVariant, string> = { default: "", primary: "pri", dark: "dark", ok: "ok", danger: "danger", ghost: "ghost" };

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  variant?: ButtonVariant;
  /** Solid fill for `ok` / `danger` (outlined by default). */
  fill?: boolean;
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  /** Shows a busy label and blocks clicks. */
  loading?: boolean;
  loadingText?: string;
  /** Renders a Next.js link styled as a button. */
  href?: string;
  /** With `href`: open the link in a new tab. */
  target?: "_blank";
  children?: ReactNode;
};

export function Button({ variant = "default", fill, size = "md", icon, loading, loadingText = "Đang xử lý…", href, target, disabled, className, children, ...rest }: ButtonProps) {
  const cls = cn("btn", VARIANT[variant], fill && "fill", size !== "md" && size, (disabled || loading) && "dis", className);
  const content = (
    <>
      {icon && <Icon name={icon} />}
      {loading ? loadingText : children}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls} target={target} rel={target && "noopener noreferrer"}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
}

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: IconName;
  /** Required: icon-only buttons need an accessible name. */
  label: string;
  tone?: "default" | "red" | "green";
  size?: number;
};

export function IconButton({ icon, label, tone = "default", size, disabled, className, style, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cn("ibtn", tone !== "default" && tone, disabled && "dis", className)}
      style={size ? { width: size, height: size, ...style } : style}
      disabled={disabled}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  );
}

export function LinkButton({ icon, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: IconName }) {
  return (
    <button type="button" className={cn("link", className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
