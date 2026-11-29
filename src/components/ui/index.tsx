"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { CircleAlert, LoaderCircle, Star, UserRound, X } from "lucide-react";
import { useI18n } from "@/components/providers";
import type { Tone } from "@/lib/domain";

/* ---------- buttons ---------- */

type Variant = "primary" | "tape" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export const buttonClass = (variant: Variant = "primary", size: Size = "md", extra?: string) =>
  clsx(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,border-color,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-55",
    {
      sm: "min-h-9 px-3 text-sm",
      md: "min-h-11 px-4 text-[0.95rem]",
      lg: "min-h-13 px-6 text-base",
    }[size],
    {
      primary: "bg-primary text-primary-ink hover:bg-primary-hover",
      tape: "bg-tape text-tape-ink hover:bg-tape-deep",
      outline: "border border-line bg-surface text-ink hover:border-primary",
      ghost: "text-ink hover:bg-info-soft",
      danger: "border border-thread/35 bg-thread-soft text-thread hover:border-thread",
    }[variant],
    extra,
  );

type ButtonProps = React.ComponentProps<"button"> & { variant?: Variant; size?: Size; busy?: boolean };

export function Button({ variant, size, busy, className, children, disabled, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || busy} {...props}>
      {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({
  variant,
  size,
  className,
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/* ---------- form controls ---------- */

export const controlClass =
  "min-h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-[0.95rem] text-ink placeholder:text-muted/70 focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-primary/30 disabled:opacity-60";

export function Field({
  label,
  hint,
  optional,
  children,
  className,
}: {
  label: string;
  hint?: string;
  optional?: boolean;
  className?: string;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  const { t } = useI18n();
  return (
    <div className={clsx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> {t("(optional)", "(اختياري)")}</span>}
      </label>
      {children(id)}
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}

type InputProps = Omit<React.ComponentProps<"input">, "id"> & { label: string; hint?: string; optional?: boolean };

export function Input({ label, hint, optional, className, ...props }: InputProps) {
  return (
    <Field label={label} hint={hint} optional={optional} className={className}>
      {(id) => <input id={id} className={controlClass} required={!optional} {...props} />}
    </Field>
  );
}

/* ---------- surfaces ---------- */

export function Panel({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={clsx("rounded-[20px] border border-line bg-surface p-5 sm:p-6", className)} {...props} />;
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-[1.9rem]">{title}</h1>
        {description && <p className="mt-1.5 max-w-xl text-muted">{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.8rem] font-semibold",
        {
          neutral: "bg-surface-2 text-muted ring-1 ring-line",
          info: "bg-info-soft text-primary",
          warn: "bg-warn-soft text-warn",
          ok: "bg-ok-soft text-ok",
          bad: "bg-thread-soft text-thread",
        }[tone],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join(name.match(/[؀-ۿ]/) ? "‌" : "")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={clsx(
        "grid size-11 shrink-0 place-items-center rounded-full bg-denim font-display text-sm font-semibold text-tape dark:bg-info-soft",
        className,
      )}
    >
      {!letters || /^[+\d]/.test(letters) ? <UserRound className="size-1/2" /> : letters}
    </span>
  );
}

export function Rating({ value, count }: { value: number | null; count?: number | null }) {
  const { t } = useI18n();
  if (value === null) return <span className="text-sm text-muted">{t("New tailor", "ترزي جديد")}</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="size-4 fill-tape text-tape-deep" aria-hidden />
      <span className="font-semibold">{value.toFixed(1)}</span>
      {count != null && <span className="text-muted">({count})</span>}
      <span className="sr-only">{t("rating out of 5", "تقييم من 5")}</span>
    </span>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx(
        "relative h-8 w-14 shrink-0 rounded-full border-2 transition-colors disabled:opacity-50",
        checked ? "border-tape bg-tape" : "border-line bg-surface-2",
      )}
    >
      <span
        className={clsx(
          "absolute top-0.5 size-6 rounded-full transition-all",
          checked ? "start-6.5 bg-tape-ink" : "start-0.5 bg-muted",
        )}
      />
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-surface-2 p-1 ring-1 ring-line">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={clsx(
            "min-h-9 flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-semibold",
            value === option.value ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-muted hover:text-ink",
          )}
        >
          {option.label}
          {option.count != null && <span className="ms-1.5 tabular-nums opacity-60">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- dialog ---------- */

export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { t } = useI18n();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    return () => dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
      className="max-h-[90dvh] w-[min(34rem,calc(100vw-1.5rem))] overflow-y-auto rounded-3xl border border-line bg-surface p-0 text-ink shadow-lift"
    >
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-xl">
              {title}
            </h2>
            <button type="button" onClick={onClose} aria-label={t("Close", "إغلاق")} className="rounded-lg p-1 text-muted hover:bg-info-soft hover:text-ink">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/* ---------- states ---------- */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={clsx(
        "animate-[shimmer_1.4s_linear_infinite] rounded-2xl bg-[linear-gradient(90deg,var(--surface)_30%,var(--surface-2)_50%,var(--surface)_70%)] bg-size-[200%_100%] ring-1 ring-line",
        className,
      )}
    />
  );
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-36" />
      <Skeleton className="h-36" />
    </div>
  );
}

export function Empty({
  icon,
  title,
  children,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-[20px] border-2 border-dashed border-line bg-surface/60 px-6 py-12 text-center">
      <div className="mb-3 grid size-14 place-items-center rounded-full bg-info-soft text-primary">{icon}</div>
      <h2 className="text-lg">{title}</h2>
      {children && <p className="mt-1.5 max-w-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "bad" | "ok"; children: React.ReactNode }) {
  return (
    <div
      role={tone === "bad" ? "alert" : undefined}
      className={clsx(
        "flex items-start gap-3 rounded-2xl px-4 py-3 text-sm font-medium",
        {
          info: "bg-info-soft text-primary",
          warn: "bg-warn-soft text-warn",
          bad: "bg-thread-soft text-thread",
          ok: "bg-ok-soft text-ok",
        }[tone],
      )}
    >
      <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function ErrorState({ error, retry }: { error: Error; retry: () => void }) {
  const { t } = useI18n();
  return (
    <Empty
      icon={<CircleAlert className="size-6" aria-hidden />}
      title={t("This didn't load", "تعذر التحميل")}
      action={<Button onClick={retry}>{t("Try again", "حاول مرة أخرى")}</Button>}
    >
      <span dir="auto">{error.message}</span>
    </Empty>
  );
}
