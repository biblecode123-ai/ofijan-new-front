// Department-specific SEO configuration
export const departmentSeoData: Record<string, {
  title: string;
  description: string;
  keywords: string[];
}> = {
  'accounting': {
    title: 'Accounting Exit Exam Preparation | Ofijan',
    description: 'Comprehensive accounting exit exam resources, practice tests, and study guides for Ethiopian university students. Prepare effectively with our expert-curated materials.',
    keywords: [
      'accounting principles',
      'financial accounting',
      'cost accounting',
      'auditing',
      'taxation',
      'Ethiopian accounting standards',
      'accounting exam questions',
      'accounting study guide',
      'accounting practice test'
    ]
  },
  'computer-science': {
    title: 'Computer Science Exit Exam | Ofijan',
    description: 'Prepare for your Computer Science exit exam with our comprehensive study materials, practice tests, and expert guidance tailored for Ethiopian university students.',
    keywords: [
      'programming',
      'algorithms',
      'data structures',
      'database',
      'networking',
      'software engineering',
      'computer science exam',
      'CS study materials',
      'programming concepts'
    ]
  },
  'medicine': {
    title: 'Medical Exit Exam Preparation | Ofijan',
    description: 'Comprehensive medical exit exam resources for Ethiopian medical students. Access study guides, practice questions, and expert-curated materials for your medical licensing exam.',
    keywords: [
      'medical exam',
      'clinical medicine',
      'anatomy',
      'physiology',
      'pharmacology',
      'medical licensing',
      'medical study guide',
      'clinical practice',
      'medical board exam'
    ]
  },
  'law': {
    title: 'Law Exit Exam Preparation | Ofijan',
    description: 'Comprehensive law exit exam resources for Ethiopian law students. Access study materials, case studies, and practice tests for your legal education.',
    keywords: [
      'constitutional law',
      'criminal law',
      'civil law',
      'legal studies',
      'Ethiopian legal system',
      'bar exam preparation',
      'law study guide',
      'legal principles',
      'case law analysis'
    ]
  },
  'management': {
    title: 'Management Exit Exam | Ofijan',
    description: 'Prepare for your Management exit exam with our comprehensive study resources, practice tests, and expert guidance for Ethiopian university students.',
    keywords: [
      'business administration',
      'human resources',
      'organizational behavior',
      'strategic management',
      'business strategy',
      'management principles',
      'business exam preparation',
      'management study guide'
    ]
  },
  'economics': {
    title: 'Economics Exit Exam | Ofijan',
    description: 'Comprehensive economics exit exam preparation for Ethiopian university students. Access study materials, practice questions, and expert guidance.',
    keywords: [
      'microeconomics',
      'macroeconomics',
      'econometrics',
      'development economics',
      'economic theory',
      'economics exam',
      'economic principles',
      'economic analysis'
    ]
  },
  'engineering': {
    title: 'Engineering Exit Exam | Ofijan',
    description: 'Prepare for your Engineering exit exam with our comprehensive study resources, practice tests, and expert guidance for Ethiopian engineering students.',
    keywords: [
      'civil engineering',
      'mechanical engineering',
      'electrical engineering',
      'chemical engineering',
      'engineering principles',
      'engineering exam',
      'engineering study guide',
      'technical drawing'
    ]
  },
  'education': {
    title: 'Education Exit Exam | Ofijan',
    description: 'Comprehensive education exit exam preparation for Ethiopian university students. Access study materials, teaching methods, and educational psychology resources.',
    keywords: [
      'teaching methods',
      'educational psychology',
      'curriculum development',
      'classroom management',
      'education theory',
      'teaching practice',
      'education exam',
      'pedagogical approaches'
    ]
  }
};

// Default SEO data for non-department pages
export const defaultSeoData = {
  title: 'Ethiopian University Exit Exam Preparation | Ofijan',
  description: 'Access comprehensive exit exam preparation materials for all Ethiopian university departments. Study guides, practice tests, and expert resources for your success.',
  keywords: [
    'Ethiopian university exit exam',
    'exit exam preparation',
    'study guide',
    'practice test',
    'Ethiopian education',
    'higher education Ethiopia',
    'university exam resources',
    'exam questions and answers',
    'Ethiopian curriculum',
    'academic preparation'
  ]
};

// Function to get SEO data for a specific department
export const getDepartmentSeo = (department?: string) => {
  if (department && departmentSeoData[department.toLowerCase()]) {
    return departmentSeoData[department.toLowerCase()];
  }
  return defaultSeoData;
};

// Function to generate meta keywords for a department
export const generateMetaKeywords = (department?: string) => {
  const seoData = getDepartmentSeo(department);
  return [...seoData.keywords, ...defaultSeoData.keywords].join(', ');
};
