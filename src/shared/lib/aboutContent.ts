/**
 * Copy and links for the About page (/about).
 *
 * Everything here is verified company information: the brand line, mission,
 * vision and values come from the company brief; features match routes that
 * exist under src/app; contacts match the footer and site config. Do not add
 * statistics, partners or testimonials here until they can be verified.
 */

export const BRAND_LINE = "Technology for better learning. Opportunities for every student.";

export const ABOUT_INTRO =
  "Ofijan is an Ethiopian educational technology company. We build tools that help students prepare for the exams that shape their future, starting with Ofijan Exams for the university Exit Exam and the Graduate Admission Test (GAT).";

export const SUPPORT_EMAIL = "support@ofijan.com";
export const PARTNERSHIP_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Partnership with Ofijan")}`;

export const ABOUT_FACTS = [
  { label: "Based in", value: "Addis Ababa, Ethiopia" },
  { label: "Flagship product", value: "Ofijan Exams" },
  { label: "Focus", value: "Exit Exam and GAT" },
  { label: "Contact", value: SUPPORT_EMAIL },
];

/** In-page sections, in page order; ids are the anchors used by the section links. */
export const ABOUT_SECTIONS = [
  { id: "why-we-exist", label: "Why we exist" },
  { id: "mission", label: "Mission and values" },
  { id: "what-we-build", label: "What we build" },
  { id: "leadership", label: "Leadership" },
  { id: "impact", label: "Impact" },
  { id: "partnerships", label: "Partnerships" },
  { id: "direction", label: "Where we are going" },
  { id: "contact", label: "Contact" },
];

export const CORE_BELIEF =
  "We believe every student deserves effective learning resources, quality exam preparation and the chance to reach their academic potential. We build technology to make that possible.";

export const WHY_WE_EXIST = [
  "Quality exam preparation is hard to reach for many students.",
  "Relevant, organised study material is scattered and hard to find.",
  "Students need realistic practice, not just reading, before a national exam.",
  "Technology can bring good resources to students wherever they study.",
  "Learning tools work best when they are built around the student.",
];

export const MISSION =
  "Build accessible, effective and innovative educational technology that helps students prepare better, learn confidently and achieve their academic goals.";

export const VISION =
  "Become a trusted educational technology company contributing to better learning opportunities and educational outcomes in Ethiopia and beyond.";

export const VALUES = [
  { title: "Student first", text: "We start every decision from what helps a student learn." },
  { title: "Continuous improvement", text: "We build, listen to students and keep making it better." },
  { title: "Accessibility and inclusion", text: "Useful learning resources should reach every student." },
  { title: "Quality and reliability", text: "Accurate content on a platform students can count on." },
  { title: "Integrity and transparency", text: "We are honest about what we offer and how it works." },
  { title: "Collaboration", text: "We grow together with educators, institutions and partners." },
];

/** Ofijan Exams features. Every href is a public route under src/app. */
export const PRODUCT_FEATURES = [
  {
    title: "Exit Exam by department",
    text: "Past and model questions for each department, with answers and explanations.",
    href: "/exams/exit-exam",
  },
  {
    title: "GAT (NGAT) practice",
    text: "Verbal, quantitative and analytical reasoning practice for the Graduate Admission Test.",
    href: "/exams/gat",
  },
  {
    title: "Study and timed test modes",
    text: "Learn with explanations after each question, or sit a timed mock exam that works like the real one.",
    href: "/exams",
  },
  {
    title: "Blueprints and short notes",
    text: "What each exit exam covers, and revision notes organised by course, chapter and topic.",
    href: "/blueprint",
  },
  {
    title: "Study plans",
    text: "A day-by-day plan that takes you up to your exam date.",
    href: "/study-plan",
  },
  {
    title: "Progress tracking",
    text: "Your scores over time and the topics to work on next, once you sign in.",
    href: "/student/performance",
  },
];

export const IMPACT_GOALS = [
  "Make exam preparation easier to reach for students across Ethiopia.",
  "Help students practise and check what they know before exam day.",
  "Give studying a clear structure, from blueprint to mock exam.",
  "Lower the barriers to useful, organised exam resources.",
  "Encourage the use of technology in education.",
];

export const PARTNER_TYPES = [
  "Universities and colleges",
  "Public and private schools",
  "Educational institutions",
  "Government education offices",
  "NGOs and education organisations",
  "Technology companies",
  "Content creators and educators",
  "Investors and strategic partners",
];

export const COLLABORATION_AREAS = [
  "Exam preparation for your students",
  "Online examination systems",
  "Educational technology development",
  "Digital learning resources",
  "Student support initiatives",
  "Technology partnerships",
];

export const DIRECTION = [
  "Better digital exam preparation for every student we reach.",
  "Better tools for students and for the institutions that teach them.",
  "Wider access to quality educational resources.",
  "Technology that solves practical problems in education.",
  "Educational technology that is built to last.",
];

/** Official channels, matching the footer and SOCIAL_PROFILES in seo.ts. */
export const OFFICIAL_CHANNELS = [
  { label: "Website", value: "ofijan.com", href: "https://ofijan.com/" },
  { label: "Email", value: SUPPORT_EMAIL, href: `mailto:${SUPPORT_EMAIL}` },
  { label: "Telegram", value: "@OfijanExams", href: "https://t.me/ofijanexams" },
  { label: "TikTok", value: "@ofijan_exams", href: "https://www.tiktok.com/@ofijan_exams" },
  { label: "Facebook", value: "Ofijan Exit Exams", href: "https://web.facebook.com/ofijanexitexams" },
  { label: "YouTube", value: "@OfijanExams", href: "https://youtube.com/@OfijanExams" },
  { label: "Office", value: "Addis Ababa, Ethiopia", href: "" },
];
