/**
 * Exit exam department landing pages: readable addresses, clean names,
 * field groups and the per-department copy shown to students and crawlers.
 *
 * Pure (no React, no server-only imports) so the same slugs are built on the
 * server (pages, sitemap) and in the browser (home departments grid). Every
 * caller must build the index from the same full department list, because a
 * slug clash is settled by department id.
 */

import { formatDepartmentName } from "./departmentName.ts";

/** Backend `exam_categories.id` of the national exit exam. */
export const EXIT_EXAM_CATEGORY_ID = 5;

/** Hub page that lists every exit exam department. */
export const EXIT_EXAM_HUB_PATH = "/exams/exit-exam";

export interface DepartmentLike {
  id: string | number;
  name?: string | null;
  exams_count?: number | null;
  exam_category_id?: string | number | null;
  category_id?: string | number | null;
}

export interface ExitExamDepartment {
  id: string;
  /** Name as stored by the backend. */
  rawName: string;
  /** Name with spelling fixed, used in titles and headings. */
  name: string;
  slug: string;
  path: string;
  examsCount: number;
  field: DepartmentField;
}

/* ─── Names and slugs ───────────────────────────────────────────────────── */

/** Misspellings seen in backend department names, fixed for display. */
const SPELLING_FIXES: [RegExp, string][] = [
  [/\bmanag?ment\b/gi, "Management"],
  [/\bmanagemnt\b/gi, "Management"],
  [/\begineering\b/gi, "Engineering"],
  [/\bengeneering\b/gi, "Engineering"],
  [/\benviromental\b/gi, "Environmental"],
  [/\bdevelopemnt\b/gi, "Development"],
  [/\bdevelopmnet\b/gi, "Development"],
  [/\baccouting\b/gi, "Accounting"],
  [/\bpsycology\b/gi, "Psychology"],
  [/\blabratory\b/gi, "Laboratory"],
  [/\btechnolgy\b/gi, "Technology"],
];

const SMALL_WORDS = new Set(["and", "of", "in", "for", "the", "&"]);

/** Casing fixed after re-casing (display only: slugs are lower case anyway). */
const CASE_FIXES: [RegExp, string][] = [
  [/\bmis\b/gi, "MIS"],
  [/\bgis\b/gi, "GIS"],
  [/\bpublic health officer\b/gi, "Public Health Officer"],
];

