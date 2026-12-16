/**
 * Search-facing copy for the exam category landing pages (/exams/{slug}).
 *
 * The exam lists on these pages load in the browser, so crawlers that do not
 * run JavaScript (most AI assistants, link previews) used to see an empty page.
 * This copy is rendered on the server under each list, so every crawler gets a
 * real description of the category, its FAQs and links to its exams.
 *
 * Keep claims general and true: no invented numbers, pass rates or dates.
 */

export interface CategorySeoFaq {
  question: string;
  answer: string;
}

export interface CategorySeo {
  slug: string;
  /** Page path (defaults to /exams/{slug}). */
  path?: string;
  /** Short name used in breadcrumbs and headings. */
  name: string;
  /** <title> (the root template adds "| Ofijan"). */
  title: string;
  description: string;
  /** Backend exam_categories ids that belong to this page. */
  categoryIds: number[];
  /** Lead paragraph(s) shown in the "About" block. */
  intro: string[];
  faqs: CategorySeoFaq[];
}

const HOW_OFIJAN_WORKS =
  "Every exam on Ofijan can be taken in study mode, where you see the answer and explanation after each question, or in timed test mode, which works like the real exam and gives you a score at the end.";

const FREE_ANSWER =
  "Yes. You can start practising for free. A free account gives you a limited number of exams each day, and Premium unlocks unlimited exams, every study mode and detailed explanations.";

