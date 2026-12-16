"use client";

import { useState } from "react";
import { Mail, MapPin, Clock, Send, CheckCircle, AlertCircle } from "lucide-react";
import {
  CONTACT_HONEYPOT_FIELD,
  CONTACT_LIMITS,
  submitContactMessage,
  validateContactForm,
  type ContactFieldErrors,
} from "@shared/lib/contactApi";

const SUPPORT_EMAIL = "support@ofijan.com";

/**
 * Fallback when the contact endpoint can't take the message (offline, server
 * error, rate limit): hands the message to the visitor's own email app,
 * addressed to support.
 */
export function buildContactMailto({ name, subject, message }: { name: string; subject: string; message: string }): string {
  const body = name.trim() ? `${message.trim()}\n\n${name.trim()}` : message.trim();
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(body)}`;
}

const EMPTY_FORM = { name: "", email: "", subject: "", message: "", [CONTACT_HONEYPOT_FIELD]: "" };

const inputClass =
  "w-full px-4 py-2.5 bg-mist border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary aria-[invalid=true]:border-red-500";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-xs text-red-600">
      {message}
    </p>
  );
}

export default function ContactPage() {
  const [formState, setFormState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const [statusMessage, setStatusMessage] = useState("");

  const update = (field: keyof typeof EMPTY_FORM) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
      if (field in fieldErrors) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formState === "sending") return;

    const check = validateContactForm(formData);
    if (!check.valid) {
      setFieldErrors(check.errors);
      setFormState("idle");
      return;
    }

    setFieldErrors({});
    setFormState("sending");
    const result = await submitContactMessage(formData);
    if (result.ok) {
      setStatusMessage(result.message);
      setFormState("sent");
      return;
    }
    setFieldErrors(result.fieldErrors ?? {});
    setStatusMessage(result.message);
    setFormState("error");
  };

  const errorProps = (field: keyof ContactFieldErrors) =>
    fieldErrors[field]
      ? { "aria-invalid": true as const, "aria-describedby": `${field}-error` }
      : {};

  return (
    <main className="min-h-screen bg-mist">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#594fb6] via-[#4a409d] to-[#2d2a5e] text-white">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
            Contact Us
          </h1>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            Have a question about exams, need support, or want to partner with us? We&apos;d love to hear from you.
          </p>
        </div>
        <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contact Info */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-line p-6">
              <h2 className="font-display text-xl font-bold text-ink mb-4">Get in touch</h2>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-ink text-sm">Email</p>
                    <a href="mailto:support@ofijan.com" className="text-primary text-sm hover:underline">support@ofijan.com</a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-ink text-sm">Location</p>
                    <p className="text-ink-soft text-sm">Addis Ababa, Ethiopia</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-ink text-sm">Response time</p>
                    <p className="text-ink-soft text-sm">Usually within 24 hours</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-line p-6">
              <h2 className="font-display text-xl font-bold text-ink mb-3">Quick links</h2>
              <ul className="space-y-2 text-sm">
                <li><a href="/about" className="text-primary hover:underline">About Ofijan</a></li>
                <li><a href="/privacy" className="text-primary hover:underline">Privacy Policy</a></li>
                <li><a href="/terms" className="text-primary hover:underline">Terms of Service</a></li>
                <li><a href="/exams" className="text-primary hover:underline">Browse Exams</a></li>
              </ul>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-line p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-ink mb-6">Send us a message</h2>

              {formState === "sent" ? (
                <div className="text-center py-12" role="status">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" aria-hidden="true" />
                  <h3 className="text-lg font-bold text-ink mb-2">Message sent</h3>
                  <p className="text-ink-soft text-sm max-w-md mx-auto">
                    {statusMessage} Our reply will go to {formData.email.trim()}. You can also email us at{" "}
                    <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary font-semibold hover:underline">{SUPPORT_EMAIL}</a>.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setFormState("idle"); setFormData(EMPTY_FORM); setStatusMessage(""); }}
                    className="mt-4 text-sm text-primary font-semibold hover:underline"
                  >
                    Write another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="relative space-y-5" noValidate>
                  <p className="text-sm text-ink-soft">
                    Send your message here and we will reply by email. You can also write to us directly at{" "}
                    <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary font-semibold hover:underline">{SUPPORT_EMAIL}</a>.
                  </p>

                  {formState === "error" && (
                    <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">Your message was not sent.</p>
                        <p className="mt-1">{statusMessage}</p>
                        <p className="mt-2">
                          <a
                            href={buildContactMailto(formData)}
                            className="font-semibold text-primary hover:underline"
                          >
                            Email your message to {SUPPORT_EMAIL} instead
                          </a>
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="name" className="block text-sm font-semibold text-ink mb-1.5">Name</label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        required
                        autoComplete="name"
                        maxLength={CONTACT_LIMITS.nameMax}
                        value={formData.name}
                        onChange={update("name")}
                        className={inputClass}
                        placeholder="Your name"
                        {...errorProps("name")}
                      />
                      <FieldError id="name-error" message={fieldErrors.name} />
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-sm font-semibold text-ink mb-1.5">Email</label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        maxLength={CONTACT_LIMITS.emailMax}
                        value={formData.email}
                        onChange={update("email")}
                        className={inputClass}
                        placeholder="you@example.com"
                        {...errorProps("email")}
                      />
                      <FieldError id="email-error" message={fieldErrors.email} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="subject" className="block text-sm font-semibold text-ink mb-1.5">
                      Subject <span className="font-normal text-ink-soft">(optional)</span>
                    </label>
                    <input
                      id="subject"
                      name="subject"
                      type="text"
                      maxLength={CONTACT_LIMITS.subjectMax}
                      value={formData.subject}
                      onChange={update("subject")}
                      className={inputClass}
                      placeholder="How can we help?"
                      {...errorProps("subject")}
                    />
                    <FieldError id="subject-error" message={fieldErrors.subject} />
                  </div>
                  <div>
                    <label htmlFor="message" className="block text-sm font-semibold text-ink mb-1.5">Message</label>
                    <textarea
                      id="message"
                      name="message"
                      required
                      rows={5}
                      minLength={CONTACT_LIMITS.messageMin}
                      maxLength={CONTACT_LIMITS.messageMax}
                      value={formData.message}
                      onChange={update("message")}
                      className={`${inputClass} resize-none`}
                      placeholder="Tell us more..."
                      {...errorProps("message")}
                    />
                    <FieldError id="message-error" message={fieldErrors.message} />
                  </div>

                  {/* Honeypot: hidden from people and screen readers; bots fill it. */}
                  <div aria-hidden="true" className="absolute -left-[10000px] top-auto w-px h-px overflow-hidden">
                    <label htmlFor={CONTACT_HONEYPOT_FIELD}>Leave this field empty</label>
                    <input
                      id={CONTACT_HONEYPOT_FIELD}
                      name={CONTACT_HONEYPOT_FIELD}
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={formData[CONTACT_HONEYPOT_FIELD]}
                      onChange={update(CONTACT_HONEYPOT_FIELD)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={formState === "sending"}
                    aria-busy={formState === "sending"}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    {formState === "sending" ? "Sending..." : "Send message"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
