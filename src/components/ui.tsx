"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import type { ApiError } from "@/api/types";

type Look = "primary" | "plain" | "danger" | "quiet";
const LOOKS: Record<Look, string> = {
  primary: "bg-kumkum text-white hover:bg-kumkum-deep",
  plain: "border border-control bg-white hover:bg-leaf-soft",
  danger: "border border-kumkum bg-white text-kumkum hover:bg-kumkum-soft",
  quiet: "text-leaf hover:bg-leaf-soft",
};
export const buttonClass = (look: Look = "plain", className?: string) =>
  clsx(
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 py-1.5 font-medium transition-colors disabled:opacity-55",
    LOOKS[look],
    className,
  );

export function Button({ look, busy, className, children, ...rest }: ComponentProps<"button"> & { look?: Look; busy?: boolean }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy} aria-busy={busy} className={buttonClass(look, className)}>
      {children}
    </button>
  );
}

/** A button that is only an icon. The label is what screen readers say. */
export function IconButton({ label, className, ...rest }: ComponentProps<"button"> & { label: string }) {
  return (
    <button type="button" {...rest} aria-label={label} title={label} className={clsx("grid size-10 shrink-0 place-items-center rounded-md text-leaf hover:bg-leaf-soft [&_svg]:size-[18px]", className)} />
  );
}

export function PageTitle({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] leading-tight font-semibold">{title}</h1>
        {children && <p className="mt-1 max-w-[65ch] text-muted">{children}</p>}
      </div>
      {actions}
    </header>
  );
}

export function Field({ label, hint, error, optional, children }: {
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  children: (a11y: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children({ id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined })}
      {note && (
        <p id={`${id}-note`} className={clsx("mt-1 text-sm", error ? "text-kumkum" : "text-muted")}>
          {note}
        </p>
      )}
    </div>
  );
}

export function Check({ label, hint, ...rest }: ComponentProps<"input"> & { label: string; hint?: string }) {
  return (
    <label className="flex items-start gap-3">
      <input type="checkbox" {...rest} className="mt-0.5 size-5 shrink-0 accent-kumkum" />
      <span>
        <span className="font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
    </label>
  );
}

/** A choice between a few views, all visible. */
export function Segments<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-md border border-control bg-white p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={clsx("min-h-9 rounded px-3", o.value === value ? "bg-leaf font-medium text-white" : "hover:bg-leaf-soft")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A form that slides in from the right, or a small question in the middle. */
export function Dialog({ title, onClose, small, children }: { title: string; onClose: () => void; small?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      className={
        small
          ? "m-auto w-[min(30rem,calc(100vw-2rem))] rounded-lg bg-white"
          : "drawer my-0 mr-0 ml-auto h-dvh w-[min(42rem,100vw)] bg-white"
      }
    >
      <div className={clsx("flex flex-col", !small && "h-full")}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
          <h2 id={titleId} className="text-xl font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-10 shrink-0 place-items-center rounded-md hover:bg-leaf-soft">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, children, action, busy, onConfirm, onClose }: {
  title: string;
  children: ReactNode;
  action: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog small title={title} onClose={onClose}>
      <div className="space-y-3 px-5 py-4">{children}</div>
      <div className="flex justify-end gap-2 px-5 pb-5">
        <Button onClick={onClose}>Cancel</Button>
        <Button look="primary" busy={busy} onClick={onConfirm}>{action}</Button>
      </div>
    </Dialog>
  );
}

export function ErrorNote({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-md border border-kumkum/40 bg-kumkum-soft px-4 py-3">
      <p className="font-medium text-kumkum-deep">{error.message}</p>
      {error.errors && (
        <ul className="mt-1 list-disc pl-5 text-sm">
          {error.errors.map((e) => <li key={e} className="break-words">{e}</li>)}
        </ul>
      )}
      {onRetry && <Button className="mt-3" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-control px-6 py-12 text-center">
      <p className="text-lg font-medium">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-[50ch] text-muted">{children}</div>}
    </div>
  );
}

export function Loading({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" className="space-y-2">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="h-14 animate-pulse rounded-md bg-leaf-soft" />)}
    </div>
  );
}
