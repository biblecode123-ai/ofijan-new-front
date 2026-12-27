import Link from "next/link";
import { Facebook, Linkedin, Music, Send, Youtube, type LucideIcon } from "lucide-react";

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.eluzay.ofijanexams";

const LINKS: { label: string; href: string }[] = [
  { label: "Exit Exam", href: "/exams/exit-exam" },
  { label: "NGAT (GAT)", href: "/exams/gat" },
  { label: "Exam blueprints", href: "/blueprint" },
  { label: "Study guides", href: "/guides" },
  { label: "Universities", href: "/student/universities" },
  { label: "Quizzes", href: "/quiz-hub" },
  { label: "About Ofijan", href: "/about" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

const SOCIAL: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Ofijan on Telegram", href: "https://t.me/ofijanexams", icon: Send },
  { label: "Ofijan on YouTube", href: "https://youtube.com/@OfijanExams", icon: Youtube },
  { label: "Find Ofijan on LinkedIn", href: "https://www.linkedin.com/search/results/companies/?keywords=Ofijan", icon: Linkedin },
  { label: "Ofijan on TikTok", href: "https://www.tiktok.com/@ofijan_exams", icon: Music },
  { label: "Ofijan on Facebook", href: "https://web.facebook.com/ofijanexitexams", icon: Facebook },
];

const LINK_CLASS =
  "inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-gold";

/** Shared site footer, with links to the main exam pages on every route. */
export default function Footer() {
  return (
    <footer data-site-footer className="bg-ink text-white print:hidden">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <nav aria-label="Footer navigation">
          <ul className="grid grid-cols-2 gap-x-6 sm:flex sm:flex-wrap sm:gap-x-8">
            {LINKS.map(({ label, href }) => (
              <li key={href}>
                <Link href={href} className={LINK_CLASS}>
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                Android app
              </a>
            </li>
          </ul>
        </nav>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-[#dcd8f7]">© Ofin Technologies 2026</p>
          <ul aria-label="Ofijan social media" className="flex gap-2">
            {SOCIAL.map(({ label, href, icon: Icon }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 hover:border-gold hover:text-gold focus-visible:outline-3 focus-visible:outline-gold"
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
