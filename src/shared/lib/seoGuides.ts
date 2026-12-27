export interface SeoGuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface SeoGuide {
  slug: string;
  /** First day the guide was on the site (ISO date). */
  published: string;
  /** Last day its advice changed. Change it when you change the text, not the layout. */
  updated: string;
  title: string;
  metaTitle?: string;
  description: string;
  category: "Exit Exam" | "NGAT / GAT";
  readTime: string;
  intro: string;
  sections: SeoGuideSection[];
  relatedLinks: { label: string; href: string; description: string }[];
}

export const SEO_GUIDES: SeoGuide[] = [
  {
    slug: "ethiopian-exit-exam-study-plan",
    published: "2026-12-22",
    updated: "2026-12-22",
    title: "How to Prepare for the Ethiopian University Exit Exam",
    metaTitle: "Ethiopian Exit Exam Study Plan",
    description: "A practical, department-focused approach to planning revision, practising questions, reviewing mistakes and preparing for the Ethiopian university Exit Exam.",
    category: "Exit Exam",
    readTime: "8 min read",
    intro: "Preparing for the Ethiopian university Exit Exam is easier to manage when you turn a large syllabus into a clear sequence of study tasks. Start with your department's courses, identify the topics that need the most attention, and use practice questions to check whether your revision is working.",
    sections: [
      {
        heading: "1. Start with your department and course list",
        paragraphs: [
          "Do not begin by studying random subjects simply because they are familiar. First, confirm the department or programme that matches your degree. List the courses that form part of your preparation and organise them into a realistic study sequence.",
          "If a department blueprint is available, use it as a planning reference. A blueprint can help you identify listed courses, topics and any stated question distribution. It should guide your priorities, not replace learning the underlying concepts."
        ],
        bullets: ["Collect the course list for your programme.", "Mark topics you understand, topics you partly understand and topics you have not studied well.", "Give more revision time to important or weak areas without abandoning the rest of the syllabus."]
      },
      {
        heading: "2. Build a weekly study routine",
        paragraphs: [
          "A useful plan is specific enough to tell you what to do each day but flexible enough to survive a difficult week. Set a clear outcome for every session, such as explaining a concept, solving a set of questions or correcting a recurring mistake.",
          "Alternate concept review with question practice. Reading notes alone can create a false sense of progress; solving questions reveals whether you can apply what you have studied."
        ],
        bullets: ["Choose a small number of course topics for each week.", "Schedule focused sessions and short breaks.", "Reserve time at the end of the week to revisit difficult questions and adjust the next week's plan."]
      },
      {
        heading: "3. Practise actively, not passively",
        paragraphs: [
          "Attempt questions before looking at the answer. Explain to yourself why the correct option is right and why the other options are less suitable. When a question exposes a knowledge gap, return to the relevant concept and then try a similar question.",
          "Use both untimed study sessions and timed practice. Untimed practice helps you understand the reasoning. Timed sessions help you manage pace and make decisions under examination conditions."
        ]
      },
      {
        heading: "4. Keep an error log",
        paragraphs: [
          "Record the questions you miss and classify each mistake. Common categories include not knowing the concept, confusing two related ideas, misreading the question, making a calculation error or running out of time.",
          "Review the error log regularly. Reattempt missed questions after a delay rather than immediately memorising the answer. The goal is to correct the reasoning that caused the mistake."
        ],
        bullets: ["Write the topic and the reason for the mistake.", "Add a short correction in your own words.", "Reattempt the question later without viewing the explanation first."]
      },
      {
        heading: "5. Use mock exams to measure readiness",
        paragraphs: [
          "As your examination approaches, complete full-length or appropriately sized timed practice sessions. Work in a quiet setting, avoid checking answers during the attempt and review the result afterwards.",
          "A single score is not a complete measure of readiness. Look at accuracy by course or topic, unanswered questions and the amount of time spent. Use those patterns to decide what to revise next."
        ]
      },
      {
        heading: "6. Protect the final revision period",
        paragraphs: [
          "In the final stage, prioritise consolidating what you have already studied, revisiting your error log and practising under realistic time limits. Avoid trying to learn every topic from the beginning in the last few days.",
          "Use official university or Ministry announcements for current examination arrangements. Practice resources help you prepare, but they are not a substitute for official instructions."
        ]
      }
    ],
    relatedLinks: [
      { label: "Exit Exam practice by department", href: "/exams/exit-exam", description: "Find available past and model practice exams for your department." },
      { label: "Department blueprints", href: "/blueprint", description: "Review published department blueprint information where available." },
      { label: "Exit Exam course performance insights", href: "/insights/exit-exam", description: "Explore aggregate Ofijan practice trends when enough data is available." },
      { label: "Read the question-practice guide", href: "/guides/ethiopian-exit-exam-questions-and-answers-practice", description: "Use active practice, explanations and error review to check your understanding." }
    ]
  },
  {
    slug: "how-to-use-exit-exam-blueprint",
    published: "2026-12-22",
    updated: "2026-12-22",
    title: "How to Use an Exit Exam Blueprint for Effective Revision",
    metaTitle: "Use an Exit Exam Blueprint",
    description: "Learn how to read an Ethiopian university Exit Exam blueprint and turn its course and topic information into a practical revision plan.",
    category: "Exit Exam",
    readTime: "6 min read",
    intro: "An Exit Exam blueprint can help you organise preparation by showing the courses and topics identified for an examination and, where provided, their question distribution. The value comes from turning that information into a study plan rather than treating the document as a shortcut.",
    sections: [
      {
        heading: "What a blueprint can tell you",
        paragraphs: [
          "The information included in a blueprint depends on the document. It may identify courses, units, topics, learning areas or a distribution of questions. Read the actual document carefully and do not assume that every department uses the same format.",
          "A blueprint is a planning reference. It does not necessarily provide the full syllabus, teaching materials, question wording or a guarantee that a particular question will appear."
        ]
      },
      {
        heading: "Match the blueprint to your programme",
        paragraphs: [
          "Make sure the document belongs to your department and the relevant examination or curriculum. Similar programme names can still have different course structures. If you are unsure whether a document is current, confirm it with your department or institution."
        ],
        bullets: ["Check the department or programme name.", "Check the listed courses and topic labels.", "Look for the document's issuing institution and date, if provided.", "Ask your department to clarify unclear or conflicting information."]
      },
      {
        heading: "Turn the information into a revision tracker",
        paragraphs: [
          "Create a simple tracker with one row for each listed course or topic. Record your current confidence, the date you last revised it and the next action. This makes your progress visible and helps prevent you from repeatedly studying only the subjects you already like."
        ],
        bullets: ["Not started: learn the core concepts and terminology.", "In progress: study the topic and solve practice questions.", "Needs review: revisit errors and test yourself again.", "Consolidated: complete a later check to confirm retention."]
      },
      {
        heading: "Use question practice to test your understanding",
        paragraphs: [
          "After reviewing a topic, answer relevant questions without looking at the solution first. Read explanations carefully and identify whether an incorrect answer came from a concept gap, a misunderstanding or a careless mistake.",
          "When practice questions are not clearly mapped to a blueprint topic, do not force a match. Use the question as general course practice and keep the mapping honest."
        ]
      },
      {
        heading: "Avoid common blueprint mistakes",
        paragraphs: [
          "Do not study only the topics that appear to have a larger distribution while ignoring the rest. Do not assume a blueprint guarantees exact questions. Do not rely on an old or unofficial document without checking whether it still applies.",
          "The strongest approach combines blueprint-guided organisation, course learning, repeated practice and feedback from your mistakes."
        ]
      }
    ],
    relatedLinks: [
      { label: "Browse Ofijan blueprints", href: "/blueprint", description: "Open the available department blueprint directory." },
      { label: "Exit Exam questions by department", href: "/exams/exit-exam", description: "Choose your department and practise available questions." },
      { label: "Practise questions with answers", href: "/guides/ethiopian-exit-exam-questions-and-answers-practice", description: "Use active question practice to check your understanding." }
    ]
  },
  {
    slug: "ethiopian-exit-exam-questions-and-answers-practice",
    published: "2026-12-22",
    updated: "2026-12-22",
    title: "Ethiopian Exit Exam Questions and Answers: How to Practise Effectively",
    metaTitle: "Ethiopian Exit Exam Practice Questions",
    description: "Learn how to use Ethiopian university Exit Exam questions, answer explanations and timed practice to identify knowledge gaps and improve exam readiness.",
    category: "Exit Exam",
    readTime: "7 min read",
    intro: "Finding Exit Exam questions is only the first step. To make practice useful, you need to choose materials that match your programme, attempt questions before checking answers and use explanations to understand the concepts behind each response. This guide shows you how to turn question practice into a repeatable study method.",
    sections: [
      {
        heading: "Choose questions that match your department",
        paragraphs: [
          "Begin with your actual department or programme rather than a general collection of questions. Course names can overlap across programmes, but the topics and expected depth may differ. Check the department label and course information before treating a question set as directly relevant to your preparation.",
          "Use a department blueprint when one is available and applicable. It can help you organise revision, but it should not be treated as a promise that a particular question or topic will appear."
        ],
        bullets: ["Confirm your department or programme.", "Check the course or subject attached to each question set.", "Use blueprint information as a planning reference, not as a prediction."]
      },
      {
        heading: "Attempt each question before reading the answer",
        paragraphs: [
          "Read the full question and all answer options. Decide on your answer before opening the explanation. If you immediately read the correct option, you may recognise the answer without being able to solve the problem independently.",
          "When you are unsure, record your best answer and the reason for choosing it. This makes it easier to identify whether you misunderstood the concept, overlooked a condition or simply guessed."
        ]
      },
      {
        heading: "Use explanations to learn the underlying concept",
        paragraphs: [
          "An answer key tells you which option is correct; a useful explanation should also help you understand why. Review the reasoning, relevant definitions, formulas or steps. For calculation questions, follow the working and then solve the problem again without looking.",
          "Do not memorise an answer letter. The order of options can change, and a similar question may test the same concept in a different way."
        ],
        bullets: ["Explain in your own words why the correct option is right.", "Identify why your selected option was wrong.", "Write down a concept or formula you need to review.", "Try another question on the same topic."]
      },
      {
        heading: "Check the quality and relevance of past questions",
        paragraphs: [
          "Question collections can vary in source, age, accuracy and explanation quality. Check whether the material identifies its department, course, examination year or source where that information is available. If an answer appears inconsistent with your course material, verify the concept using a trusted textbook, lecturer or official academic resource.",
          "Older questions can be useful for practising concepts and question-solving, but they should not be presented as a guarantee of the current examination format. Confirm current examination instructions through your institution or the relevant official authority."
        ]
      },
      {
        heading: "Combine untimed practice with timed sessions",
        paragraphs: [
          "Use untimed practice while learning a topic so you can understand the reasoning. Later, practise under a time limit to develop pacing and decision-making. Do not use speed as the only measure of progress; accuracy and understanding matter too.",
          "After a timed set, review unanswered questions and the items that took unusually long. Decide whether you need more concept review, a better solving method or improved time allocation."
        ]
      },
      {
        heading: "Track mistakes and repeat questions strategically",
        paragraphs: [
          "Keep a simple record of missed questions. Classify each mistake as a concept gap, misreading, calculation error, confusion between similar ideas or time-management problem. Revisit the topic, then attempt the question again after some time has passed.",
          "A repeated correct answer is useful only when you can explain the reasoning. Your goal is to become able to solve a new question that tests the same concept."
        ]
      },
      {
        heading: "Where to continue on Ofijan",
        paragraphs: [
          "Use Ofijan's Exit Exam directory to find available practice materials by department. Availability varies by programme, so choose the department that matches your studies and review the information shown for each exam before beginning."
        ]
      }
    ],
    relatedLinks: [
      { label: "Find Exit Exam questions by department", href: "/exams/exit-exam", description: "Browse available past and model practice exams by department." },
      { label: "Read the Exit Exam study plan", href: "/guides/ethiopian-exit-exam-study-plan", description: "Turn question practice into a balanced weekly revision routine." },
      { label: "Use department blueprints", href: "/blueprint", description: "Organise revision with available department blueprint information." },
    ]
  },
  {
    slug: "ngat-gat-verbal-quantitative-analytical-preparation",
    published: "2026-12-22",
    updated: "2026-12-24",
    title: "How to Prepare for NGAT: Reasoning and Field-Related Topics",
    metaTitle: "NGAT Reasoning and Subject Preparation",
    description: "A structured NGAT (GAT) preparation guide covering verbal, quantitative and analytical reasoning, historical field-related guidance and timed practice.",
    category: "NGAT / GAT",
    readTime: "7 min read",
    intro: "NGAT preparation is not only about memorising information. Candidates need to understand question instructions, reason carefully, work accurately and manage time. Build verbal, quantitative and analytical reasoning skills, then check whether your examination session also specifies field-related content.",
    sections: [
      {
        heading: "Understand the main reasoning areas",
        paragraphs: [
          "Verbal reasoning practice develops the ability to understand written information, interpret meaning, recognise relationships between words and evaluate statements. Quantitative reasoning involves numerical relationships, calculations, interpreting data and choosing appropriate methods. Analytical reasoning focuses on logical relationships, conditions, patterns and drawing conclusions.",
          "Use the official guidance for your examination session to confirm the applicable structure and requirements. Preparation materials may describe common reasoning areas, but official instructions take priority."
        ]
      },
      {
        heading: "Build verbal reasoning skills",
        paragraphs: [
          "Read the full question and identify exactly what it asks before selecting an answer. For comprehension questions, separate information stated in the passage from assumptions that are not supported. For vocabulary and sentence-completion tasks, use context clues and check whether the completed sentence is logically consistent.",
          "Practise explaining why an answer follows from the text. This is more useful than memorising a list of answers."
        ],
        bullets: ["Read short passages and summarise their main claims.", "Identify the meaning of unfamiliar words from context, then verify it.", "Practise distinguishing supported conclusions from unsupported assumptions."]
      },
      {
        heading: "Strengthen quantitative reasoning",
        paragraphs: [
          "Review the mathematical foundations that appear in your practice materials, then solve problems without immediately checking worked solutions. Show your steps so you can identify where an error occurred.",
          "Estimate the likely size of an answer before calculating when appropriate. Estimation can help detect arithmetic mistakes, while careful reading helps prevent using the wrong values or operation."
        ],
        bullets: ["Practise arithmetic, ratios, percentages and numerical relationships.", "Work with tables, charts and data interpretation.", "Review incorrect calculations and repeat similar problems later."]
      },
      {
        heading: "Develop analytical reasoning",
        paragraphs: [
          "For logic and relationship questions, translate the conditions into a clear structure. Identify what must be true, what may be true and what cannot be concluded. Avoid adding conditions that the question never states.",
          "If a problem contains several rules, write them down and test each answer against all the rules. A neat representation can reduce confusion and prevent you from overlooking a constraint."
        ]
      },
      {
        heading: "Check whether your session includes field-related content",
        paragraphs: [
          "A Ministry-hosted document titled NGAT 2017 Thematic Areas lists four thematic areas: verbal reasoning, quantitative reasoning, analytical reasoning and general field-related content. It also groups programmes under subject areas. This is a historical 2017 reference, not proof that every later examination session uses the same structure.",
          "Check the instructions for your own examination session before deciding how much time to allocate to subject-specific preparation. If field-related content is included, use the programme or subject guidance issued for that session and revise from reliable academic materials."
        ],
        bullets: [
          "Read the latest official instructions for your examination session.",
          "Check whether your programme or field has a specified subject area.",
          "Do not treat the 2017 document as a current exam blueprint unless the Ministry confirms it applies."
        ]
      },
      {
        heading: "Practise with a time strategy",
        paragraphs: [
          "Begin with untimed practice while learning a question type. Once your method becomes more reliable, introduce time limits. During a mock test, avoid spending too long on one difficult question if other questions are still unanswered.",
          "After each timed session, review accuracy and time use together. Identify whether you lost time because you did not know a method, reread instructions repeatedly or spent too long on one item."
        ]
      },
      {
        heading: "Use official sources for examination arrangements",
        paragraphs: [
          "Registration, schedules, eligibility requirements and result announcements can change. Check the official NGAT portal and follow the instructions for your examination session. Do not rely on an old social post or an unofficial page for final administrative details."
        ]
      }
    ],
    relatedLinks: [
      { label: "Practise NGAT / GAT on Ofijan", href: "/exams/gat", description: "Explore available verbal, quantitative and analytical reasoning practice." },
      { label: "Prepare for verbal reasoning", href: "/guides/ngat-verbal-reasoning-preparation", description: "Practise comprehension, inference, vocabulary and argument evaluation." },
      { label: "Prepare for quantitative reasoning", href: "/guides/ngat-quantitative-reasoning-preparation", description: "Review mathematical foundations and a structured problem-solving method." },
      { label: "Prepare for analytical reasoning", href: "/guides/ngat-analytical-reasoning-preparation", description: "Learn to organise rules, test conditions and draw valid conclusions." },
      { label: "Official NGAT portal", href: "https://ngat.ethernet.edu.et/", description: "Check official registration and examination announcements." },
      { label: "NGAT 2017 thematic areas (Ministry PDF)", href: "https://ngat.ethernet.edu.et/file/NGAT_2017_thematic_areas.pdf", description: "Read the historical programme and field-area reference; confirm current requirements through the official portal." }
    ]
  },

  {
    slug: "ngat-verbal-reasoning-preparation",
    published: "2026-12-23",
    updated: "2026-12-24",
    title: "NGAT Verbal Reasoning: Reading Comprehension, Vocabulary and Logic",
    metaTitle: "NGAT Verbal Reasoning Prep",
    description: "Prepare for NGAT verbal reasoning with practical methods for reading comprehension, inference, vocabulary, sentence completion and evaluating arguments.",
    category: "NGAT / GAT",
    readTime: "7 min read",
    intro: "Verbal reasoning tests how carefully you understand written information and how well your conclusions follow from it. Strong preparation is not just learning difficult words: it is practising accurate reading, recognising relationships between ideas and avoiding assumptions that a passage does not support.",
    sections: [
      {
        heading: "Read for the claim, evidence and purpose",
        paragraphs: [
          "For a comprehension passage, first identify its central claim. Then locate the reasons, examples or evidence the writer uses to support it. Ask what the author is trying to explain, compare, defend or question.",
          "Do not choose an answer only because it repeats a phrase from the passage. The best answer must address the question and be supported by the passage as a whole."
        ],
        bullets: [
          "Summarise the main point in one sentence after reading.",
          "Separate the writer's stated facts from opinions or interpretations.",
          "Notice contrast words such as however, although, whereas and therefore."
        ]
      },
      {
        heading: "Make inferences without adding assumptions",
        paragraphs: [
          "An inference is a conclusion supported by information in the text, even if it is not written word for word. It is not permission to use outside knowledge or personal opinion. Check that every part of your proposed conclusion follows from the passage.",
          "When two options seem plausible, prefer the one that requires fewer unstated assumptions and answers the exact question."
        ]
      },
      {
        heading: "Build vocabulary through context",
        paragraphs: [
          "When you meet an unfamiliar word, read the surrounding sentence and the paragraph before reaching for a dictionary. Look for examples, contrasts, definitions and the overall tone. Then check the meaning and write a short example of your own.",
          "Study words in families and relationships: synonyms, antonyms, roots, prefixes and suffixes. This helps you recognise meaning in unfamiliar contexts instead of memorising isolated lists."
        ]
      },
      {
        heading: "Approach analogies and sentence completion systematically",
        paragraphs: [
          "For an analogy, describe the relationship between the first pair before looking at the options. The relationship might be function, cause and effect, part and whole, category, degree or sequence. Test the same relationship in each candidate pair.",
          "For sentence completion, predict the sentence's meaning and tone first. Pay attention to connecting words and whether the missing word must agree with a positive, negative or contrasting idea."
        ]
      },
      {
        heading: "Evaluate arguments rather than reacting to opinions",
        paragraphs: [
          "Identify the conclusion an argument wants you to accept and the reasons offered in support. A strong answer distinguishes evidence from an assumption and checks whether the evidence is relevant to the conclusion.",
          "Be cautious with options that use extreme wording such as always, never or only unless the passage clearly supports that level of certainty."
        ]
      },
      {
        heading: "Use a repeatable practice routine",
        paragraphs: [
          "Start with short untimed sets so you can explain why each answer is supported. Record the question type and the reason for each mistake: missed detail, unsupported inference, vocabulary gap, misunderstood relationship or rushed reading.",
          "As accuracy improves, add timed sets. Review incorrect and guessed answers after each session; a correct guess can still reveal a gap in understanding. Use Ofijan's available NGAT verbal practice to apply these methods, and follow official instructions for current examination arrangements."
        ]
      },
      {
        heading: "Verbal reasoning fundamentals: meaning, evidence and relationships",
        paragraphs: [
          "Start with the meaning of the whole sentence or passage before focusing on individual words. Identify the subject, the main claim and the relationship between ideas. Words such as although, because, therefore, unless and however often signal whether an idea gives a reason, a result, a condition or a contrast.",
          "For vocabulary, use context before relying on memory. A nearby definition, example, contrast or cause may reveal how a word is being used. If two words look similar, check their meaning and tone in the sentence rather than choosing only because they are familiar.",
          "For arguments, separate the conclusion from the evidence. Ask whether the evidence actually supports the conclusion and whether the answer choice adds an assumption. A statement can sound reasonable in real life and still be unsupported by the passage."
        ],
        bullets: [
          "Main idea: what the passage is mostly communicating.",
          "Detail: information directly stated in the passage.",
          "Inference: a conclusion supported by the passage, but not necessarily stated word for word.",
          "Assumption: an unstated idea that an argument depends on.",
          "Best habit: point to the exact words or facts that support your answer."
        ]
      },
      {
        heading: "Original practice example: draw an inference from a passage",
        paragraphs: [
          "Practice passage (written for this guide): A university library extended its evening opening hours after students requested more study time. During the first month, evening visits increased. The library has not yet surveyed students about whether the longer hours improved their study outcomes.",
          "Question: Which conclusion is best supported by the passage? A) The longer opening hours improved every student's results. B) Students made greater use of the library in the evening after the change. C) The library will keep the longer hours permanently. D) Students no longer study during the day.",
          "Correct answer: B. The passage directly reports an increase in evening visits after the hours changed. It does not report exam results, a permanent policy decision or a decline in daytime study. Those claims go beyond the evidence.",
          "How to practise: underline the sentence that supports your choice, then explain why each tempting alternative adds information the passage never gives. This is an original learning example, not an official or past NGAT question."
        ],
        bullets: [
          "Skill tested: identifying a supported conclusion.",
          "Common trap: confusing a change that happened after another event with proof of a wider outcome."
        ]
      },
    ],
    relatedLinks: [
      { label: "Practise NGAT / GAT questions", href: "/exams/gat", description: "Try the verbal, quantitative and analytical reasoning practice currently available on Ofijan." },
      { label: "Read the complete NGAT preparation guide", href: "/guides/ngat-gat-verbal-quantitative-analytical-preparation", description: "Build a balanced plan across all three reasoning areas." },
      { label: "Official NGAT portal", href: "https://ngat.ethernet.edu.et/", description: "Check official registration and examination announcements." }
    ]
  },
  {
    slug: "ngat-quantitative-reasoning-preparation",
    published: "2026-12-23",
    updated: "2026-12-24",
    title: "NGAT Quantitative Reasoning: Maths Topics and Problem-Solving Strategy",
    metaTitle: "NGAT Quantitative Reasoning Prep",
    description: "Prepare for NGAT quantitative reasoning with a structured approach to arithmetic, percentages, ratios, algebra, geometry, statistics and data interpretation.",
    category: "NGAT / GAT",
    readTime: "8 min read",
    intro: "Quantitative reasoning rewards clear problem-solving more than memorising long lists of formulas. Build fluency with core mathematical ideas, translate word problems into manageable steps, and check whether your answer makes sense before moving on.",
    sections: [
      {
        heading: "Strengthen arithmetic foundations",
        paragraphs: [
          "Be comfortable with fractions, decimals, order of operations, factors, multiples, estimation and basic number properties. These ideas appear inside more complex problems, so weaknesses in arithmetic can slow down otherwise straightforward questions.",
          "Practise converting between fractions, decimals and percentages. Estimate the size of an answer before calculating when possible; estimation helps you notice misplaced decimal points and unreasonable results."
        ]
      },
      {
        heading: "Work confidently with ratios, rates and percentages",
        paragraphs: [
          "A ratio compares quantities, while a rate compares quantities measured in different units. Write down what each number represents before choosing an operation. Keep units visible throughout the calculation.",
          "For percentage change, identify the original value before calculating the increase or decrease. A change from one value to another is measured against the original value, not the final value."
        ],
        bullets: [
          "Translate 'per', 'for every' and 'out of' into a relationship between quantities.",
          "Use a proportion when two ratios describe the same relationship.",
          "Check whether a percentage is a share of a whole, a change, or a comparison."
        ]
      },
      {
        heading: "Translate algebra and word problems into equations",
        paragraphs: [
          "Define the unknown before writing an equation. Translate each condition into a mathematical relationship, solve one step at a time and substitute the result back into the original condition.",
          "If a word problem describes a sequence of events, distinguish the starting amount, the change and the final amount. Many errors come from using the correct operation on the wrong quantity."
        ]
      },
      {
        heading: "Review geometry and measurement carefully",
        paragraphs: [
          "Revise the properties and formulas that appear in your own practice materials, including perimeter, area, volume, angles and common geometric relationships. Draw a labelled sketch when a problem describes a shape or spatial relationship.",
          "Check units before using a formula. Area, length and volume use different units, and a correct numerical calculation can still be wrong if the units do not match what the question asks."
        ]
      },
      {
        heading: "Interpret tables, charts and basic statistics",
        paragraphs: [
          "Read the title, labels, units and scale before comparing values in a table or chart. Check whether the question asks for an exact value, a difference, a ratio, a percentage or a trend.",
          "For averages and other summary measures, identify which values are included and whether the question asks for a mean, median, mode or range. Do not assume that a chart begins at zero unless its scale shows that it does."
        ]
      },
      {
        heading: "Use a disciplined solving and review process",
        paragraphs: [
          "For each problem, identify what is being asked, list the relevant information, choose a method, calculate and check the result against the question. If the answer is far outside a sensible range, revisit the setup before repeating the arithmetic.",
          "Keep an error log that separates concept gaps from arithmetic slips, unit mistakes, misread conditions and time pressure. Practise weak types without a timer first, then use timed sets to improve pace. Available Ofijan practice can support this routine, but always check current exam arrangements through the official portal."
        ]
      },
      {
        heading: "Quantitative reasoning fundamentals: the essential toolkit",
        paragraphs: [
          "Build accuracy with whole-number operations, fractions, decimals, percentages, ratios, rates and estimation. Convert between forms when it makes a problem easier: for example, 0.2 = 20% = 1/5. Keep track of what each number represents and write units beside quantities.",
          "For a percentage of an amount, convert the percentage to a decimal and multiply by the amount. For percentage change, compare the difference with the original amount. For a ratio, simplify by dividing all parts by the same non-zero factor; for a rate, include the units being compared.",
          "In word problems, define the unknown and translate the information into an operation or equation. In data questions, read the chart title, axis labels, scale and units before calculating. Estimate the answer first when possible, then check whether the result is reasonable."
        ],
        bullets: [
          "Percentage of an amount = (percentage ÷ 100) × amount.",
          "Percentage change = (change ÷ original value) × 100%.",
          "Mean = sum of values ÷ number of values.",
          "Range = largest value − smallest value.",
          "Check units and the original quantity before finalising a calculation."
        ]
      },
      {
        heading: "Original worked example: calculate a percentage increase",
        paragraphs: [
          "Practice problem (written for this guide): A study group had 40 members in September and 50 members in October. What was the percentage increase in membership?",
          "Step 1: Find the increase: 50 − 40 = 10 members. Step 2: Divide the increase by the original value: 10 ÷ 40 = 0.25. Step 3: Convert to a percentage: 0.25 × 100 = 25%.",
          "Correct answer: 25%. The original value is 40, so the increase must be compared with 40—not with the final value of 50. A quick check is that 25% of 40 is 10, which matches the increase.",
          "Try a variation: If membership then rises from 50 to 60, the increase is 10 ÷ 50 = 20%, not 25%. The same numerical increase can represent a different percentage when the starting value changes. This is an original learning example, not an official or past NGAT question."
        ],
        bullets: [
          "Formula: percentage increase = (increase ÷ original value) × 100%.",
          "Common trap: dividing by the final value instead of the original value."
        ]
      },
    ],
    relatedLinks: [
      { label: "Practise NGAT / GAT questions", href: "/exams/gat", description: "Apply quantitative and other reasoning skills in available practice exams." },
      { label: "Read the complete NGAT preparation guide", href: "/guides/ngat-gat-verbal-quantitative-analytical-preparation", description: "Plan practice across verbal, quantitative and analytical reasoning." },
      { label: "Official NGAT portal", href: "https://ngat.ethernet.edu.et/", description: "Check official registration and examination announcements." }
    ]
  },
  {
    slug: "ngat-analytical-reasoning-preparation",
    published: "2026-12-23",
    updated: "2026-12-24",
    title: "NGAT Analytical Reasoning: Logic, Patterns and Deduction",
    metaTitle: "NGAT Analytical Reasoning Prep",
    description: "Learn a structured method for NGAT analytical reasoning questions involving conditions, logical relationships, patterns, ordering and valid conclusions.",
    category: "NGAT / GAT",
    readTime: "7 min read",
    intro: "Analytical reasoning becomes easier when you turn a complicated set of words into a small, organised model. The key is to track every condition, distinguish what must be true from what could be true, and reject answers that violate even one rule.",
    sections: [
      {
        heading: "Separate facts, rules and questions",
        paragraphs: [
          "Read the prompt once to understand the situation, then read it again to extract the rules. Write down the entities, positions, categories or events involved. Keep facts supplied by the question separate from assumptions you might be tempted to add.",
          "Before solving, identify exactly what is being asked: a necessary conclusion, a possible arrangement, an impossible option or a choice that satisfies all conditions."
        ]
      },
      {
        heading: "Represent ordering and grouping conditions",
        paragraphs: [
          "For sequencing problems, use labelled slots or a simple line. For grouping problems, draw groups and record membership restrictions. A small diagram often makes relationships easier to inspect than repeatedly rereading the paragraph.",
          "Translate words such as before, after, immediately next to, at least one, exactly one and cannot be together into explicit rules. These phrases do not all mean the same thing."
        ],
        bullets: [
          "Record fixed positions first.",
          "Mark items that must occur before or after another item.",
          "Keep 'may', 'must' and 'cannot' distinct.",
          "Check every candidate arrangement against every rule."
        ]
      },
      {
        heading: "Handle conditional statements carefully",
        paragraphs: [
          "A statement such as 'if A happens, B must happen' gives a one-way condition. It does not automatically mean that B can happen only when A happens. Avoid reversing a rule unless the prompt explicitly gives the reverse relationship.",
          "When a condition has several parts, write the trigger and its consequence separately. This helps you see which outcomes are required and which remain possible."
        ]
      },
      {
        heading: "Test patterns without guessing",
        paragraphs: [
          "For number, letter or visual patterns, compare the changes between consecutive items. Check common possibilities such as addition, subtraction, multiplication, alternating rules, position changes or repeated cycles.",
          "Prefer a rule that explains all the given items consistently. Do not select a complicated pattern merely because it can be made to fit one part of the sequence."
        ]
      },
      {
        heading: "Distinguish must be true from could be true",
        paragraphs: [
          "A conclusion must be true only if it follows in every arrangement allowed by the rules. A conclusion could be true if at least one valid arrangement supports it. These questions require different checks.",
          "For a 'must be true' question, try to disprove an option by finding a valid counterexample. For a 'could be true' question, try to construct one arrangement that satisfies all the rules."
        ]
      },
      {
        heading: "Use elimination and a review log",
        paragraphs: [
          "Eliminate an option as soon as it contradicts a stated rule, but do not stop checking the remaining options prematurely. A candidate that satisfies most rules is still invalid if it breaks one condition.",
          "After practice, classify mistakes as missed rule, reversed condition, invalid assumption, incomplete checking or poor diagram. Rework the same problem later and explain why the correct answer follows. Use untimed practice to build accuracy before adding timed sets. Ofijan's available NGAT practice can help you apply the method."
        ]
      },
      {
        heading: "Analytical reasoning fundamentals: rules, conditions and conclusions",
        paragraphs: [
          "Treat each sentence in a logic problem as a rule that must be respected. Translate ordering language into relationships: 'A before B' fixes relative order but does not mean A must be immediately before B. 'Immediately before' is stronger and means no item can sit between them.",
          "Read conditional statements in one direction unless the prompt explicitly gives both directions. 'If A, then B' means A requires B; it does not mean B requires A. Similarly, 'at least one' allows more than one, while 'exactly one' excludes both zero and two or more.",
          "When asked what must be true, test whether an option holds in every valid arrangement. When asked what could be true, find at least one arrangement that satisfies all the rules. When asked what cannot be true, show that the option conflicts with the rules in every possible arrangement."
        ],
        bullets: [
          "Must be true: true in every valid case.",
          "Could be true: true in at least one valid case.",
          "Cannot be true: impossible under the stated rules.",
          "Before / after: relative order, not necessarily adjacent.",
          "Immediately before / after: adjacent positions with no gap."
        ]
      },
      {
        heading: "Original practice example: solve an ordering problem",
        paragraphs: [
          "Practice problem (written for this guide): Three presentations—A, B and C—must be scheduled in slots 1, 2 and 3, with one presentation per slot. A must happen before C. B cannot be in slot 1. Which order is valid?",
          "Check the possibilities: B cannot be first, so A must be first. Since A must be before C, A cannot appear after C. With A first, B and C can occupy slots 2 and 3 in either order. Both A, B, C and A, C, B satisfy the two rules.",
          "Correct conclusion: A, B, C is a valid order, but it is not the only valid order; A, C, B is also valid. The rules do not say that B must be before C, so do not add that extra condition.",
          "How to practise: write the two rules separately, test each slot against them and distinguish 'a valid order' from 'the only possible order'. This is an original learning example, not an official or past NGAT question."
        ],
        bullets: [
          "Rule 1: A appears before C.",
          "Rule 2: B does not appear in slot 1.",
          "Common trap: assuming that one valid arrangement is the only arrangement."
        ]
      },
    ],
    relatedLinks: [
      { label: "Practise NGAT / GAT questions", href: "/exams/gat", description: "Apply analytical reasoning and other skills in available practice exams." },
      { label: "Read the complete NGAT preparation guide", href: "/guides/ngat-gat-verbal-quantitative-analytical-preparation", description: "Build a balanced preparation plan across the three reasoning areas." },
      { label: "Official NGAT portal", href: "https://ngat.ethernet.edu.et/", description: "Check official registration and examination announcements." }
    ]
  },
  {
    slug: "how-to-practise-exit-exam-questions-with-answers",
    published: "2026-12-22",
    updated: "2026-12-25",
    title: "How to Practise Ethiopian Exit Exam Questions with Answers",
    metaTitle: "Exit Exam Questions: How to Practise",
    description: "A practical method for using Exit Exam past and model questions, checking explanations, tracking weak topics and improving timed-test performance.",
    category: "Exit Exam",
    readTime: "6 min read",
    intro: "Past and model questions can help you test what you know, but simply reading an answer key is not enough. Use each question to identify a concept, practise recalling it and understand why the correct answer is supported.",
    sections: [
      {
        heading: "Choose questions that match your department",
        paragraphs: [
          "Begin with the department or programme that matches your degree. Questions from another programme may still help with a shared subject, but they should not be treated as a substitute for your own course coverage.",
          "When available, use your department blueprint to organise practice by course and topic. Check the source and academic year of a blueprint before relying on it."
        ]
      },
      {
        heading: "Attempt each question before checking the answer",
        paragraphs: [
          "Read the full question, identify what it is asking and choose an answer without looking at the explanation. If you are unsure, record your best attempt and mark the question for review.",
          "After answering, read the explanation and compare its reasoning with your own. Knowing the correct option is useful; understanding why it is correct is what helps you answer a new question on the same concept."
        ],
        bullets: ["Do not reveal the answer before making an attempt.", "Explain why the correct option fits the question.", "Check why the other options do not fit when the explanation provides enough information."]
      },
      {
        heading: "Turn wrong answers into revision tasks",
        paragraphs: [
          "Classify each mistake: missing knowledge, confusion between concepts, misreading, calculation error or time pressure. Then return to the relevant course material and write a short correction in your own words.",
          "Reattempt the question later without viewing the answer. If you still miss it, revise the underlying topic rather than memorising the option letter."
        ]
      },
      {
        heading: "Combine topic practice with timed mock exams",
        paragraphs: [
          "Topic-based practice is useful when learning or repairing a weak area. Timed mock exams help you practise pacing and concentration across a wider range of topics. Use topic practice while building understanding, then add timed attempts as your examination approaches.",
          "For a useful mock session, choose an exam set for your own department, set aside uninterrupted time, use timed test mode where it is offered and avoid checking answers during the attempt. Follow the time limit and instructions shown by the practice exam rather than assuming every set has the same length.",
          "After a timed attempt, review more than the total score. Check accuracy, unanswered questions and time spent on difficult items. Group mistakes by course or topic, revise the underlying concept and return later to another practice set. A practice score is a study signal, not a guarantee of the result in the national examination."
        ],
        bullets: [
          "Choose a department-matched past or model exam.",
          "Use timed mode when the exam offers it.",
          "Review incorrect and unanswered questions after finishing.",
          "Use the result to choose your next revision topics."
        ]
      },
      {
        heading: "Use question collections carefully",
        paragraphs: [
          "A past question, a model question and an official examination paper are not the same thing. Check how a resource is labelled and do not assume that a model question appeared in an official examination.",
          "Ofijan provides practice materials to support preparation. Availability and formats vary by department and exam. Check the relevant page for the materials currently offered; do not assume every question collection is a downloadable PDF."
        ]
      }
    ],
    relatedLinks: [
      { label: "Find Exit Exam questions by department", href: "/exams/exit-exam", description: "Choose your department and explore available past and model practice exams." },
      { label: "Use the department blueprint", href: "/blueprint", description: "Organise revision around the courses and topics shown in available blueprints." },
      { label: "Read the Exit Exam study plan", href: "/guides/ethiopian-exit-exam-study-plan", description: "Build a realistic weekly preparation routine." }
    ]
  },
  {
    slug: "find-and-save-exit-exam-blueprint-pdf",
    published: "2026-12-22",
    updated: "2026-12-23",
    title: "How to Find and Save an Ethiopian Exit Exam Blueprint as a PDF",
    metaTitle: "Find an Exit Exam Blueprint PDF",
    description: "Find your Ethiopian university Exit Exam department blueprint on Ofijan, check its academic year and source, and save the published blueprint as a PDF for revision.",
    category: "Exit Exam",
    readTime: "5 min read",
    intro: "Students often search for an Exit Exam blueprint PDF because they need a clear view of the courses, topics and question distribution for their department. Ofijan provides a searchable directory of departments with published blueprints. This guide explains how to find the right record, review its details and save it for offline revision.",
    sections: [
      {
        heading: "1. Open the blueprint directory",
        paragraphs: [
          "Start at Ofijan's Exit Exam blueprint directory. Use the department search field or browse the subject groups to find the programme that matches your degree. Open the department's own blueprint page rather than relying on a document for a similarly named programme.",
          "The directory lists departments for which Ofijan currently has a published, non-empty blueprint. If your department is not listed, that does not mean the department has no official blueprint; it means Ofijan does not currently show a public blueprint record for it."
        ]
      },
      {
        heading: "2. Confirm the department and academic year",
        paragraphs: [
          "Before saving a copy, check the department name and the academic-year label shown on the page. Where the record includes them, also review the blueprint title, publication date and compiling institution or author. These details help you judge whether the document matches the version your department expects you to use.",
          "Do not assume that the newest record displayed by a website is automatically the current official version for your examination. Confirm unclear or changed requirements with your department or university."
        ],
        bullets: [
          "Match the department or programme name to your degree.",
          "Check the academic year and any publication details shown.",
          "Review the listed courses and topics before planning your revision.",
          "Ask your department to confirm the applicable version if the source or date is unclear."
        ]
      },
      {
        heading: "3. Save the published blueprint as a PDF",
        paragraphs: [
          "On a published department blueprint page, use the Save as PDF button. The page prepares a printable version of the blueprint so you can keep a copy for study, print it or review it offline. The button is available only when a public blueprint is published for that department.",
          "After saving, open the PDF and check that the department name, academic year, course outline and any tables are readable. If the layout is cut off, return to the page and use your browser's print settings to choose a suitable paper size or orientation."
        ]
      },
      {
        heading: "4. Understand what the blueprint actually contains",
        paragraphs: [
          "Blueprint formats differ. Depending on the published record, you may see themes, courses, chapters, topics, learning outcomes, course weights or planned question counts. Ofijan displays these details when they are present in the underlying record; it does not fill in missing weights or question numbers.",
          "A course weight describes its share of the assessment where the blueprint states one. A planned item count indicates the number of questions assigned to that course where the record provides it. If a value is absent, do not estimate it from another department's blueprint."
        ]
      },
      {
        heading: "5. Turn the PDF into a practical revision checklist",
        paragraphs: [
          "Use the blueprint to organise your study rather than trying to predict the exact questions. Make a checklist of the courses and topics shown, mark your confidence in each area, and schedule revision and practice sessions. Give extra attention to topics you find difficult while still reviewing the rest of the listed coverage.",
          "After revising a topic, practise relevant questions for your department. Review explanations, record mistakes and return to the blueprint to choose the next area to study."
        ]
      },
      {
        heading: "6. Remember the difference between practice resources and official documents",
        paragraphs: [
          "Ofijan is an exam-preparation platform, not the Ministry of Education or your university. A blueprint displayed on Ofijan is a published study resource with the source information shown on its page when that information is available. For current examination rules, official requirements and confirmation that a version applies to your cohort, follow announcements from your university and the responsible public authority."
        ]
      }
    ],
    relatedLinks: [
      { label: "Find your department blueprint", href: "/blueprint", description: "Search the directory and open a published department blueprint." },
      { label: "Learn how to use a blueprint", href: "/guides/how-to-use-exit-exam-blueprint", description: "Turn course and topic information into a focused revision plan." },
      { label: "Practise Exit Exam questions", href: "/exams/exit-exam", description: "Find available past and model practice exams by department." }
    ]
  },
];

export function getSeoGuide(slug: string): SeoGuide | undefined {
  return SEO_GUIDES.find((guide) => guide.slug === slug);
}

/** "24 December 2026", the same on the server and in every browser. */
export function guideDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Official pages the guide relies on, kept apart from Ofijan's own pages. */
export function guideSources(guide: SeoGuide): SeoGuide["relatedLinks"] {
  return guide.relatedLinks.filter((link) => /^https?:/.test(link.href));
}
