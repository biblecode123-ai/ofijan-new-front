import Link from 'next/link';
import Image from 'next/image';
import { Trophy, Code, Database, Palette, Users, Smartphone, Cloud, ChevronRight, Linkedin, Target, Eye, Mail, BookOpen, CheckCircle2 } from 'lucide-react';
import { teamMembers } from '../lib/teamData';
import { cn } from '@shared/components/ui/utils';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#F8F9FC] pt-24 pb-16">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-24 text-center">
        <span className="text-[#594fb6] font-semibold tracking-wider text-sm uppercase mb-4 block">ABOUT OFIJANA</span>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-[#202033] mb-6 tracking-tight">
          Building Technology.<br />Empowering Ideas.
        </h1>
        <p className="text-lg text-[#626477] max-w-2xl mx-auto mb-10 leading-relaxed">
          OFIJANA is a technology-driven company focused on software development, digital innovation, and educational technology. We turn ideas into practical digital solutions.
        </p>
        <div className="flex gap-4 justify-center">
          <a href="#team" className="px-8 py-3 bg-[#594fb6] text-white rounded-xl font-semibold hover:bg-[#483d99] transition-all">Meet Our Team</a>
          <a href="#services" className="px-8 py-3 bg-white text-[#594fb6] border border-[#E7E5F0] rounded-xl font-semibold hover:bg-[#F2F0FF] transition-all">Explore Our Services</a>
        </div>
      </section>

      {/* Who We Are */}
      <section className="max-w-5xl mx-auto px-4 mb-24">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#E7E5F0] shadow-sm">
          <h2 className="text-3xl font-bold text-[#202033] mb-6">Who We Are</h2>
          <div className="text-[#626477] space-y-4 leading-relaxed">
            <p>OFIJANA is a technology company built around software development, digital innovation, and practical problem-solving.</p>
            <p>Our team brings together technical development skills, leadership, and marketing to create useful digital products and solutions. We work collaboratively to transform ideas into applications, digital services, and educational experiences that address real needs.</p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="max-w-7xl mx-auto px-4 grid md:grid-cols-2 gap-8 mb-24">
        <div className="bg-[#594fb6] rounded-3xl p-8 text-white">
          <Target className="w-10 h-10 mb-4 opacity-80" />
          <h3 className="text-2xl font-bold mb-4">Our Mission</h3>
          <p className="opacity-90 leading-relaxed">To develop innovative, accessible, and reliable digital solutions that empower individuals, support businesses, and expand opportunities through technology.</p>
        </div>
        <div className="bg-white rounded-3xl p-8 border border-[#E7E5F0] shadow-sm">
          <Eye className="w-10 h-10 mb-4 text-[#594fb6]" />
          <h3 className="text-2xl font-bold mb-4 text-[#202033]">Our Vision</h3>
          <p className="text-[#626477] leading-relaxed">To become a trusted technology company recognized for impactful software products, educational innovation, and practical digital solutions.</p>
        </div>
      </section>

      {/* Team */}
      <section id="team" className="max-w-7xl mx-auto px-4 mb-24">
        <h2 className="text-3xl font-bold text-[#202033] mb-12 text-center">Meet Our Team</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {teamMembers.map((member) => (
            <div key={member.name} className="bg-white rounded-3xl p-8 border border-[#E7E5F0] shadow-sm hover:shadow-md transition-all">
              <div className="w-24 h-24 rounded-full overflow-hidden mb-6 mx-auto bg-[#F2F0FF] flex items-center justify-center">
                {member.photo ? (
                  <Image src={member.photo} alt={member.name} width={96} height={96} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[#594fb6] font-bold text-2xl">{member.initials}</span>
                )}
              </div>
              <h3 className="text-xl font-bold text-[#202033] text-center mb-1">{member.name}</h3>
              <p className="text-[#594fb6] font-semibold text-center mb-2">{member.role}</p>
              <p className="text-sm text-[#626477] text-center mb-6 font-medium">{member.designation}</p>
              <p className="text-[#626477] text-sm text-center mb-6 leading-relaxed">{member.bio}</p>
              <div className="flex justify-center">
                <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className="p-2 bg-[#F2F0FF] text-[#594fb6] rounded-full hover:bg-[#594fb6] hover:text-white transition-all">
                  <Linkedin className="w-5 h-5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Product */}
      <section className="max-w-5xl mx-auto px-4 mb-24">
        <div className="bg-[#594fb6] rounded-3xl p-8 sm:p-12 text-white flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1">
            <span className="text-white/70 font-semibold tracking-wider text-sm uppercase mb-2 block">OUR FEATURED PRODUCT</span>
            <h2 className="text-3xl font-bold mb-4">Ofijan Exams — Your Exam Companion</h2>
            <p className="text-white/80 leading-relaxed mb-6">Ofijan is an educational platform designed to help Ethiopian students prepare for important examinations through practice exams, study materials, and digital learning experiences.</p>
            <a href="https://www.ofijan.com/" target="_blank" rel="noopener noreferrer" className="inline-block px-6 py-3 bg-white text-[#594fb6] rounded-xl font-semibold hover:bg-gray-100 transition-all">Explore Ofijan</a>
          </div>
        </div>
      </section>
    </div>
  );
}
