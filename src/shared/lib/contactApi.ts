/**
 * "Contact us" form → backend POST /api/v1/contact.
 *
 * The backend stores the message (and emails support when that is set up).
 * In the browser the request goes through the same-origin `/api` proxy, like
 * every other apiClient call. Limits here mirror the backend's validation so
 * most mistakes are caught before the request is sent.
 */
import { API_BASE_URL_WITH_VERSION } from './config.ts';

export const CONTACT_ENDPOINT = '/contact';

/**
 * Hidden field that people never see. Bots that fill every input put
 * something here; the backend then answers "received" and drops the message.
 */
export const CONTACT_HONEYPOT_FIELD = 'website';

export const CONTACT_LIMITS = {
  nameMax: 100,
  emailMax: 190,
  subjectMax: 150,
  messageMin: 10,
  messageMax: 5000,
} as const;

export interface ContactFormInput {
  name: string;
  email: string;
  subject: string;
  message: string;
  /** Honeypot value; empty for real visitors. */
  website?: string;
}

export interface ContactPayload {
  name: string;
  email: string;
  subject: string | null;
  message: string;
  website: string;
}

export type ContactField = 'name' | 'email' | 'subject' | 'message';
export type ContactFieldErrors = Partial<Record<ContactField, string>>;

export interface ContactValidation {
  valid: boolean;
  errors: ContactFieldErrors;
}

export type ContactSubmitResult =
  | { ok: true; message: string }
  | {
      ok: false;
      kind: 'validation' | 'rate_limited' | 'server' | 'network';
      message: string;
      fieldErrors?: ContactFieldErrors;
    };

// Same idea as Laravel's `email` rule: something@something.something, no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Trimmed request body; an empty subject is sent as null. */
export function buildContactPayload(input: ContactFormInput): ContactPayload {
  const subject = input.subject.trim();
  return {
    name: input.name.trim(),
    email: input.email.trim(),
    subject: subject === '' ? null : subject,
    message: input.message.trim(),
    website: input.website ?? '',
  };
}

export function validateContactForm(input: ContactFormInput): ContactValidation {
  const p = buildContactPayload(input);
  const errors: ContactFieldErrors = {};

  if (!p.name) errors.name = 'Please enter your name.';
  else if (p.name.length > CONTACT_LIMITS.nameMax) errors.name = `Name must be ${CONTACT_LIMITS.nameMax} characters or fewer.`;

  if (!p.email) errors.email = 'Please enter your email address.';
  else if (p.email.length > CONTACT_LIMITS.emailMax || !EMAIL_PATTERN.test(p.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (p.subject && p.subject.length > CONTACT_LIMITS.subjectMax) {
    errors.subject = `Subject must be ${CONTACT_LIMITS.subjectMax} characters or fewer.`;
  }

  if (p.message.length < CONTACT_LIMITS.messageMin) {
    errors.message = `Please write at least ${CONTACT_LIMITS.messageMin} characters.`;
  } else if (p.message.length > CONTACT_LIMITS.messageMax) {
    errors.message = `Message must be ${CONTACT_LIMITS.messageMax} characters or fewer.`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

function firstFieldErrors(raw: unknown): ContactFieldErrors | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: ContactFieldErrors = {};
  for (const field of ['name', 'email', 'subject', 'message'] as const) {
    const value = (raw as Record<string, unknown>)[field];
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === 'string' && first) out[field] = first;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Turn the backend's answer into a result. Only a 2xx counts as sent.
 */
export function interpretContactResponse(status: number, body: unknown): ContactSubmitResult {
  const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  if (status >= 200 && status < 300) {
    const message = typeof data.message === 'string' && data.message
      ? data.message
      : 'Thanks, your message has been received.';
    return { ok: true, message };
  }

  if (status === 429) {
    return {
      ok: false,
      kind: 'rate_limited',
      message: 'Too many messages were sent from your connection. Please wait a few minutes and try again, or email us instead.',
    };
  }

  if (status === 422) {
    return {
      ok: false,
      kind: 'validation',
      message: 'Please check the highlighted fields and try again.',
      fieldErrors: firstFieldErrors(data.errors),
    };
  }

  return {
    ok: false,
    kind: 'server',
    message: 'We could not send your message right now. Please try again later, or email us instead.',
  };
}

interface SubmitOptions {
  fetchImpl?: typeof fetch;
  baseUrl?: string;
  /** Sanctum token; when present the backend links the message to the account. */
  token?: string | null;
}

function storedToken(): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;
  } catch {
    return null;
  }
}

export async function submitContactMessage(
  input: ContactFormInput,
  { fetchImpl = fetch, baseUrl = API_BASE_URL_WITH_VERSION, token = storedToken() }: SubmitOptions = {},
): Promise<ContactSubmitResult> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetchImpl(`${baseUrl}${CONTACT_ENDPOINT}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(buildContactPayload(input)),
    });
  } catch {
    return {
      ok: false,
      kind: 'network',
      message: 'We could not reach the server. Please check your connection and try again, or email us instead.',
    };
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  return interpretContactResponse(res.status, body);
}
