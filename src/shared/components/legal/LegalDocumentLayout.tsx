import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, FileText, Home } from "lucide-react";

export type LegalSection = {
  id: string;
  title: string;
  content: ReactNode;
};

type LegalDocumentLayoutProps = {
  title: string;
  description: string;
  lastUpdated: string;
  icon: ReactNode;
  sections: LegalSection[];
  relatedHref: string;
  relatedLabel: string;
  closingNote?: ReactNode;
};

export default function LegalDocumentLayout({
  title,
  description,
  lastUpdated,
  icon,
  sections,
  relatedHref,
  relatedLabel,
  closingNote,
}: LegalDocumentLayoutProps) {
  return (
    <main
      className="min-h-screen bg-[#f5f6fa] text-[#273043]"
      style={{ fontFamily: "Verdana, Geneva, sans-serif" }}
    >
      <div className="h-1.5 w-full bg-[#594fb6]" />
      <div className="border-b border-[#e7e8ef] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg text-[#24233a] transition hover:text-[#594fb6]">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#594fb6] text-white shadow-sm">
              {icon}
            </span>
            <span className="text-xl font-bold tracking-tight" style={{ fontFamily: "Segoe UI, Arial, sans-serif" }}>Ofijan</span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#594fb6] transition hover:bg-[#f3f1ff]">
            <Home className="h-4 w-4" />
            <span>Back to home</span>
          </Link>
        </div>
      </div>

      <section className="border-b border-[#e7e8ef] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#77758b]">
            <Link href="/" className="transition hover:text-[#594fb6]">Home</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#594fb6]">Legal information</span>
          </div>
          <div className="max-w-3xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#594fb6]">Ofijan · Legal</p>
            <h1
              className="text-3xl font-bold leading-tight tracking-tight text-[#202033] sm:text-4xl lg:text-[2.65rem]"
              style={{ fontFamily: "Segoe UI, Arial, sans-serif" }}
            >
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#62677a] sm:text-[15px]">
              {description}
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-md border border-[#e8e5fb] bg-[#f7f6ff] px-3 py-2 text-xs font-semibold text-[#594fb6]">
              <FileText className="h-4 w-4" />
              Last updated: {lastUpdated}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:py-10">
        <aside className="h-fit lg:sticky lg:top-24">
          <nav aria-label="On this page" className="rounded-xl border border-[#e5e7ef] bg-white p-4 shadow-[0_2px_10px_rgba(26,30,60,0.03)]">
            <p className="mb-3 px-2 text-xs font-bold uppercase tracking-[0.12em] text-[#77758b]">On this page</p>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {sections.map((section, index) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="group flex items-start gap-2 rounded-md px-2 py-2 text-[12px] leading-5 text-[#555b6e] transition hover:bg-[#f4f2ff] hover:text-[#594fb6]"
                >
                  <span className="mt-0.5 min-w-5 text-[11px] font-bold text-[#9a97ad] group-hover:text-[#594fb6]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{section.title}</span>
                </a>
              ))}
            </div>
          </nav>
          <div className="mt-4 rounded-xl border border-[#e5e1fb] bg-[#f0eeff] p-4">
            <p className="text-sm font-bold text-[#37315f]" style={{ fontFamily: "Segoe UI, Arial, sans-serif" }}>Need another document?</p>
            <p className="mt-1 text-xs leading-5 text-[#625d83]">You can also read our {relatedLabel.toLowerCase()}.</p>
            <Link href={relatedHref} className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#594fb6] hover:underline">
              {relatedLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>

        <article className="min-w-0 rounded-xl border border-[#e5e7ef] bg-white px-5 py-7 shadow-[0_2px_12px_rgba(26,30,60,0.035)] sm:px-8 sm:py-9 lg:px-10">
          <div className="mb-8 border-b border-[#ececf2] pb-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-[#594fb6]">Please read carefully</p>
            <p className="mt-3 text-[13px] leading-[1.9] text-[#53596b] sm:text-sm">
              {description}
            </p>
          </div>

          <div className="space-y-9">
            {sections.map((section, index) => (
              <section key={section.id} id={section.id} className="scroll-mt-28">
                <div className="mb-3 flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#f0eeff] text-[11px] font-bold text-[#594fb6]">
                    {index + 1}
                  </span>
                  <h2
                    className="text-lg font-bold leading-7 text-[#24243a] sm:text-xl"
                    style={{ fontFamily: "Segoe UI, Arial, sans-serif" }}
                  >
                    {section.title}
                  </h2>
                </div>
                <div className="legal-document-copy pl-10 text-[13px] leading-[1.9] text-[#53596b] sm:text-sm">
                  {section.content}
                </div>
              </section>
            ))}
          </div>

          {closingNote ? (
            <div className="mt-10 rounded-lg border-l-4 border-[#594fb6] bg-[#f6f5ff] px-5 py-4 text-[13px] leading-7 text-[#53516e]">
              {closingNote}
            </div>
          ) : null}

          <div className="mt-10 flex flex-col gap-3 border-t border-[#ececf2] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#777d8d]">Ofijan Exams · Your Exam Companion</p>
            <Link href={relatedHref} className="inline-flex items-center gap-2 text-xs font-bold text-[#594fb6] hover:underline">
              Read {relatedLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </article>
      </div>

      <style jsx global>{`
        .legal-document-copy p { margin: 0 0 0.85rem; }
        .legal-document-copy ul { list-style: disc; margin: 0.35rem 0 0.9rem 1.2rem; padding: 0; }
        .legal-document-copy ol { list-style: decimal; margin: 0.35rem 0 0.9rem 1.2rem; padding: 0; }
        .legal-document-copy li { padding-left: 0.2rem; margin: 0.35rem 0; }
        .legal-document-copy li::marker { color: #8b83d0; }
        .legal-document-copy strong { color: #34364a; font-weight: 700; }
        .legal-document-copy a { color: #594fb6; font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
        .legal-document-copy a:hover { color: #40368f; }
        html { scroll-behavior: smooth; }
      `}</style>
    </main>
  );
}
