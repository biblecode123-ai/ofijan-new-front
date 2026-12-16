import Link from 'next/link';
import Image from 'next/image';
import { teamMembers } from '../lib/teamData';
import {
  ABOUT_FACTS,
  ABOUT_INTRO,
  ABOUT_SECTIONS,
  BRAND_LINE,
  COLLABORATION_AREAS,
  CORE_BELIEF,
  DIRECTION,
  IMPACT_GOALS,
  MISSION,
  OFFICIAL_CHANNELS,
  PARTNERSHIP_MAILTO,
  PARTNER_TYPES,
  PRODUCT_FEATURES,
  SUPPORT_EMAIL,
  VALUES,
  VISION,
  WHY_WE_EXIST,
} from '../lib/aboutContent';

/*
 * About Ofijan, laid out as a company profile: a split hero with the product
 * on screen, a facts row, section links, then report-style sections with the
 * title on the left. Server component; no client JS.
 */

const sectionTitle = 'font-display text-[1.75rem] sm:text-4xl font-bold tracking-tight text-ink leading-[1.1]';

function Section({
  id,
  title,
  children,
  last = false,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16 py-14 sm:py-20 scroll-mt-20 ${last ? '' : 'border-b border-line'}`}
    >
      <h2 id={`${id}-title`} className={sectionTitle}>
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** A drawing of the Ofijan Exams practice screen; grey bars stand in for question text. */
function ProductScreen() {
  const menu = ['Exit Exam', 'GAT', 'Blueprints', 'Short notes', 'Study plan', 'Progress'];
  return (
    <div
      role="img"
      aria-label="Drawing of the Ofijan Exams practice screen during a timed model exam"
      className="relative w-full max-w-[520px] rounded-2xl bg-white overflow-hidden shadow-[0_40px_70px_-30px_rgba(0,0,0,0.6)]"
    >
      <div className="flex gap-1.5 px-3 py-2.5 bg-[#eceaf5]" aria-hidden="true">
        <span className="w-2.5 h-2.5 rounded-full bg-[#cfcbe3]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#cfcbe3]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#cfcbe3]" />
      </div>
      <div className="grid sm:grid-cols-[128px_minmax(0,1fr)] min-h-[270px]" aria-hidden="true">
        <div className="hidden sm:grid content-start gap-1.5 bg-mist p-3.5 text-xs text-ink-soft">
          <span className="font-display font-extrabold text-sm text-primary mb-1.5">Ofijan Exams</span>
          {menu.map((item, i) => (
            <span key={item} className={`rounded-lg px-2 py-1.5 ${i === 0 ? 'bg-accent text-primary font-bold' : ''}`}>
              {item}
            </span>
          ))}
        </div>
        <div className="p-4 grid content-start gap-2.5">
          <div className="flex justify-between gap-3 text-xs text-ink-soft">
            <span className="font-semibold text-ink">Model exam, question 12 of 50</span>
            <span className="rounded-full bg-gold px-2 font-bold text-ink">38:24</span>
          </div>
          <div className="h-1.5 rounded-full bg-[#ecebf4]">
            <div className="h-full w-[24%] rounded-full bg-primary" />
          </div>
          <div className="h-2.5 rounded bg-[#e8e6f3] mt-2" />
          <div className="h-2.5 w-4/5 rounded bg-[#e8e6f3]" />
          <div className="h-2.5 w-3/5 rounded bg-[#e8e6f3] mb-1" />
          {[false, true, false, false].map((selected, i) => (
            <div
              key={i}
              className={`flex items-center gap-2.5 rounded-xl border-[1.5px] p-2.5 ${selected ? 'border-primary bg-accent' : 'border-line'}`}
            >
              <span
                className={`w-4 h-4 flex-none rounded-full border-2 ${selected ? 'border-primary bg-primary shadow-[inset_0_0_0_3px_#fff]' : 'border-[#c9c5e2]'}`}
              />
              <span className="h-2.5 flex-1 rounded bg-[#e8e6f3]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const ruledItem = 'border-t border-line py-3.5 last:border-b';

export default function AboutPage() {
  return (
    <div className="bg-white text-ink">
      {/* Hero: who Ofijan is, beside the product it builds */}
      <section className="grid lg:grid-cols-2 lg:min-h-[600px]">
        <div className="flex flex-col justify-center px-4 sm:px-8 lg:px-14 xl:pl-[max(3.5rem,calc((100vw-1240px)/2+2rem))] py-12 sm:py-16 lg:py-20">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-ink-soft">
            <ol className="flex gap-2">
              <li>
                <Link href="/" className="hover:text-primary hover:underline">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-semibold text-primary">
                About Ofijan
              </li>
            </ol>
          </nav>
          <h1 className="font-display text-[2.4rem] sm:text-5xl xl:text-[3.6rem] font-extrabold tracking-tight leading-[1.04] mb-5 max-w-[16ch]">
            An Ethiopian educational technology company
          </h1>
          <p className="font-display text-xl sm:text-2xl font-semibold text-primary leading-snug mb-5 max-w-[30ch]">
            {BRAND_LINE}
          </p>
          <p className="text-lg leading-relaxed text-ink-soft max-w-[60ch]">{ABOUT_INTRO}</p>
          <div className="flex flex-wrap gap-3 mt-8">
            <a
              href="#partnerships"
              className="inline-flex items-center min-h-12 px-6 rounded-xl bg-primary text-white font-bold hover:bg-primary-dark transition-colors"
            >
              Partner with us
            </a>
            <Link
              href="/exams"
              className="inline-flex items-center min-h-12 px-6 rounded-xl border-[1.5px] border-primary text-primary font-bold hover:bg-accent transition-colors"
            >
              Explore Ofijan Exams
            </Link>
          </div>
        </div>
        <div className="relative overflow-hidden bg-[#2c2670] grid place-items-center px-4 sm:px-8 py-12 lg:py-16">
          <div
            aria-hidden="true"
            className="absolute -bottom-1/3 -inset-x-1/4 h-3/4 bg-[radial-gradient(ellipse_at_center,#594fb6,transparent_70%)]"
          />
          <ProductScreen />
        </div>
      </section>

      {/* Facts row */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 border-y border-line">
        {ABOUT_FACTS.map((fact, i) => (
          <div
            key={fact.label}
            className={`px-4 sm:px-8 py-5 border-line ${i % 2 === 1 ? 'border-l' : ''} ${i >= 2 ? 'border-t lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
          >
            <dt className="text-sm font-semibold text-ink-soft">{fact.label}</dt>
            <dd className="m-0 font-display text-base sm:text-lg font-bold break-words">{fact.value}</dd>
          </div>
        ))}
      </dl>

      {/* Section links */}
      <nav aria-label="On this page" className="border-b border-line">
        <ul className="max-w-[1240px] mx-auto flex gap-6 overflow-x-auto px-4 sm:px-8 py-3.5 text-[15px] text-ink-soft whitespace-nowrap">
          {ABOUT_SECTIONS.map((s) => (
            <li key={s.id} className="flex-none">
              <a href={`#${s.id}`} className="inline-block py-1 hover:text-primary hover:underline">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <Section id="why-we-exist" title="Why we exist">
          <p className="font-display text-xl sm:text-[1.6rem] font-semibold leading-snug text-[#2c2670] mb-8 max-w-[40ch]">
            {CORE_BELIEF}
          </p>
          <ul className="grid sm:grid-cols-2 gap-x-10 gap-y-4 text-ink-soft">
            {WHY_WE_EXIST.map((reason) => (
              <li key={reason} className="border-t border-line pt-3 leading-relaxed">
                {reason}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="mission" title="Mission, vision and values">
          <div className="grid sm:grid-cols-2 gap-8 sm:gap-10">
            <div>
              <h3 className="font-display text-xl font-bold text-primary mb-2">Our mission</h3>
              <p className="text-lg leading-relaxed">{MISSION}</p>
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-primary mb-2">Our vision</h3>
              <p className="text-lg leading-relaxed">{VISION}</p>
            </div>
          </div>
          <h3 className="font-display text-xl font-bold mt-12 mb-5">What we value</h3>
          <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-6">
            {VALUES.map((v) => (
              <li key={v.title} className="border-t-2 border-ink pt-3">
                <span className="block font-display font-bold text-lg">{v.title}</span>
                <span className="text-[15px] text-ink-soft leading-relaxed">{v.text}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="what-we-build" title="What we build">
          <p className="font-display text-xl sm:text-[1.6rem] font-semibold leading-snug mb-3 max-w-[40ch]">
            Ofijan Exams, your exam companion, is our flagship product.
          </p>
          <p className="text-lg text-ink-soft leading-relaxed mb-8 max-w-[62ch]">
            It focuses on the two national exams that decide a graduate&apos;s next step: the university Exit Exam,
            practised by department, and the Graduate Admission Test (GAT, also called NGAT).
          </p>
          <ul className="grid sm:grid-cols-2 gap-4">
            {PRODUCT_FEATURES.map((f, i) => (
              <li key={f.title} className={`rounded-2xl p-5 sm:p-6 ${i < 2 ? 'bg-primary text-white' : 'bg-mist'}`}>
                <h3 className="font-display text-lg font-bold mb-1.5">
                  <Link href={f.href} className="hover:underline underline-offset-4">
                    {f.title}
                  </Link>
                </h3>
                <p className={`text-[15px] leading-relaxed m-0 ${i < 2 ? 'text-white/85' : 'text-ink-soft'}`}>{f.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-ink-soft">
            Start on the{' '}
            <Link href="/exams/exit-exam" className="font-semibold text-primary hover:underline">
              Exit Exam page
            </Link>{' '}
            or the{' '}
            <Link href="/exams/gat" className="font-semibold text-primary hover:underline">
              GAT page
            </Link>
            , or see{' '}
            <Link href="/pricing" className="font-semibold text-primary hover:underline">
              plans and pricing
            </Link>
            .
          </p>
        </Section>

        <Section id="leadership" title="Leadership">
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-6">
            {teamMembers.map((m) => (
              <li key={m.name}>
                <Image
                  src={m.photo}
                  alt={`Portrait of ${m.name}, ${m.role} of Ofijan`}
                  width={480}
                  height={480}
                  sizes="(min-width: 1024px) 260px, (min-width: 640px) 45vw, 92vw"
                  className="aspect-square w-full rounded-2xl object-cover bg-mist"
                />
                <h3 className="font-display text-xl font-bold mt-4">{m.name}</h3>
                <p className="text-primary font-bold text-[15px] mb-2">{m.role}</p>
                <p className="text-[15px] text-ink-soft leading-relaxed mb-3">{m.bio}</p>
                <a href={m.linkedin} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
                  {m.name} on LinkedIn<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="impact" title="Our educational impact" last>
          <ul className="text-lg">
            {IMPACT_GOALS.map((goal) => (
              <li key={goal} className={ruledItem}>
                {goal}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[15px] text-ink-soft">
            We will publish figures on students and results here once they can be verified.
          </p>
        </Section>
      </div>

      {/* Partnerships: full-width band */}
      <section id="partnerships" aria-labelledby="partnerships-title" className="bg-primary text-white scroll-mt-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-16 sm:py-24">
          <h2
            id="partnerships-title"
            className="font-display text-[2rem] sm:text-5xl font-extrabold tracking-tight leading-[1.05] max-w-[18ch] mb-5"
          >
            Let&apos;s build better learning opportunities together.
          </h2>
          <p className="text-lg text-white/85 leading-relaxed max-w-[60ch]">
            We work with institutions and organisations that want to give students better exam preparation and
            learning tools.
          </p>
          <div className="grid md:grid-cols-2 gap-10 md:gap-14 my-10">
            <div>
              <h3 className="font-display text-lg font-bold text-white mb-3">Who we work with</h3>
              <ul className="list-disc pl-5 sm:columns-2 gap-6 marker:text-white/50">
                {PARTNER_TYPES.map((p) => (
                  <li key={p} className="mb-1.5 break-inside-avoid">
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white mb-3">Where we can collaborate</h3>
              <ul className="list-disc pl-5 sm:columns-2 gap-6 marker:text-white/50">
                {COLLABORATION_AREAS.map((a) => (
                  <li key={a} className="mb-1.5 break-inside-avoid">
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <a
              href={PARTNERSHIP_MAILTO}
              className="inline-flex items-center min-h-12 px-6 rounded-xl bg-white text-primary font-bold hover:bg-accent transition-colors"
            >
              Email us about a partnership
            </a>
            <span className="text-white/85">
              {SUPPORT_EMAIL} or the{' '}
              <Link href="/contact" className="font-semibold text-white underline underline-offset-4">
                contact page
              </Link>
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <Section id="direction" title="Where we are going">
          <ul className="text-lg">
            {DIRECTION.map((d) => (
              <li key={d} className={ruledItem}>
                {d}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="contact" title="Contact and official channels" last>
          <dl className="grid sm:grid-cols-2 gap-x-10">
            {OFFICIAL_CHANNELS.map((c) => (
              <div key={c.label} className="flex flex-wrap justify-between gap-3 border-t border-line py-3.5">
                <dt className="font-semibold text-ink-soft">{c.label}</dt>
                <dd className="m-0 font-semibold">
                  {c.href ? (
                    <a
                      href={c.href}
                      {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className="text-primary hover:underline break-all"
                    >
                      {c.value}
                    </a>
                  ) : (
                    c.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </div>
  );
}
