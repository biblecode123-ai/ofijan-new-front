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

/** One block of a rich FAQ answer: a paragraph, a list, or a link line. */
export type FaqBlock =
  | { type: "p"; text: string }
  | { type: "ul" | "ol"; items: { label?: string; text: string }[] }
  | { type: "link"; label: string; href: string; text: string };

export interface CategorySeoFaq {
  question: string;
  /** Plain-text answer. Used as is, or built from `blocks` when they exist. */
  answer: string;
  /** Optional rich answer (paragraphs, lists, links) shown on the page. */
  blocks?: FaqBlock[];
}

/** Plain text of a rich answer, so FAQ structured data matches what is shown. */
export function faqBlocksText(blocks: FaqBlock[]): string {
  return blocks
    .map((b) => {
      if (b.type === "p") return b.text;
      if (b.type === "link") return `${b.label}: ${b.text}`;
      return b.items
        .map((item, i) => {
          const prefix = b.type === "ol" ? `${i + 1}. ` : "";
          return `${prefix}${item.label ? `${item.label}: ` : ""}${item.text}`;
        })
        .join(" ");
    })
    .join(" ");
}

function richFaq(question: string, blocks: FaqBlock[]): CategorySeoFaq {
  return { question, answer: faqBlocksText(blocks), blocks };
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

/** NGAT FAQs, as written by the Ofijan team for /exams/gat. */
const NGAT_FAQS: CategorySeoFaq[] = [
  richFaq("What is the National Graduate Admission Test (NGAT), and what does it assess?", [
    {
      type: "p",
      text: "The National Graduate Admission Test (NGAT) is an examination used in Ethiopia as part of the admission process for postgraduate studies, including Master's and PhD programmes. It is designed to assess candidates' general academic aptitude, reasoning abilities, and capacity to analyse and solve problems.",
    },
    { type: "p", text: "Preparation commonly focuses on verbal, quantitative and analytical reasoning. A Ministry-hosted thematic-area document for the 2017 NGAT also identifies a fourth area: general field-related knowledge. That document is historical; candidates should confirm the subjects and structure for their own examination session using current official instructions." },
    {
      type: "ul",
      items: [
        {
          label: "Verbal Reasoning",
          text: "Evaluates reading comprehension, vocabulary, sentence completion, interpretation of written information, and the ability to understand and analyse arguments.",
        },
        {
          label: "Quantitative Reasoning",
          text: "Assesses numerical skills, mathematical reasoning, interpretation of numerical data, and the application of mathematical concepts to solve problems.",
        },
        {
          label: "Analytical Reasoning",
          text: "Measures logical thinking, critical analysis, identification of patterns, evaluation of relationships, and the ability to draw conclusions from given information.",
        },
        {
          label: "General field-related knowledge",
          text: "Listed as an additional thematic area in the Ministry-hosted 2017 NGAT thematic-area document. The applicable subjects may depend on the official guidance for the candidate's examination session.",
        },
      ],
    },
    {
      type: "p",
      text: "Candidates should consult the latest official examination guidelines for the precise structure and requirements of their examination session.",
    },
  ]),
  richFaq("What is the difference between GAT and NGAT?", [
    {
      type: "p",
      text: "GAT stands for Graduate Admission Test, while NGAT stands for National Graduate Admission Test. Both terms relate to graduate admission aptitude testing in Ethiopia, but the examination's administration, scope, and requirements may depend on the applicable admission framework and examination session.",
    },
    {
      type: "p",
      text: "NGAT is the national examination administered under the Ministry of Education's graduate admission arrangements. Candidates should therefore follow the official NGAT announcements and registration instructions rather than relying exclusively on older GAT information.",
    },
  ]),
  richFaq("Does the NGAT include general field-related questions?", [
    {
      type: "p",
      text: "A Ministry-hosted document titled NGAT 2017 Thematic Areas lists verbal reasoning, quantitative reasoning, analytical reasoning and general field-related content. It also groups programmes under subject areas. Because this is a 2017 document, it should be treated as historical reference material rather than a guarantee of the current examination format.",
    },
    {
      type: "link",
      label: "Ministry-hosted NGAT 2017 thematic areas (PDF)",
      href: "https://ngat.ethernet.edu.et/file/NGAT_2017_thematic_areas.pdf",
      text: "Open the official thematic-area document",
    },
    {
      type: "p",
      text: "Check the official NGAT portal for the instructions and requirements that apply to your examination session.",
    },
  ]),
  richFaq("How can I prepare effectively for the NGAT?", [
    {
      type: "p",
      text: "Effective NGAT preparation requires consistent practice, a clear understanding of the examination topics, and the development of time-management skills.",
    },
    { type: "p", text: "Candidates are encouraged to follow a structured preparation approach:" },
    {
      type: "ol",
      items: [
        {
          label: "Understand the examination areas",
          text: "Become familiar with verbal, quantitative, and analytical reasoning and the question formats commonly associated with each area.",
        },
        {
          label: "Strengthen fundamental concepts",
          text: "Review relevant mathematical principles, vocabulary, reading comprehension, logical relationships, and problem-solving techniques.",
        },
        {
          label: "Practise regularly",
          text: "Solve practice questions from different topics to improve accuracy and familiarity with the examination format.",
        },
        {
          label: "Use timed practice examinations",
          text: "Complete simulated examinations under time constraints to develop speed, concentration, and effective time management.",
        },
        {
          label: "Review performance",
          text: "Examine incorrect answers, understand the reasoning behind correct solutions, and identify areas requiring additional study.",
        },
        {
          label: "Maintain a consistent study schedule",
          text: "Allocate sufficient preparation time to each examination area and monitor progress regularly.",
        },
      ],
    },
    {
      type: "p",
      text: "Ofijan supports this preparation process by providing examination-oriented practice resources and opportunities for students to assess their understanding.",
    },
  ]),
  richFaq("Where can I register for the NGAT and access official examination results?", [
    {
      type: "p",
      text: "Candidates should use the official NGAT registration portal provided by the Ethiopian Ministry of Education:",
    },
    {
      type: "link",
      label: "Official NGAT Portal",
      href: "https://ngat.ethernet.edu.et/",
      text: "https://ngat.ethernet.edu.et/",
    },
    {
      type: "p",
      text: "The portal provides official registration-related information and announcements. Candidates should regularly check it for registration availability, application requirements, examination schedules, examination-centre information, and result-related announcements.",
    },
    {
      type: "p",
      text: "Registration periods and examination arrangements may change between examination sessions. Therefore, candidates should rely on information published by the Ministry of Education and follow the instructions issued for their specific examination period.",
    },
  ]),
  richFaq("Is NGAT preparation on Ofijan free?", [
    {
      type: "p",
      text: "Ofijan provides online examination preparation resources intended to help students strengthen their knowledge, improve their reasoning abilities, and prepare more effectively for the National Graduate Admission Test.",
    },
    {
      type: "p",
      text: "The availability of free and premium resources depends on the current access arrangements for each preparation package. Students can visit the Ofijan website to explore available NGAT preparation materials, practise questions, and other learning resources.",
    },
    { type: "link", label: "Explore Ofijan", href: "/", text: "https://ofijan.com/" },
    {
      type: "p",
      text: "Our objective is to make examination preparation more accessible, organised, and effective by providing students with useful learning and assessment resources.",
    },
  ]),
];

export const CATEGORY_SEO: Record<string, CategorySeo> = {
  "exit-exam": {
    slug: "exit-exam",
    name: "Exit Exam",
    title: "Ethiopian Exit Exam Questions by Department",
    description:
      "Prepare for Ethiopia's university Exit Exam with past and model questions, answers and explanations. Browse practice exams by department and year, then take timed mock tests on Ofijan.",
    categoryIds: [5],
    intro: [
      "The Ethiopian university Exit Exam is a degree-programme assessment taken by undergraduate students before graduation. Ofijan brings together published past and model practice exams by department, helping students find questions relevant to their own programme.",
      "Choose your department to browse available practice exams grouped by year. Where a department blueprint is published, use it to review the courses and topics covered and how questions are distributed. የዩኒቨርሲቲ መውጫ ፈተና ጥያቄዎችና መልሶች በትምህርት ክፍል።",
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
      {
        question: "How should I use an Exit Exam blueprint?",
        answer:
          "Open the blueprint for your department, where available, and review its listed courses, topics and question distribution. Use that information to organise your revision, then practise relevant questions and check your performance.",
      },
      {
        question: "Can I find Exit Exam questions by year?",
        answer:
          "Yes. Use the year links on this page to browse years with published practice exams. Each year page groups the available exams by department.",
      },
      {
        question: "Are all Ofijan Exit Exam materials official past papers?",
        answer:
          "Ofijan includes both past exam materials and model practice exams. Check each exam title and description to understand the material provided, and use official Ministry or university announcements for authoritative examination information.",
      },
      { question: "Can I practise the exit exam for free?", answer: FREE_ANSWER },
    ],
  },
  gat: {
    slug: "gat",
    name: "NGAT",
    title: "NGAT (GAT) Exam Questions and Answers in Ethiopia",
    description:
      "Practise Ethiopia's NGAT (GAT) with exam questions, answers and explanations. Build verbal, quantitative and analytical reasoning skills with timed practice.",
    categoryIds: [7],
    intro: [
      "The National Graduate Admission Test (NGAT, also called GAT) is the Ministry of Education's entrance test for master's and PhD programmes at Ethiopian public universities. It tests general reasoning rather than one subject, so practising its question types and timing makes a real difference.",
      "Ofijan's NGAT practice includes verbal, quantitative and analytical reasoning questions with answers. A Ministry-hosted 2017 thematic-area document also lists general field-related content; candidates should confirm the current session's scope and requirements on the official NGAT portal.",
      HOW_OFIJAN_WORKS,
    ],
    faqs: NGAT_FAQS,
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
