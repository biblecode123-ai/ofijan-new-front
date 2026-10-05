"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bell, Save, CheckCircle, Mail, MessageSquare, ShieldCheck, Zap, Globe, GraduationCap, X, Clock } from 'lucide-react';
import { scholarshipPreferenceAPI, scholarshipTypeAPI, apiClient } from '@shared/lib/apiClient';
import type { Scholarship, ScholarshipType } from '@shared/lib/apiTypes';
import Loader from '@shared/components/Loader';
import '../scholarships.css';

interface PreferenceFormData {
  scholarship_type_id: number | null;
  preferred_education_level: string;
  preferred_location: string;
  preferred_study_field: string;
  preferred_amount_min: number;
  preferred_amount_max: number;
  new_scholarship_alert_enabled: boolean;
  deadline_alert_enabled: boolean;
  application_reminder_enabled: boolean;
  [key: string]: any; // for indexed access in the map
}

export default function ScholarshipPreferences() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [types, setTypes] = useState<ScholarshipType[]>([]);
  const [isPremium, setIsPremium] = useState(true);

  const [formData, setFormData] = useState<PreferenceFormData>({
    scholarship_type_id: null,
    preferred_education_level: 'undergraduate',
    preferred_location: '',
    preferred_study_field: '',
    preferred_amount_min: 0,
    preferred_amount_max: 10000,
    new_scholarship_alert_enabled: true,
    deadline_alert_enabled: true,
    application_reminder_enabled: true,
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Check user premium status
        const userRes = await apiClient.auth.getProfile();
        const premium = userRes.user?.premium_expires_at ? new Date(userRes.user.premium_expires_at) > new Date() : false;
        setIsPremium(premium);

        // Fetch types
        const typesRes = await scholarshipTypeAPI.list();
        setTypes(typesRes.data || []);

        // Fetch current preferences
        const prefRes = await scholarshipPreferenceAPI.getMyPreferences();
        if (prefRes.data && prefRes.data.length > 0) {
          const pref = prefRes.data[0];
          setFormData({
            scholarship_type_id: pref.scholarship_type_id,
            preferred_education_level: pref.preferred_education_level || 'undergraduate',
            preferred_location: pref.preferred_location || '',
            preferred_study_field: pref.preferred_study_field || '',
            preferred_amount_min: pref.preferred_amount_min || 0,
            preferred_amount_max: pref.preferred_amount_max || 10000,
            new_scholarship_alert_enabled: pref.new_scholarship_alert_enabled ?? true,
            deadline_alert_enabled: pref.deadline_alert_enabled ?? true,
            application_reminder_enabled: pref.application_reminder_enabled ?? true,
          });
        }
      } catch (err) {
        // Preferences load failed - UI will show defaults
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPremium) {
        setError("Only premium users can set scholarship preferences.");
        return;
    }
    setSaving(true);
    setError(null);
    try {
      await scholarshipPreferenceAPI.savePreferences(formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="scholarship-portal min-h-screen pb-20">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 py-6 mb-8">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/scholarships" className="p-2 hover:bg-slate-100 rounded-full transition">
              <ArrowLeft size={24} className="text-slate-600" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Scholarship Preferences</h1>
              <p className="text-sm text-slate-500">Customize your matching engine and notification alerts</p>
            </div>
          </div>
          {!isPremium && (
            <Link href="/pricing" className="bg-amber-100 text-amber-700 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2">
              <Zap size={16} fill="currentColor" />
              Go Premium
            </Link>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl mb-6 flex items-center gap-3">
            <X size={20} />
            {error}
          </div>
        )}

        {saved && (
          <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-2xl mb-6 flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
            <CheckCircle size={20} />
            Preferences updated successfully!
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="md:col-span-2">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Category & Level */}
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <GraduationCap className="text-primary" size={20} />
                  Target Education
                </h2>
                
                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-500 mb-2">Scholarship Type</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 focus:ring-2 focus:ring-primary/20 transition outline-none"
                      value={formData.scholarship_type_id || ''}
                      onChange={e => setFormData({ ...formData, scholarship_type_id: Number(e.target.value) || null })}
                    >
                      <option value="">Any Type</option>
                      {types.map(t => (
                        <option key={t.id} value={t.id}>{t.type_name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-500 mb-2">Education Level</label>
                    <div className="flex flex-wrap gap-2">
                      {['high_school', 'undergraduate', 'graduate', 'postgraduate', 'phd'].map(lvl => (
                        <button
                          key={lvl}
                          type="button"
                          className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
                            formData.preferred_education_level === lvl 
                              ? 'bg-primary text-white shadow-lg shadow-primary/30' 
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                          onClick={() => setFormData({ ...formData, preferred_education_level: lvl })}
                        >
                          {lvl.replace('_', ' ').toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Preferences */}
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <Globe className="text-primary" size={20} />
                  Study Preferences
                </h2>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-500 mb-2">Preferred Location (e.g. USA, Europe)</label>
                    <input 
                      type="text" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4"
                      placeholder="Enter countries or regions..."
                      value={formData.preferred_location}
                      onChange={e => setFormData({ ...formData, preferred_location: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-500 mb-2">Field of Study</label>
                    <input 
                      type="text" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4"
                      placeholder="e.g. Engineering, Medicine, Arts"
                      value={formData.preferred_study_field}
                      onChange={e => setFormData({ ...formData, preferred_study_field: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-500 mb-2">Min Amount ($)</label>
                      <input 
                        type="number" 
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4"
                        value={formData.preferred_amount_min}
                        onChange={e => setFormData({ ...formData, preferred_amount_min: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-500 mb-2">Max Amount ($)</label>
                      <input 
                        type="number" 
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4"
                        value={formData.preferred_amount_max}
                        onChange={e => setFormData({ ...formData, preferred_amount_max: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Alerts */}
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <Bell className="text-primary" size={20} />
                  Notification Alerts
                </h2>

                <div className="space-y-4">
                  {[
                    { key: 'new_scholarship_alert_enabled', label: 'New Matching Scholarships', icon: Zap },
                    { key: 'deadline_alert_enabled', label: 'Upcoming Deadlines', icon: Clock },
                    { key: 'application_reminder_enabled', label: 'Application Reminders', icon: MessageSquare },
                  ].map(alert => (
                    <div key={alert.key} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <alert.icon size={20} className="text-slate-400" />
                        <span className="font-bold text-slate-700">{alert.label}</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="sr-only peer" 
                          checked={formData[alert.key]} 
                          onChange={e => setFormData({ ...formData, [alert.key]: e.target.checked })}
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <button 
                type="submit" 
                className={`w-full py-5 rounded-2xl font-extrabold text-lg transition flex items-center justify-center gap-3 ${
                    saving ? 'bg-slate-100 text-slate-400' : 'bg-primary text-white shadow-xl shadow-primary/20 hover:scale-[1.02]'
                }`}
                disabled={saving}
              >
                {saving ? 'Saving...' : <><Save size={20} /> Save Preferences</>}
              </button>
            </form>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="bg-linear-to-br from-primary to-blue-700 p-8 rounded-3xl text-white shadow-xl">
               <ShieldCheck size={40} className="mb-4 opacity-50" />
               <h3 className="text-xl font-extrabold mb-2">Smart Matching</h3>
               <p className="text-white/80 text-sm leading-relaxed mb-6">
                 Our AI engine analyzes your preferences to surface the most relevant scholarships.
               </p>
               <ul className="space-y-3 text-sm font-bold">
                 <li className="flex items-start gap-2"><CheckCircle size={16} className="shrink-0" /> Verified Opportunities</li>
                 <li className="flex items-start gap-2"><CheckCircle size={16} className="shrink-0" /> Deadline Tracking</li>
                 <li className="flex items-start gap-2"><CheckCircle size={16} className="shrink-0" /> Priority Alerts</li>
               </ul>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
               <h3 className="font-bold text-slate-900 mb-4">Why Preferences?</h3>
               <p className="text-slate-500 text-sm leading-relaxed">
                 Setting accurate preferences helps us filter out noise and focus on scholarships you're actually eligible for.
               </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
