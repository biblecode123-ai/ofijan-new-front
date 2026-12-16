/**
 * Ofijan's leadership, as confirmed by the company. Bios describe only roles
 * and responsibilities; add qualifications or history only once verified.
 */
export interface TeamMember {
  name: string;
  role: string;
  designation: string;
  bio: string;
  linkedin: string;
  initials: string;
  /** Path under /public. Million's original has a studio watermark, so the page uses a crop without it. */
  photo: string;
}

export const teamMembers: TeamMember[] = [
  {
    name: 'Million Sime',
    role: 'Chief Executive Officer (CEO)',
    designation: 'Full-Stack Developer',
    bio: "Leads Ofijan's overall direction, strategic planning and business development, and contributes to software engineering and product development as a full-stack developer.",
    linkedin: 'https://www.linkedin.com/in/million-sime-a84978185/',
    initials: 'MS',
    photo: '/images/team/million-sime-portrait.jpg',
  },
  {
    name: 'Tadele Shimelis',
    role: 'Chief Technical Officer (CTO)',
    designation: 'Full-Stack Developer',
    bio: "Leads Ofijan's technical direction, from technology decisions to software development and product improvement, as a full-stack developer.",
    linkedin: 'https://www.linkedin.com/in/tadele-shimelis-913a21364/',
    initials: 'TS',
    photo: '/images/team/tadele-shimelis.jpg',
  },
  {
    name: 'Kebede Guta',
    role: 'Marketing Manager',
    designation: 'Full-Stack Developer',
    bio: "Leads Ofijan's marketing, brand and audience engagement, and contributes to software engineering and product development as a full-stack developer.",
    linkedin: 'https://www.linkedin.com/in/kebede-guta-277027212/',
    initials: 'KG',
    photo: '/images/team/kebede-guta.jpg',
  },
];
