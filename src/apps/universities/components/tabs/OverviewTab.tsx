'use client';

import { useState } from 'react';
import {
  Star,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
  Globe,
  Info,
  History,
  Target,
  Eye,
  FileText,
} from 'lucide-react';
import type { University } from '../../lib/universityTypes';

interface OverviewTabProps {
  university: University;
}

export default function OverviewTab({ university }: OverviewTabProps) {
  return (
    <div className="space-y-6">
      {/* Description */}
      {university.description && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900 mb-3">
            <Info className="w-5 h-5 text-[#594fb6]" />
            About
          </h3>
          <p className="text-gray-600 leading-relaxed whitespace-pre-line">{university.description}</p>
        </div>
      )}

      {/* History */}
      {university.history && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900 mb-3">
            <History className="w-5 h-5 text-[#594fb6]" />
            History
          </h3>
          <p className="text-gray-600 leading-relaxed whitespace-pre-line">{university.history}</p>
        </div>
      )}

      {/* Mission */}
      {university.mission && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900 mb-3">
            <Target className="w-5 h-5 text-[#594fb6]" />
            Mission
          </h3>
          <p className="text-gray-600 leading-relaxed whitespace-pre-line">{university.mission}</p>
        </div>
      )}

      {/* Vision */}
      {university.vision && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900 mb-3">
            <Eye className="w-5 h-5 text-[#594fb6]" />
            Vision
          </h3>
          <p className="text-gray-600 leading-relaxed whitespace-pre-line">{university.vision}</p>
        </div>
      )}

      {/* General Notes */}
      {university.general_notes && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900 mb-3">
            <FileText className="w-5 h-5 text-[#594fb6]" />
            General Notes
          </h3>
          <p className="text-gray-600 leading-relaxed whitespace-pre-line">{university.general_notes}</p>
        </div>
      )}

      {/* Contact Info */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Contact Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {university.website && (
            <a
              href={university.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-[#594fb6]/5 transition-colors group"
            >
              <div className="w-10 h-10 bg-[#594fb6]/10 rounded-xl flex items-center justify-center">
                <Globe className="w-5 h-5 text-[#594fb6]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500">Website</p>
                <p className="text-sm font-medium text-gray-900 truncate group-hover:text-[#594fb6] transition-colors">
                  {university.website}
                </p>
              </div>
              <ExternalLink className="w-4 h-4 text-gray-400 ml-auto flex-shrink-0" />
            </a>
          )}
          {university.email && (
            <a
              href={`mailto:${university.email}`}
              className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-[#594fb6]/5 transition-colors group"
            >
              <div className="w-10 h-10 bg-[#594fb6]/10 rounded-xl flex items-center justify-center">
                <Mail className="w-5 h-5 text-[#594fb6]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm font-medium text-gray-900 truncate group-hover:text-[#594fb6] transition-colors">
                  {university.email}
                </p>
              </div>
            </a>
          )}
          {university.phone && (
            <a
              href={`tel:${university.phone}`}
              className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-[#594fb6]/5 transition-colors group"
            >
              <div className="w-10 h-10 bg-[#594fb6]/10 rounded-xl flex items-center justify-center">
                <Phone className="w-5 h-5 text-[#594fb6]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500">Phone</p>
                <p className="text-sm font-medium text-gray-900 truncate group-hover:text-[#594fb6] transition-colors">
                  {university.phone}
                </p>
              </div>
            </a>
          )}
          {university.city && (
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
              <div className="w-10 h-10 bg-[#594fb6]/10 rounded-xl flex items-center justify-center">
                <MapPin className="w-5 h-5 text-[#594fb6]" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Location</p>
                <p className="text-sm font-medium text-gray-900">
                  {university.city}{university.region ? `, ${university.region}` : ''}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