/** Fix known misspellings, tidy spacing and casing: "civil egineering" -> "Civil Engineering". */
export function cleanDepartmentName(name: string): string {
  let out = String(name ?? "").replace(/\s+/g, " ").trim();
  for (const [pattern, fix] of SPELLING_FIXES) out = out.replace(pattern, fix);
  // Only re-case names typed all in lower or upper case; keep "BSc", "IT", etc. otherwise.
  if (out === out.toLowerCase() || out === out.toUpperCase()) {
    out = out
      .toLowerCase()
      .split(" ")
      .map((word, i) => (i > 0 && SMALL_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
      .join(" ");
  }
  for (const [pattern, fix] of CASE_FIXES) out = out.replace(pattern, fix);
  return out;
}

/** Degree prefixes that add nothing to an address: "BSc in Nursing" -> "nursing". */
const DEGREE_PREFIX = /^(b\.?\s?sc|b\.?\s?a|b\.?\s?ed|llb|bachelor of (science|arts|education)|bachelor)\.?\s+(in|of)\s+/i;

/** URL slug for a department name: "Accounting & Finance" -> "accounting-and-finance". */
export function departmentSlug(name: string): string {
  return cleanDepartmentName(name)
    .replace(DEGREE_PREFIX, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function exitExamDepartmentPath(slug: string): string {
  return `${EXIT_EXAM_HUB_PATH}/${slug}`;
}

function isExitExamDepartment(d: DepartmentLike): boolean {
  const cat = d.exam_category_id ?? d.category_id;
  return cat != null && String(cat) === String(EXIT_EXAM_CATEGORY_ID) && Boolean(String(d.name ?? "").trim());
}

/**
 * Every exit exam department with its slug. When two departments share a
 * slug, the one with the lowest id keeps it and the others get "-{id}", so
 * the result does not depend on the order the backend returns them in.
 */
export function buildExitExamDepartmentIndex(departments: DepartmentLike[]): ExitExamDepartment[] {
  const candidates = (Array.isArray(departments) ? departments : [])
    .filter(isExitExamDepartment)
    .map((d) => {
      const rawName = String(d.name).trim();
      // Display name only: the slug below is still built from the raw name,
      // so formatting "A || B" names doesn't change any address.
      const name = formatDepartmentName(cleanDepartmentName(rawName));
      return {
        id: String(d.id),
        rawName,
        name,
        base: departmentSlug(rawName) || `department-${d.id}`,
        examsCount: Number(d.exams_count) || 0,
      };
    })
    .sort((a, b) => Number(a.id) - Number(b.id) || a.id.localeCompare(b.id));

  const seenIds = new Set<string>();
  const taken = new Set<string>();
  const out: ExitExamDepartment[] = [];
  for (const c of candidates) {
    if (seenIds.has(c.id)) continue;
    seenIds.add(c.id);
    const slug = taken.has(c.base) ? `${c.base}-${c.id}` : c.base;
    taken.add(slug);
    out.push({
      id: c.id,
      rawName: c.rawName,
      name: c.name,
      slug,
      path: exitExamDepartmentPath(slug),
      examsCount: c.examsCount,
      field: departmentField(c.name),
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export function findBySlug(index: ExitExamDepartment[], slug: string): ExitExamDepartment | undefined {
  const wanted = String(slug ?? "").toLowerCase();
  return index.find((d) => d.slug === wanted);
}

export function findById(index: ExitExamDepartment[], id: string | number): ExitExamDepartment | undefined {
  return index.find((d) => d.id === String(id));
}

/* ─── Field groups ──────────────────────────────────────────────────────── */

export const DEPARTMENT_FIELDS = [
  "Health sciences",
  "Business and economics",
  "Computing and IT",
  "Engineering and architecture",
  "Natural and computational sciences",
  "Agriculture and veterinary science",
  "Law",
  "Education",
  "Social sciences and humanities",
  "Other programs",
] as const;

export type DepartmentField = (typeof DEPARTMENT_FIELDS)[number];

const FIELD_RULES: [DepartmentField, RegExp][] = [
  ["Agriculture and veterinary science", /veterinar|animal|plant science|agri|horticult|agro|crop|soil|forest|fisher|natural resource|rural development|food science|postharvest|dairy|range/i],
  ["Health sciences", /nurs|midwi|health|pharm|medic|laborator|anesth|anaesth|radiolog|optometr|dental|physiother|psychiatr|surgery|nutrition/i],
  ["Computing and IT", /comput|software|information (technology|system|science)|\bit\b|informatics|cyber|data science/i],
  ["Engineering and architecture", /engineer|architect|construction|urban|surveying|textile|leather|water (resource|supply)|hydraulic|mining|manufactur/i],
  ["Business and economics", /account|financ|bank|management|economic|marketing|business|procurement|logistic|tourism|hotel|insurance|public administration|cooperative/i],
  ["Law", /\blaw\b|\bllb\b/i],
  ["Education", /education|pedagog|teaching|\bb\.?ed\b|educational/i],
  ["Natural and computational sciences", /biolog|biodivers|environmental science|ecolog|conservation biology|chemis|physic|math|statistic|geolog|biotech|sport science|meteorolog/i],
  ["Social sciences and humanities", /psycholog|sociolog|anthropolog|history|geograph|language|literature|english|amharic|afaan|journalism|communication|civic|political|social work|philosoph|governance|peace/i],
];

export function departmentField(name: string): DepartmentField {
  for (const [field, pattern] of FIELD_RULES) if (pattern.test(name)) return field;
  return "Other programs";
}

/** Departments grouped by field, in DEPARTMENT_FIELDS order, empty groups left out. */
export function groupByField(index: ExitExamDepartment[]): { field: DepartmentField; departments: ExitExamDepartment[] }[] {
  return DEPARTMENT_FIELDS.map((field) => ({
    field,
    departments: index.filter((d) => d.field === field),
  })).filter((g) => g.departments.length > 0);
}

/* ─── Per-department copy ───────────────────────────────────────────────── */

/**
 * Ofijan's own study guidance: common core course areas of each degree, for
 * revision planning. These lists are NOT taken from an official blueprint and
 * carry no weights or question numbers, so pages must label them as Ofijan's
 * guide and never present them as the official course list or distribution.
 * Official blueprint data comes only from the backend blueprint records
 * (see src/features/blueprint/publicBlueprint.ts).
 */
interface DepartmentProfile {
  match: RegExp;
  /** General study areas for the degree (Ofijan guidance, not an official list). */
  courses: string[];
}

/** Checked in order: more specific names first ("medical laboratory" before "medicine"). */
const PROFILES: DepartmentProfile[] = [
  { match: /medical laborator|laboratory science/i, courses: ["Clinical chemistry", "Hematology and immunohematology", "Medical microbiology", "Medical parasitology", "Immunology and serology", "Laboratory quality management", "Molecular diagnostics"] },
  { match: /midwi/i, courses: ["Antenatal care", "Labour and delivery", "Postnatal care", "Obstetric complications and emergencies", "Newborn care", "Family planning and reproductive health", "Gynecology", "Midwifery ethics and leadership"] },
  { match: /nurs/i, courses: ["Fundamentals of nursing", "Medical-surgical nursing", "Maternal and child health nursing", "Pediatric nursing", "Mental health nursing", "Community health nursing", "Nursing leadership and management", "Pharmacology", "Anatomy and physiology"] },
  { match: /public health/i, courses: ["Epidemiology", "Biostatistics", "Health service management", "Environmental health", "Health education and promotion", "Reproductive health", "Nutrition", "Disease prevention and control", "Research methods"] },
  { match: /pharm/i, courses: ["Pharmacology", "Pharmaceutics", "Pharmaceutical chemistry", "Pharmacognosy", "Clinical pharmacy and therapeutics", "Pharmacy practice and dispensing", "Pharmaceutical supply management", "Pharmacy law and ethics"] },
  { match: /anesth|anaesth/i, courses: ["Basic and clinical anesthesia", "Anesthetic pharmacology", "Airway management", "Regional anesthesia", "Obstetric and pediatric anesthesia", "Emergency and critical care", "Anatomy and physiology"] },
  { match: /^(medicine|doctor of medicine|md)$/i, courses: ["Internal medicine", "Surgery", "Pediatrics and child health", "Obstetrics and gynecology", "Public health and community medicine", "Psychiatry", "Basic medical sciences"] },
  { match: /account/i, courses: ["Financial accounting", "Cost and management accounting", "Auditing", "Taxation", "Financial management", "Accounting information systems", "Public sector accounting", "Financial reporting (IFRS)"] },
  { match: /marketing/i, courses: ["Principles of marketing", "Consumer behaviour", "Marketing research", "Sales management", "Services marketing", "International marketing", "Integrated marketing communication", "Digital marketing"] },
  { match: /agricultural economics|agri.*economics/i, courses: ["Microeconomics", "Agricultural marketing", "Farm management", "Agricultural policy", "Production economics", "Agribusiness and cooperatives", "Econometrics", "Rural development"] },
  { match: /economics/i, courses: ["Microeconomics", "Macroeconomics", "Mathematical economics", "Econometrics", "Development economics", "Monetary economics", "Public finance", "International economics"] },
  { match: /public administration/i, courses: ["Public administration theory", "Public policy analysis", "Public financial management", "Public sector human resource management", "Development management", "Local government", "Leadership and governance"] },
  { match: /^(business )?management$|business administration|business management/i, courses: ["Principles of management", "Human resource management", "Organizational behaviour", "Strategic management", "Operations management", "Project management", "Entrepreneurship", "Business research methods"] },
  { match: /software/i, courses: ["Requirements engineering", "Software design and architecture", "Object-oriented programming", "Software testing and quality assurance", "Software project management", "Database systems", "Web and mobile development", "Data structures and algorithms"] },
  { match: /computer science/i, courses: ["Programming fundamentals", "Data structures and algorithms", "Object-oriented programming", "Database systems", "Computer networks", "Operating systems", "Software engineering", "Theory of computation", "Artificial intelligence", "Computer organization and architecture"] },
  { match: /information system/i, courses: ["Systems analysis and design", "Database systems", "Enterprise systems", "Information systems project management", "Information security", "Business process modelling", "Web programming", "Information systems strategy"] },
  { match: /information technology|^it$/i, courses: ["Programming", "Database administration", "Computer networks and system administration", "Web development", "Information security", "Systems analysis and design", "Mobile computing", "IT project management"] },
  { match: /civil/i, courses: ["Structural analysis and design", "Reinforced concrete design", "Geotechnical engineering", "Hydraulics and hydrology", "Highway and transport engineering", "Construction materials and management", "Surveying", "Steel structures"] },
  { match: /electrical/i, courses: ["Circuit theory", "Electronics", "Electrical machines", "Power systems", "Control systems", "Signals and systems", "Communication systems", "Digital logic and microprocessors"] },
  { match: /mechanical/i, courses: ["Engineering mechanics", "Strength of materials", "Thermodynamics", "Fluid mechanics", "Machine design", "Manufacturing processes", "Heat transfer", "Vibrations and control"] },
  { match: /architect/i, courses: ["Architectural design studio", "History and theory of architecture", "Building construction and technology", "Structures for architects", "Urban design and planning", "Building services", "Professional practice"] },
  { match: /\blaw\b|\bllb\b/i, courses: ["Constitutional law", "Criminal law and procedure", "Civil procedure", "Law of contracts", "Family law", "Commercial law", "Property law", "Administrative law", "Labour law", "Law of evidence"] },
  { match: /amharic|language.*literature/i, courses: ["Amharic language structure and grammar", "Morphology and word formation", "Syntax and sentence analysis", "Semantics and pragmatics", "Amharic literature and literary history", "Literary criticism and interpretation", "Creative and academic writing", "Language teaching and research methods"] },
  { match: /psycholog/i, courses: ["General psychology", "Developmental psychology", "Social psychology", "Abnormal psychology", "Counselling psychology", "Psychological testing and assessment", "Research methods and statistics", "Health psychology"] },
  { match: /sociolog/i, courses: ["Sociological theories", "Research methods", "Social anthropology", "Population studies", "Rural and urban sociology", "Gender studies", "Social problems and policy", "Sociology of development"] },
  { match: /animal science/i, courses: ["Animal nutrition", "Animal breeding and genetics", "Animal health", "Dairy and beef production", "Poultry production", "Forage and pasture management", "Animal physiology", "Livestock products"] },
  { match: /plant science/i, courses: ["Crop production", "Plant breeding and genetics", "Soil science and fertility", "Plant protection", "Weed science", "Horticulture", "Seed science", "Crop physiology"] },
  { match: /biolog/i, courses: ["Cell biology", "Genetics", "Microbiology", "Plant biology", "Animal biology", "Ecology", "Evolution", "Biochemistry", "Physiology"] },
  { match: /chemis/i, courses: ["Analytical chemistry", "Organic chemistry", "Inorganic chemistry", "Physical chemistry", "Instrumental analysis", "Industrial chemistry", "Environmental chemistry"] },
  { match: /^(applied )?mathematics$/i, courses: ["Calculus", "Linear algebra", "Real analysis", "Abstract algebra", "Differential equations", "Numerical analysis", "Probability and statistics", "Complex analysis"] },
];

/** Ofijan's general study areas for a department (not official), or [] when no profile matches. */
export function departmentCourses(name: string): string[] {
  const clean = cleanDepartmentName(name).replace(DEGREE_PREFIX, "").trim();
  return PROFILES.find((p) => p.match.test(clean))?.courses ?? [];
}

export interface Faq {
  question: string;
  answer: string;
}

/**
 * FAQs for one department page; answers name the department so each page is
 * distinct. `hasBlueprint` is true only when the department has a published
 * blueprint record on Ofijan, so the answer never points to one that isn't there.
 */
export function departmentFaqs(name: string, examsCount: number, hasBlueprint = false, freeExamsCount = 0): Faq[] {
  const courses = departmentCourses(name);
  const examCount =
    examsCount > 0
      ? `Ofijan currently lists ${examsCount} ${name} exit exam practice set${examsCount === 1 ? "" : "s"} on this page.`
      : `There are no ${name} exit exam practice sets published on this page yet. Check back as new exams are added.`;
  const studyAreas = courses.length
    ? ` Ofijan's general study guide suggests reviewing areas such as ${courses.slice(0, 5).join(", ").toLowerCase()}; use your programme's official curriculum and blueprint to confirm the topics that apply.`
    : "";
  const blueprint = hasBlueprint
    ? ` You can review the published ${name} blueprint on Ofijan for its listed courses, chapters and topics.`
    : " Check the official blueprint and curriculum provided by your university or the relevant education authority for the applicable courses and topics.";

  // Only answered when there is a free exam to point to.
  const freeFaqs: Faq[] =
    freeExamsCount > 0
      ? [
          {
            question: `Is ${name} exit exam practice free on Ofijan?`,
            answer:
              freeExamsCount >= examsCount
                ? `Yes. Every ${name} exam on this page is free.`
                : `${freeExamsCount} of the ${examsCount} ${name} exams on this page ${freeExamsCount === 1 ? "is" : "are"} free. The others are part of Ofijan Premium.`,
          },
          {
            question: "Do I need an account to start?",
            answer: "No. You can open a free exam without an account. An account keeps your scores and progress.",
          },
        ]
      : [];

  return [
    {
      question: `Where can I find ${name} exit exam practice questions?`,
      answer: `${examCount} Open an available exam to review its questions, answers and explanations. The modes and question access shown on each exam page reflect its current availability.`,
    },
    {
      question: `What does the ${name} exit exam cover?`,
      answer: `The topics depend on the programme's curriculum and the applicable exit exam blueprint.${studyAreas}${blueprint}`,
    },
    {
      question: `How should I prepare for the ${name} exit exam?`,
      answer: "Start with your programme's official blueprint, organise revision around its listed courses and topics, practise available questions, and review the explanations for questions you miss.",
    },
    ...freeFaqs,
  ];
}

/**
 * Department id → readable exit exam path, for linking. Build it from the full
 * department list (slug collisions are resolved across the whole list); pages
 * that only hold a partial list keep the numeric link, which redirects.
 */
export function exitExamHrefMap(departments: DepartmentLike[]): Map<string, string> {
  return new Map(buildExitExamDepartmentIndex(departments).map((d) => [d.id, d.path]));
}
