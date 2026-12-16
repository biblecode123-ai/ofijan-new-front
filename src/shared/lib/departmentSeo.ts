// Department-specific SEO configuration. Keys are canonical aliases, not
// assumptions about the exact display names returned by the API.
export const departmentSeoData: Record<string, {
  title: string;
  description: string;
  keywords: string[];
}> = {
  "accounting": {
    title: "Accounting and Finance Exit Exam Preparation | Ofijan",
    description: "Prepare for the Ethiopian university Accounting and Finance Exit Exam with department-focused practice questions, model exams, answer explanations and timed revision on Ofijan.",
    keywords: ["Accounting and Finance Exit Exam Ethiopia", "financial accounting", "cost accounting", "auditing", "taxation", "accounting exit exam questions", "accounting model exams"]
  },
  "computer-science": {
    title: "Computer Science Exit Exam Preparation | Ofijan",
    description: "Prepare for the Ethiopian university Computer Science Exit Exam with practice questions, model exams, explanations and timed revision on Ofijan.",
    keywords: ["Computer Science Exit Exam Ethiopia", "programming", "algorithms", "data structures", "database systems", "computer networks", "software engineering"]
  },
  "medicine": {
    title: "Medical Exit Exam Preparation | Ofijan",
    description: "Prepare for the Ethiopian medical Exit Exam with focused practice questions, model exams and detailed explanations on Ofijan.",
    keywords: ["medical exit exam Ethiopia", "clinical medicine", "anatomy", "physiology", "pharmacology", "medical exam questions"]
  },
  "law": {
    title: "Law Exit Exam Preparation | Ofijan",
    description: "Prepare for the Ethiopian university Law Exit Exam with practice questions, model exams and explanations on Ofijan.",
    keywords: ["Law Exit Exam Ethiopia", "constitutional law", "criminal law", "civil law", "Ethiopian legal system", "law exam questions"]
  },
  "management": {
    title: "Management Exit Exam Preparation | Ofijan",
    description: "Prepare for the Ethiopian university Management Exit Exam with department-focused practice questions, model exams and detailed explanations on Ofijan.",
    keywords: ["Management Exit Exam Ethiopia", "business administration", "human resource management", "organizational behavior", "strategic management", "management exam questions"]
  },
  "economics": {
    title: "Economics Exit Exam Preparation | Ofijan",
    description: "Prepare for the Ethiopian university Economics Exit Exam with practice questions, model exams and explanations on Ofijan.",
    keywords: ["Economics Exit Exam Ethiopia", "microeconomics", "macroeconomics", "econometrics", "development economics", "economics exam questions"]
  },
  "engineering": {
    title: "Engineering Exit Exam Preparation | Ofijan",
    description: "Prepare for the Ethiopian university Engineering Exit Exam with focused practice questions, model exams and explanations on Ofijan.",
    keywords: ["Engineering Exit Exam Ethiopia", "civil engineering", "mechanical engineering", "electrical engineering", "engineering exam questions"]
  },
  "education": {
    title: "Education Exit Exam Preparation | Ofijan",
    description: "Prepare for the Ethiopian university Education Exit Exam with practice questions, model exams and explanations on Ofijan.",
    keywords: ["Education Exit Exam Ethiopia", "teaching methods", "educational psychology", "curriculum development", "education exam questions"]
  },
};

export const defaultSeoData = {
  title: "Ethiopian University Exit Exam Preparation | Ofijan",
  description: "Prepare for Ethiopia's university Exit Exam with department-based practice questions, model exams, answer explanations and timed revision on Ofijan.",
  keywords: [
    "Ethiopian university exit exam",
    "Exit Exam preparation Ethiopia",
    "Exit Exam questions and answers",
    "university exit exam model questions",
    "department exit exam practice",
    "Ethiopian higher education"
  ]
};

const DEPARTMENT_ALIASES: Record<string, string> = {
  "accounting and finance": "accounting",
  "accounting finance": "accounting",
  "accounting": "accounting",
  "computer science": "computer-science",
  "computer science and information technology": "computer-science",
  "cs": "computer-science",
  "business administration": "management",
  "management": "management",
  "economics": "economics",
  "law": "law",
  "medicine": "medicine",
  "engineering": "engineering",
  "education": "education",
};

function normalizeDepartmentName(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export const getDepartmentSeo = (department?: string) => {
  if (!department) return defaultSeoData;
  const normalized = normalizeDepartmentName(department);
  const alias = DEPARTMENT_ALIASES[normalized] ?? normalized.replace(/\s+/g, "-");
  return departmentSeoData[alias] ?? defaultSeoData;
};

export const generateMetaKeywords = (department?: string) => {
  const seoData = getDepartmentSeo(department);
  return [...seoData.keywords, ...defaultSeoData.keywords].join(", ");
};
