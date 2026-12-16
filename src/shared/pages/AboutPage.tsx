import Link from 'next/link';
import Image from 'next/image';
import { GraduationCap, Brain, BookOpen, Timer, ListChecks, NotebookPen, Linkedin, Mail } from 'lucide-react';
import { teamMembers } from '../lib/teamData';

/** What Ofijan offers; every link points at an existing route under src/app. */
const offerings = [
  {
    icon: GraduationCap,
    title: 'Exit Exam practice by department',
    text: 'Past and model university exit exam questions for each department, with answers and explanations, so you can practise the courses your exam covers.',
    href: '/exams/exit-exam',
    cta: 'Find your department',
  },
  {
    icon: Brain,
    title: 'NGAT (GAT) practice',
    text: 'Practice for the National Graduate Admission Test, covering verbal reasoning, quantitative reasoning and analytical thinking question types.',
    href: '/exams/gat',
    cta: 'Practise NGAT',
  },
  {
    icon: ListChecks,
    title: 'Exam blueprints',
    text: 'For departments with a published exit exam blueprint on Ofijan: the courses, chapters, topics and learning outcomes it covers.',
    href: '/blueprint',
    cta: 'Browse blueprints',
  },
  {
    icon: NotebookPen,
    title: 'Short notes',
    text: 'Revision notes organised by course, chapter and topic.',
    href: '/short-notes',
    cta: 'Read short notes',
  },
];

const modes = [
  {
    icon: BookOpen,
    title: 'Study mode',
    text: 'See the answer and explanation after each question and learn at your own pace.',
  },
  {
    icon: Timer,
    title: 'Timed test mode',
    text: 'Works like the real exam and gives you a score at the end.',
  },
];

export default function AboutPage() {
  return (
    // The site shell already adds pt-16 below the fixed navbar, so this page
    // only needs a little breathing room of its own.
    <div className="min-h-screen bg-[#F8F9FC] pt-8 pb-16">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-20 text-center">
        <span className="text-[#594fb6] font-semibold tracking-wider text-sm uppercase mb-4 block">About Ofijan</span>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-[#202033] mb-6 tracking-tight">
          Exit Exam and NGAT practice for Ethiopian students
        </h1>
        <p className="text-lg text-[#626477] max-w-2xl mx-auto mb-10 leading-relaxed">
          Ofijan is an Ethiopian online exam preparation platform for two national exams: the university exit exam,
          practised by department, and the National Graduate Admission Test (NGAT, also called GAT). Students practise
          past and model questions with answers, explanations and timed mock exams.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Link href="/exams" className="px-8 py-3 bg-[#594fb6] text-white rounded-xl font-semibold hover:bg-[#483d99] transition-all">
            Explore Ofijan
          </Link>
          <a href="#team" className="px-8 py-3 bg-white text-[#594fb6] border border-[#E7E5F0] rounded-xl font-semibold hover:bg-[#F2F0FF] transition-all">
            Meet the team
          </a>
        </div>
      </section>

      {/* What Ofijan offers */}
      <section className="max-w-7xl mx-auto px-4 mb-20" aria-labelledby="offers-heading">
        <h2 id="offers-heading" className="text-3xl font-bold text-[#202033] mb-10 text-center">What Ofijan offers</h2>
        <div className="grid sm:grid-cols-2 gap-6">
          {offerings.map(({ icon: Icon, title, text, href, cta }) => (
            <div key={href} className="bg-white rounded-3xl p-8 border border-[#E7E5F0] shadow-sm flex flex-col">
              <Icon className="w-10 h-10 mb-4 text-[#594fb6]" aria-hidden="true" />
              <h3 className="text-xl font-bold text-[#202033] mb-3">{title}</h3>
              <p className="text-[#626477] leading-relaxed mb-6 flex-1">{text}</p>
              <Link href={href} className="font-semibold text-[#594fb6] hover:underline self-start">
                {cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Study and test modes */}
      <section className="max-w-5xl mx-auto px-4 mb-20" aria-labelledby="modes-heading">
        <div className="bg-[#594fb6] rounded-3xl p-8 sm:p-12 text-white">
          <h2 id="modes-heading" className="text-3xl font-bold mb-4">Two ways to practise</h2>
          <p className="text-white/80 leading-relaxed mb-8">
            Ofijan provides study and timed-test experiences where supported by the selected exam. Check each exam page
            for its available modes, question coverage and explanation detail.
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            {modes.map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-white/10 rounded-2xl p-6">
                <Icon className="w-8 h-8 mb-3 opacity-90" aria-hidden="true" />
                <h3 className="text-xl font-bold mb-2">{title}</h3>
                <p className="text-white/85 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section id="team" className="max-w-7xl mx-auto px-4 mb-20 scroll-mt-24">
        <h2 className="text-3xl font-bold text-[#202033] mb-12 text-center">Meet the team behind Ofijan</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {teamMembers.map((member) => (
            <div key={member.name} className="bg-white rounded-3xl p-8 border border-[#E7E5F0] shadow-sm hover:shadow-md transition-all">
              <div className="w-24 h-24 rounded-full overflow-hidden mb-6 mx-auto bg-[#F2F0FF] flex items-center justify-center">
                {member.photo ? (
                  <Image src={member.photo} alt={member.name} width={96} height={96} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[#594fb6] font-bold text-2xl" aria-hidden="true">{member.initials}</span>
                )}
              </div>
              <h3 className="text-xl font-bold text-[#202033] text-center mb-1">{member.name}</h3>
              <p className="text-[#594fb6] font-semibold text-center mb-2">{member.role}</p>
              <p className="text-sm text-[#626477] text-center mb-6 font-medium">{member.designation}</p>
              <p className="text-[#626477] text-sm text-center mb-6 leading-relaxed">{member.bio}</p>
              <div className="flex justify-center">
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${member.name} on LinkedIn`}
                  className="p-2 bg-[#F2F0FF] text-[#594fb6] rounded-full hover:bg-[#594fb6] hover:text-white transition-all"
                >
                  <Linkedin className="w-5 h-5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Contact */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#E7E5F0] shadow-sm text-center">
          <Mail className="w-10 h-10 mb-4 text-[#594fb6] mx-auto" aria-hidden="true" />
          <h2 className="text-2xl font-bold text-[#202033] mb-3">Get in touch</h2>
          <p className="text-[#626477] leading-relaxed mb-6">
            Questions about Ofijan? Email{' '}
            <a href="mailto:support@ofijan.com" className="text-[#594fb6] font-semibold hover:underline">
              support@ofijan.com
            </a>{' '}
            or use the contact page.
          </p>
          <Link href="/contact" className="inline-block px-6 py-3 bg-[#594fb6] text-white rounded-xl font-semibold hover:bg-[#483d99] transition-all">
            Contact us
          </Link>
        </div>
      </section>
    </div>
  );
}
