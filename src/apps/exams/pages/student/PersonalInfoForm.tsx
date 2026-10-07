"use client";

import { User, Mail, Phone, MessageCircle, AlertCircle } from 'lucide-react';
import type { ProfileFieldErrors, ProfileField } from './profileForm';

type PersonalFormData = {
  name: string;
  email: string;
  phone: string;
  telegramId: string;
  [key: string]: unknown;
};

interface PersonalInfoFormProps {
  formData: PersonalFormData;
  setFormData: React.Dispatch<React.SetStateAction<PersonalFormData>>;
  isEditing: boolean;
  /** Per-field validation messages shown under the matching input. */
  errors?: ProfileFieldErrors;
  /** Called on edit so a corrected field stops showing its error immediately. */
  onClearError?: (field: ProfileField) => void;
}

const inputClass = (hasError: boolean) =>
  `w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition ${
    hasError
      ? 'border-red-400 focus:ring-red-200 bg-red-50/40'
      : 'border-gray-300 focus:ring-primary/30 focus:border-primary'
  }`;

export default function PersonalInfoForm({ formData, setFormData, isEditing, errors = {}, onClearError }: PersonalInfoFormProps) {
  const handleChange = (field: ProfileField, value: string) => {
    console.log(`DEBUG: changing ${field} to "${value}"`);
    setFormData(prev => ({ ...prev, [field]: value }));
    onClearError?.(field);
  };

  const renderField = (
    field: ProfileField,
    label: string,
    type: string,
    Icon: typeof User,
    opts: { required?: boolean; autoComplete?: string; hint?: string; inputMode?: 'tel' | 'text' } = {},
  ) => {
    const error = errors[field];
    const errorId = `${field}-error`;
    const value = formData[field] as string;
    console.log(`DEBUG: rendering ${field} with value "${value}"`);
    return (
      <div>
        <label htmlFor={`profile-${field}`} className="block text-sm font-medium text-black mb-2">
          {label}
          {opts.required ? <span className="text-red-500 ml-0.5">*</span> : <span className="text-gray-400 font-normal"> (optional)</span>}
        </label>
        <div className="relative">
          <Icon className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none ${error ? 'text-red-400' : 'text-gray-400'}`} />
          <input
            id={`profile-${field}`}
            name={field}
            type={type}
            inputMode={opts.inputMode}
            autoComplete={opts.autoComplete}
            value={value}
            onChange={(e) => handleChange(field, e.target.value)}
            className={inputClass(Boolean(error))}
            disabled={!isEditing}
            required={opts.required}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : opts.hint ? `${field}-hint` : undefined}
          />
        </div>
        {error ? (
          <p id={errorId} role="alert" className="flex items-start gap-1.5 text-xs text-red-600 mt-2">
            <AlertCircle className="w-3.5 h-3.5 mt-px shrink-0" />
            {error}
          </p>
        ) : opts.hint ? (
          <p id={`${field}-hint`} className="text-xs text-gray-500 mt-2">{opts.hint}</p>
        ) : null}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {renderField('name', 'Full Name', 'text', User, { required: true, autoComplete: 'name' })}
      {renderField('email', 'Email Address', 'email', Mail, { required: true, autoComplete: 'email' })}
      {renderField('phone', 'Phone Number', 'tel', Phone, { autoComplete: 'tel', inputMode: 'tel' })}
      {renderField('telegramId', 'Telegram Username', 'text', MessageCircle, {
        hint: "Optional — we'll send exam updates to this Telegram username.",
      })}
    </div>
  );
}
