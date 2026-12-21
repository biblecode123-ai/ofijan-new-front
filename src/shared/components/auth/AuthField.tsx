import type { InputHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/**
 * One labelled input for the sign-in / sign-up forms: label row (with an
 * optional action on the right, e.g. "Forgot password?"), a 48px-tall input
 * with a leading icon, an optional trailing control (show/hide password) and
 * an optional hint or error line underneath.
 */
interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Right side of the label row. */
  labelAction?: ReactNode;
  /** Control inside the input's right edge. */
  trailing?: ReactNode;
  /** Shown under the input; red when `invalid`. */
  hint?: ReactNode;
  hintId?: string;
  invalid?: boolean;
}

export default function AuthField({
  id,
  label,
  icon: Icon,
  labelAction,
  trailing,
  hint,
  hintId,
  invalid,
  className = "",
  ...input
}: AuthFieldProps) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative">
        <Icon
          className={`pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 ${
            invalid ? "text-destructive/70" : "text-ink-soft/70"
          }`}
          aria-hidden="true"
        />
        <input
          id={id}
          aria-invalid={invalid || undefined}
          aria-describedby={hint && hintId ? hintId : undefined}
          className={`h-12 w-full rounded-xl border bg-white pl-11 ${trailing ? "pr-12" : "pr-4"} text-[0.95rem] text-ink placeholder:text-ink-soft/55 transition-[border-color,box-shadow] focus:outline-none focus:ring-4 ${
            invalid
              ? "border-destructive/50 focus:border-destructive focus:ring-destructive/10"
              : "border-line hover:border-ink-soft/40 focus:border-primary focus:ring-primary/15"
          } [&:-webkit-autofill]:[box-shadow:inset_0_0_0_9999px_#ffffff] [&:-webkit-autofill]:[-webkit-text-fill-color:#211c46] ${className}`}
          {...input}
        />
        {trailing && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
      {hint && (
        <div id={hintId} className={`mt-1.5 text-xs leading-relaxed ${invalid ? "text-destructive" : "text-ink-soft"}`}>
          {hint}
        </div>
      )}
    </div>
  );
}

/** Eye / eye-off button for password fields. */
export function PasswordToggle({
  shown,
  onToggle,
  children,
}: {
  shown: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-mist hover:text-ink"
      aria-label={shown ? "Hide password" : "Show password"}
      aria-pressed={shown}
    >
      {children}
    </button>
  );
}

/** Thin "or" rule between the email form and Telegram sign-in. */
export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="relative my-1 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.12em] text-ink-soft/70">
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** Primary submit button with a spinner while busy. */
export function AuthSubmit({
  busy,
  disabled,
  children,
}: {
  busy: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      aria-busy={busy || undefined}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[0.95rem] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(89,79,182,0.7)] transition-all hover:bg-primary-dark active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
    >
      {busy ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-label="Working" />
      ) : (
        children
      )}
    </button>
  );
}
