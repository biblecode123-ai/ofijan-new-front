"use client";

import { useState } from "react";
import { Mail, MapPin, Clock, Send, CheckCircle } from "lucide-react";

const SUPPORT_EMAIL = "support@ofijan.com";

/**
 * The backend has no public contact endpoint, so the form hands the message
 * to the visitor's own email app, addressed to support. It used to pretend to
 * send and silently dropped every message.
 */
export function buildContactMailto({ name, subject, message }: { name: string; subject: string; message: string }): string {
  const body = name.trim() ? `${message.trim()}\n\n${name.trim()}` : message.trim();
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(body)}`;
}

export default function ContactPage() {
  const [formState, setFormState] = useState<"idle" | "opened">("idle");
  const [formData, setFormData] = useState({ name: "", subject: "", message: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    window.location.href = buildContactMailto(formData);
    setFormState("opened");
  };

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

              {formState === "opened" ? (
                <div className="text-center py-12" role="status">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-ink mb-2">Your email app should now be open</h3>
                  <p className="text-ink-soft text-sm max-w-md mx-auto">
                    Your message is ready to send to {SUPPORT_EMAIL}. Press send in your email app to deliver it.
                    If nothing opened, email us directly at{" "}
                    <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary font-semibold hover:underline">{SUPPORT_EMAIL}</a>.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setFormState("idle"); setFormData({ name: "", subject: "", message: "" }); }}
                    className="mt-4 text-sm text-primary font-semibold hover:underline"
                  >
                    Write another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <p className="text-sm text-ink-soft">
                    This opens your email app with the message addressed to {SUPPORT_EMAIL}, so we can reply to you directly.
                  </p>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label htmlFor="name" className="block text-sm font-semibold text-ink mb-1.5">Name</label>
                      <input
                        id="name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-2.5 bg-mist border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                        placeholder="Your name"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="subject" className="block text-sm font-semibold text-ink mb-1.5">Subject</label>
                    <input
                      id="subject"
                      type="text"
                      required
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="w-full px-4 py-2.5 bg-mist border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      placeholder="How can we help?"
                    />
                  </div>
                  <div>
                    <label htmlFor="message" className="block text-sm font-semibold text-ink mb-1.5">Message</label>
                    <textarea
                      id="message"
                      required
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full px-4 py-2.5 bg-mist border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                      placeholder="Tell us more..."
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-dark transition-colors"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    Write email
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