export const CATEGORY_SEO: Record<string, CategorySeo> = {
  "exit-exam": {
    slug: "exit-exam",
    name: "Exit Exam",
    title: "Ethiopian Exit Exam Questions and Answers by Department",
    description:
      "Ethiopian university exit exam preparation for every department: past papers and model exit exams with answers and explanations, timed mock tests and each department's blueprint.",
    categoryIds: [5],
    intro: [
      "The national exit exam is taken by undergraduate students in Ethiopia before they graduate, and you need 50% or more to pass. Ofijan collects past and model exit exam questions for each department, so you can practise the exact courses your exam covers.",
      "Pick your department below to see its exams grouped by year, the courses the exam covers and the official blueprint with question weights. የዩኒቨርሲቲ መውጫ ፈተና ጥያቄዎችና መልሶች በትምህርት ክፍል።",
      HOW_OFIJAN_WORKS,
    ],
    faqs: [
      {
        question: "How do I find exit exam questions for my department?",
        answer:
          "Choose your department from the list on this page. Each department page lists its past and model exit exams, grouped by year, and you can open any exam in study mode or timed test mode.",
      },
      {
        question: "What is the pass mark for the exit exam?",
        answer:
          "The Ministry of Education pass mark is 50%. Aim well above it in your practice tests so you have room to spare on exam day.",
      },
      {
        question: "Are the exit exam questions on Ofijan answered and explained?",
        answer:
          "Yes. Every question has its correct answer, and many include a written explanation so you can understand why the answer is right.",
      },
      {
        question: "What does the exit exam cover?",
        answer:
          "It covers the core courses of your degree programme. The department blueprint pages on Ofijan show which courses and topics are included and how many questions each one carries.",
      },
      {
        question: "Where can I see my exit exam result?",
        answer:
          "Results are published by the Ministry of Education on its official result portal. Only enter your details on the official Ministry site, and be careful with look-alike sites and Telegram channels that ask for payment.",
      },
      { question: "Can I practise the exit exam for free?", answer: FREE_ANSWER },
    ],
  },
  gat: {
    slug: "gat",
    name: "NGAT",
    title: "NGAT Ethiopia: National Graduate Admission Test Practice Questions",
    description:
      "Prepare for Ethiopia's National Graduate Admission Test (NGAT, also called GAT) with verbal, quantitative and analytical reasoning practice questions, answers and timed mock tests on Ofijan.",
    categoryIds: [7],
    intro: [
      "The National Graduate Admission Test (NGAT, also called GAT) is the Ministry of Education's entrance test for master's and PhD programmes at Ethiopian public universities. It tests general reasoning rather than one subject, so practising its question types and timing makes a real difference.",
      "Ofijan's NGAT practice covers verbal reasoning, quantitative reasoning and analytical thinking, with the correct answer for every question. Registration and results are handled on the Ministry's official NGAT portal.",
      HOW_OFIJAN_WORKS,
    ],
    faqs: [
      {
        question: "What kind of questions are on the NGAT?",
        answer:
          "The NGAT tests general reasoning rather than one subject, with sections on verbal reasoning (reading, vocabulary and grammar), quantitative reasoning (arithmetic, algebra and data) and analytical or critical thinking.",
      },
      {
        question: "Is NGAT the same as GAT?",
        answer:
          "Yes. In Ethiopia the Graduate Admission Test (GAT) is now run nationally by the Ministry of Education as the NGAT, so GAT and NGAT practice questions cover the same test.",
      },
      {
        question: "How should I practise for the NGAT?",
        answer:
          "Start in study mode to learn the question types, then take full practice tests in timed test mode to build speed. Review your results to see which section needs more work.",
      },
      {
        question: "Where do I register for the NGAT and see my result?",
        answer:
          "Registration, exam dates and results are published by the Ministry of Education on its official NGAT portal. Check dates there, since they change each round.",
      },
      { question: "Is NGAT practice on Ofijan free?", answer: FREE_ANSWER },
    ],
  },
  "grade-12": {
    slug: "grade-12",
    name: "Grade 12",
    title: "Grade 12 National Exam (EUEE) Practice Questions",
    description:
      "Practise Ethiopian Grade 12 national exam (university entrance exam) questions for natural and social science students, with answers and explanations on Ofijan.",
    categoryIds: [3, 10],
    intro: [
      "The Grade 12 national exam decides university entrance in Ethiopia. Ofijan has past and model questions for both the natural science and social science streams, organised by subject.",
      HOW_OFIJAN_WORKS,
    ],
    faqs: [
      {
        question: "Does Ofijan cover both natural and social science?",
        answer:
          "Yes. Natural science and social science each have their own page with the subjects and past exams for that stream.",
      },
      {
        question: "How should I use past Grade 12 exams?",
        answer:
          "Work through one subject at a time in study mode, then take full exams in timed test mode closer to the exam date to practise your pace.",
      },
      { question: "Is Grade 12 practice on Ofijan free?", answer: FREE_ANSWER },
    ],
  },
  "grade-12-natural": {
    slug: "grade-12-natural",
    name: "Grade 12 Natural Science",
    title: "Grade 12 Natural Science Past Exams and Practice",
    description:
      "Practise Ethiopian Grade 12 natural science exam questions in maths, physics, chemistry, biology and more, with answers and timed mock tests on Ofijan.",
    categoryIds: [3],
    intro: [
      "Practise the Grade 12 national exam for the natural science stream. Past and model exams are organised by subject, so you can focus on the areas that need the most work.",
      HOW_OFIJAN_WORKS,
    ],
    faqs: [
      {
        question: "Which subjects are included for natural science?",
        answer:
          "The subjects of the natural science stream, such as mathematics, physics, chemistry and biology, along with the common subjects every Grade 12 student takes.",
      },
      { question: "Is Grade 12 natural science practice free?", answer: FREE_ANSWER },
    ],
  },
  "grade-12-social": {
    slug: "grade-12-social",
    name: "Grade 12 Social Science",
    title: "Grade 12 Social Science Past Exams and Practice",
    description:
      "Practise Ethiopian Grade 12 social science exam questions in geography, history, economics and more, with answers and timed mock tests on Ofijan.",
    categoryIds: [10],
    intro: [
      "Practise the Grade 12 national exam for the social science stream. Past and model exams are organised by subject, so you can revise one area at a time.",
      HOW_OFIJAN_WORKS,
    ],
    faqs: [
      {
        question: "Which subjects are included for social science?",
        answer:
          "The subjects of the social science stream, such as geography, history and economics, along with the common subjects every Grade 12 student takes.",
      },
      { question: "Is Grade 12 social science practice free?", answer: FREE_ANSWER },
    ],
  },
  "job-exam": {
    slug: "job-exam",
    name: "Job Exam",
    title: "Job Exam Practice Questions for Ethiopia",
    description:
      "Prepare for recruitment and job exams in Ethiopia with practice questions and timed tests on Ofijan.",
    categoryIds: [6],
    intro: [
      "Many employers in Ethiopia use a written exam as part of hiring. Ofijan's job exam section has practice questions that help you prepare for these recruitment tests.",
      HOW_OFIJAN_WORKS,
    ],
    faqs: [
      {
        question: "What do job exams usually test?",
        answer:
          "Most combine general aptitude, such as reasoning and English, with questions on the field of the job you applied for.",
      },
      { question: "Is job exam practice free?", answer: FREE_ANSWER },
    ],
  },
  "freshman-exam": {
    slug: "freshman-exam",
    name: "Freshman",
    title: "Freshman Course Exams and Practice Questions",
    description:
      "Practise first-year (freshman) university course exams for Ethiopian universities, with answers and explanations on Ofijan.",
    categoryIds: [11],
    intro: [
      "First-year students at Ethiopian universities take a set of common freshman courses. Ofijan has practice exams for these courses to help you prepare for mid-terms and finals.",
      HOW_OFIJAN_WORKS,
    ],
    faqs: [{ question: "Is freshman exam practice free?", answer: FREE_ANSWER }],
  },
  "real-exam": {
    slug: "real-exam",
    path: "/real-exam",
    name: "Real Exam",
    title: "Real Exam Mode: Full Timed Mock Exams",
    description:
      "Take full timed mock exams on Ofijan in real exam mode, with the same pressure and timing as the national exams, and see your result at the end.",
    categoryIds: [8],
    intro: [
      "Real exam mode gives you a full mock exam under exam conditions: a fixed time limit, no answers until you finish, and a full result at the end.",
    ],
    faqs: [
      {
        question: "How is real exam mode different from practice?",
        answer:
          "In practice you can see answers as you go. In real exam mode the timer runs for the whole exam and answers are only shown after you submit.",
      },
    ],
  },
};

export function getCategorySeo(slug: string): CategorySeo {
  const seo = CATEGORY_SEO[slug];
  if (!seo) throw new Error(`No category SEO copy for "${slug}"`);
  return seo;
}

export function categoryPath(seo: CategorySeo): string {
  return seo.path ?? `/exams/${seo.slug}`;
}
