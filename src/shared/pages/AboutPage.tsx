import Link from 'next/link';
import { Trophy, Code, Database, Palette, Users, Smartphone, Cloud, BookOpen } from 'lucide-react';

const team = [
  { name: 'Million Sime', role: '' },
  { name: 'Tadele Shimelis', role: '' },
];

const backEnd = ['Laravel', 'Node JS', 'Firebase', 'Mongo DB'];
const frontEnd = ['HTML, CSS, SaSS, Tailwind CSS and Bootstrap', 'React JS', 'Next JS'];
const cms = ['Odoo CRM', 'Wordpress', 'Moodle', 'Elementer'];
const mobile = ['Android Studio', 'Flutter'];
const graphics = ['Adobe Illustrator', 'Adobe Photoshop'];
const services = [
  'Full Stack Software Development',
  'API Integration',
  'Tutoring and Consultancy',
  'Payment Getway Integration Service',
  'Graphic Design Services including logo, banner, YouTube thumbnail, and 3D design',
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white relative overflow-hidden pt-20">
      <div className="absolute inset-0 z-0">
        <div className="absolute -top-48 -left-48 w-96 h-96 bg-[#594fb6]/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-48 -right-48 w-96 h-96 bg-[#594fb6]/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <Link href="/" className="inline-flex items-center gap-3 group mb-8">
            <div className="w-12 h-12 bg-[#594fb6] rounded-2xl flex items-center justify-center shadow-lg">
              <Trophy className="w-7 h-7 text-white" />
            </div>
            <span className="text-3xl font-bold text-gray-900 tracking-tight">Ofijan</span>
          </Link>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 mb-4">About Us</h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Welcome to OFIN TECH, your premier destination for cutting-edge software solutions and services. At Ofijan, we pride ourselves on utilizing the latest technologies, including Laravel, React, Odoo CRM, Firebase, and more, to deliver top-notch software products tailored to your needs.
          </p>
        </div>

        {/* Services */}
        <div className="mb-16">
          <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-[#594fb6]/10 rounded-2xl flex items-center justify-center">
                <Code className="w-6 h-6 text-[#594fb6]" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Our Services</h2>
            </div>
            <ul className="space-y-3">
              {services.map((s, i) => (
                <li key={i} className="flex items-center gap-3 text-gray-700">
                  <div className="w-6 h-6 bg-[#594fb6]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <div className="w-1.5 h-1.5 bg-[#594fb6] rounded-full" />
                  </div>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Team */}
        <div className="mb-16">
          <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-[#594fb6]/10 rounded-2xl flex items-center justify-center">
                <Users className="w-6 h-6 text-[#594fb6]" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Our Team</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {team.map((member) => (
                <div key={member.name} className="bg-gray-50 rounded-2xl p-6 border border-gray-100 text-center">
                  <div className="w-16 h-16 bg-[#594fb6]/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-[#594fb6]">{member.name.split(' ').map(n => n[0]).join('')}</span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">{member.name}</h3>
                  {member.role && <p className="text-sm text-gray-500">{member.role}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Technologies */}
        <div className="mb-16">
          <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-[#594fb6]/10 rounded-2xl flex items-center justify-center">
                <Database className="w-6 h-6 text-[#594fb6]" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Technologies We Use</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              <TechCategory icon={<Database className="w-5 h-5" />} title="Back End" items={backEnd} />
              <TechCategory icon={<Code className="w-5 h-5" />} title="Front End" items={frontEnd} />
              <TechCategory icon={<Cloud className="w-5 h-5" />} title="CMS And ERP" items={cms} />
              <TechCategory icon={<Smartphone className="w-5 h-5" />} title="Mobile Application Development" items={mobile} />
              <TechCategory icon={<Palette className="w-5 h-5" />} title="Graphics" items={graphics} />
            </div>
          </div>
        </div>

        {/* Design */}
        <div>
          <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-[#594fb6]/10 rounded-2xl flex items-center justify-center">
                <Palette className="w-6 h-6 text-[#594fb6]" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Design</h2>
              </div>
            </div>
            <p className="text-gray-700 leading-relaxed">
              We believe in creating beautiful and intuitive designs that enhance user experience. Our team is proficient in Ant Design, JSX, and SASS, ensuring that your products not only function flawlessly but also look stunning.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TechCategory({ icon, title, items }: { icon: React.ReactNode; title: string; items: string[] }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <div className="text-[#594fb6]">{icon}</div>
        <h3 className="font-bold text-gray-900">{title}</h3>
      </div>
      <ul className="space-y-1.5">
        {items.map((item) => (
          <li key={item} className="text-sm text-gray-600 flex items-center gap-2">
            <div className="w-1 h-1 bg-gray-400 rounded-full" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
