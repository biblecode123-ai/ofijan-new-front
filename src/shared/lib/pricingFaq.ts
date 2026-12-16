/**
 * Pricing page FAQs. A plain module (not a client component file) so the
 * server page can emit FAQ structured data from the same text the page shows.
 */
export const PRICING_FAQ_ITEMS = [
  {
    question: "What do I get before upgrading?",
    answer:
      "Every new account starts on the free tier with access to a limited number of exams per day across all categories, study mode, and basic progress tracking. Gaming mode, detailed explanations, and unlimited access are reserved for Premium users.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "We accept payment through Telebirr, CBE Birr, and bank transfers. After selecting the Premium plan, you'll be guided through the payment process with your preferred method.",
  },
  {
    question: "Can I cancel my subscription?",
    answer:
      "Yes! Your Premium subscription is billed yearly. You can cancel at any time, and you'll continue to have access until your current billing period ends.",
  },
  {
    question: "Can I get a refund?",
    answer:
      "No. Premium payments are not refundable, so please check the plan before you pay.",
  },
  {
    question: "How much does Premium cost?",
    answer:
      "The Premium price is shown on the plan card above, in Ethiopian birr, together with how long the plan lasts.",
  },
  {
    question: "What happens when my subscription expires?",
    answer:
      "When your Premium subscription expires, your account will revert to the Free plan. All your progress, scores, and history will be preserved — you just won't have access to Premium-only features until you renew.",
  },
] as const;
