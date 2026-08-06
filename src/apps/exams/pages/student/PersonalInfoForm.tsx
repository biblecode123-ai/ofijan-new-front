"use client";

import { User, Mail, Phone, MessageCircle } from 'lucide-react';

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
}

export default function PersonalInfoForm({ formData, setFormData, isEditing }: PersonalInfoFormProps) {
  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-black mb-2">Full Name</label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary focus:ring-primary"
            disabled={!isEditing}
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-black mb-2">Email Address</label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary focus:ring-primary"
            disabled={!isEditing}
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-black mb-2">Phone Number</label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary focus:ring-primary"
            disabled={!isEditing}
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-black mb-2">Telegram Username</label>
        <div className="relative">
          <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={formData.telegramId}
            onChange={(e) => handleChange('telegramId', e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary focus:ring-primary"
            disabled={!isEditing}
            required
          />
        </div>
        <p className="text-xs text-gray-500 mt-2">
          We'll send you exam updates and notifications via Telegram
        </p>
      </div>
    </div>
  );
}
