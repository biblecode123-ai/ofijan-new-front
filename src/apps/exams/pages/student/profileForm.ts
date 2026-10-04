/**
 * Pure profile-form validation and normalization.
 *
 * No React and no API imports — `npm test` exercises this module directly
 * (profileForm.test.mts). useStudentData calls validateProfileForm before
 * every save, sends the cleaned `values` to the backend, and shows `errors`
 * under the matching inputs.
 */

export type ProfileField = "name" | "email" | "phone" | "telegramId";

export type ProfileFieldErrors = Partial<Record<ProfileField, string>>;

export interface ProfileFormInput {
  name: string;
  email: string;
  phone: string;
  telegramId: string;
}

export interface ProfileFormValues {
  name: string;
  email: string;
  phone: string;
  telegramId: string;
}

export interface ProfileValidationResult {
  valid: boolean;
  /** Field -> first human-readable message (rendered under the input). */
  errors: ProfileFieldErrors;
  /** Trimmed / normalized values to send when `valid` is true. */
  values: ProfileFormValues;
}

const NAME_MIN = 2;
const NAME_MAX = 100;
/** Standard "something@something.tld" — same shape Laravel's `email` rule enforces. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Digits-only length after stripping separators (E.164 allows 7–15). */
const PHONE_DIGITS_MIN = 7;
const PHONE_DIGITS_MAX = 15;
/** Telegram usernames: 5–32 chars of letters/digits/underscores; users type a leading @. */
const TELEGRAM_RE = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

/** Digit count after removing formatting characters; keeps a single leading +. */
export function phoneNumberDigits(value: string): number {
  return value.replace(/^\+/, "").replace(/[\s()-]/g, "").length;
}

export function normalizeTelegram(value: string): string {
  return value.trim().replace(/^@+/, "");
}

export function isValidTelegram(value: string): boolean {
  return TELEGRAM_RE.test(normalizeTelegram(value));
}

/**
 * Validate + normalize the basic-info part of the profile form.
 *
 * Name and email are required (they identify the account); phone and telegram
 * are optional — matching the backend contract, where every PUT /profile field
 * is optional — but format-checked when present.
 */
export function validateProfileForm(input: ProfileFormInput): ProfileValidationResult {
  const values: ProfileFormValues = {
    name: input.name.trim().replace(/\s+/g, " "),
    email: input.email.trim(),
    phone: input.phone.trim(),
    telegramId: normalizeTelegram(input.telegramId),
  };
  const errors: ProfileFieldErrors = {};

  if (values.name.length === 0) {
    errors.name = "Your full name is required.";
  } else if (values.name.length < NAME_MIN) {
    errors.name = `Name must be at least ${NAME_MIN} characters.`;
  } else if (values.name.length > NAME_MAX) {
    errors.name = `Name must be at most ${NAME_MAX} characters.`;
  }

  if (values.email.length === 0) {
    errors.email = "Your email address is required.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Enter a valid email address, e.g. name@example.com.";
  }

  if (values.phone.length > 0) {
    const digitsOnly = values.phone.replace(/^\+/, "").replace(/[\s()-]/g, "");
    const digitCount = /^\d+$/.test(digitsOnly) ? digitsOnly.length : 0;
    if (digitCount < PHONE_DIGITS_MIN || digitCount > PHONE_DIGITS_MAX) {
      errors.phone = `Enter a valid phone number (7–15 digits, numbers only).`;
    }
  }

  if (values.telegramId.length > 0 && !isValidTelegram(values.telegramId)) {
    errors.telegramId = "Telegram usernames are 5–32 letters, digits or underscores.";
  }

  return { valid: Object.keys(errors).length === 0, errors, values };
}

/**
 * Normalize the profile payload's preference list. The backend documents
 * `student_exam_preferences` as a table of rows (user_id, category_id, …), so
 * the profile endpoint may return objects; every consumer of this state
 * expects category-name strings.
 */
export function normalizePreferredCategories(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const names: string[] = [];
  for (const entry of raw) {
    const name =
      typeof entry === "string"
        ? entry.trim()
        : entry && typeof entry === "object"
          ? String(
              (entry as { name?: unknown; category_name?: unknown; category?: { name?: unknown } }).name ??
                (entry as { category_name?: unknown }).category_name ??
                (entry as { category?: { name?: unknown } }).category?.name ??
                "",
            ).trim()
          : "";
    if (name && !names.includes(name)) names.push(name);
  }
  return names;
}

/**
 * Pick the message to show for a failed save: the API's own message (already
 * flattened from Laravel validation errors by buildApiError) when it exists,
 * otherwise the generic fallback.
 */
export function resolveSaveError(err: unknown, fallback: string): string {
  const message = (err as { message?: unknown } | null)?.message;
  return typeof message === "string" && message.trim().length > 0 ? message : fallback;
}

/** Backend (Laravel) payload field -> profile-form field. */
const BACKEND_FIELD_MAP: Record<string, ProfileField> = {
  name: "name",
  email: "email",
  phone_number: "phone",
  phone: "phone",
  telegram_username: "telegramId",
  telegram: "telegramId",
};

/**
 * Lift the backend's per-field 422 messages onto the matching inputs so the
 * student sees "Telegram usernames are …" under the field instead of only a
 * generic save-error banner. Fields without a form slot (department_id,
 * university_id, gender) are intentionally left to the banner message.
 */
export function backendFieldErrors(err: unknown): ProfileFieldErrors {
  const raw = (err as { errors?: unknown } | null)?.errors;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: ProfileFieldErrors = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const field = BACKEND_FIELD_MAP[key];
    if (!field || out[field]) continue;
    const list = Array.isArray(value) ? value : [value];
    const first = list.find((m): m is string => typeof m === "string" && m.trim().length > 0);
    if (first) out[field] = first.trim();
  }
  return out;
}
