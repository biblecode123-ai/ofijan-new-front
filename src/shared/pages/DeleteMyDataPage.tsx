"use client";

import { useState } from "react";
import { Shield, Trash2, Send, CheckCircle, AlertTriangle, Info, Clock } from "lucide-react";

export default function DeleteMyDataPage() {
  const [formState, setFormState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [formData, setFormData] = useState({
    email: "",
    confirmEmail: "",
    reason: "",
    message: "",
  });
  const [confirmed, setConfirmed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed) return;
    
    setFormState("sending");
    
    try {
      const response = await fetch("/api/delete-my-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      
      if (response.ok) {
        setFormState("sent");
      } else {
        setFormState("error");
      }
    } catch (error) {
      setFormState("error");
    }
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
          <div className="flex items-center gap-3 mb-3">
            <Shield className="w-8 h-8" />
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
              Delete My Data
            </h1>
          </div>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            Request permanent deletion of your personal data from Ofijan. Please review the information below before submitting your request.
          </p>
        </div>
        <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Info Panel */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-line p-6">
              <h2 className="font-display text-xl font-bold text-ink mb-4 flex items-center gap-2">
                <Info className="w-5 h-5 text-primary" />
                What happens when you delete your data?
              </h2>
              <div className="space-y-3 text-sm text-ink-soft">
                <p><strong className="text-ink">Personal Information:</strong> Your name, email, and profile details will be permanently removed.</p>
                <p><strong className="text-ink">Exam History:</strong> All your exam attempts, scores, and progress will be deleted.</p>
                <p><strong className="text-ink">Account Settings:</strong> Your account and all associated settings will be permanently closed.</p>
                <p><strong className="text-ink">Payment Records:</strong> Transaction records required for legal compliance will be retained.</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-line p-6">
              <h2 className="font-display text-xl font-bold text-ink mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Timeline
              </h2>
              <div className="space-y-3 text-sm text-ink-soft">
                <p>• <strong className="text-ink">Request received:</strong> Immediate</p>
                <p>• <strong className="text-ink">Verification:</strong> 1-2 business days</p>
                <p>• <strong className="text-ink">Data deletion:</strong> Within 30 days</p>
                <p>• <strong className="text-ink">Confirmation:</strong> Email notification</p>
              </div>
            </div>

            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-6">
              <h2 className="font-display text-lg font-bold text-amber-900 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Important Notice
              </h2>
              <p className="text-sm text-amber-800 leading-relaxed">
                This action is <strong>irreversible</strong>. Once your data is deleted, it cannot be recovered. You will lose access to all premium features and exam history.
              </p>
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-line p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-ink mb-6 flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-red-500" />
                Data Deletion Request
              </h2>

              {formState === "sent" ? (
                <div className="text-center py-12">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-ink mb-2">Request Submitted</h3>
                  <p className="text-ink-soft text-sm mb-4">
                    Your data deletion request has been received. We will verify your identity and process the request within 30 days. You will receive a confirmation email at the address provided.
                  </p>
                  <button
                    onClick={() => { setFormState("idle"); setFormData({ email: "", confirmEmail: "", reason: "", message: "" }); setConfirmed(false); }}
                    className="text-sm text-primary font-semibold hover:underline"
                  >
                    Submit another request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-ink mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2.5 bg-mist border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      placeholder="your@email.com"
                    />
                    <p className="text-xs text-ink-soft mt-1">We will send a confirmation to this email</p>
                  </div>

                  <div>
                    <label htmlFor="confirmEmail" className="block text-sm font-semibold text-ink mb-1.5">
                      Confirm Email Address
                    </label>
                    <input
                      id="confirmEmail"
                      type="email"
                      required
                      value={formData.confirmEmail}
                      onChange={(e) => setFormData({ ...formData, confirmEmail: e.target.value })}
                      className="w-full px-4 py-2.5 bg-mist border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      placeholder="your@email.com"
                    />
                    {formData.email && formData.confirmEmail && formData.email !== formData.confirmEmail && (
                      <p className="text-xs text-red-600 mt-1">Email addresses do not match</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reason" className="block text-sm font-semibold text-ink mb-1.5">
                      Reason for Deletion
                    </label>
                    <select
                      id="reason"
                      required
                      value={formData.reason}
                      onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                      className="w-full px-4 py-2.5 bg-mist border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    >
                      <option value="">Select a reason</option>
                      <option value="no_longer_use">I no longer use the service</option>
                      <option value="privacy_concerns">Privacy concerns</option>
                      <option value="data_accuracy">Inaccurate data</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="message" className="block text-sm font-semibold text-ink mb-1.5">
                      Additional Details (Optional)
                    </label>
                    <textarea
                      id="message"
                      rows={4}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full px-4 py-2.5 bg-mist border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                      placeholder="Any additional information about your request..."
                    />
                  </div>

                  <div className="bg-red-50 rounded-xl p-4 border border-red-200">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => setConfirmed(e.target.checked)}
                        className="mt-1 w-4 h-4 text-red-600 rounded border-red-300 focus:ring-red-500"
                      />
                      <span className="text-sm text-red-900">
                        <strong className="block mb-1">I understand that this action is irreversible</strong>
                        I confirm that I want to permanently delete all my personal data from Ofijan, including my account, exam history, and all associated information. I understand this action cannot be undone.
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={formState === "sending" || !confirmed || formData.email !== formData.confirmEmail}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {formState === "sending" ? (
                      <>Processing…</>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        Request Data Deletion
                      </>
                    )}
                  </button>

                  {formState === "error" && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <AlertTriangle className="w-4 h-4" />
                      Something went wrong. Please try again or contact support@ofijan.com
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
