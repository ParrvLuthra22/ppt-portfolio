import type { Contact } from "./types";

/* Copied exactly from the legacy intro and closing scenes. */

export const contact = {
  email: "parrvcodes@gmail.com",
  links: [
    { label: "parrvcodes@gmail.com", href: "mailto:parrvcodes@gmail.com", ariaLabel: "Email parrvcodes@gmail.com" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/parrv-luthra-73372b322", ariaLabel: "LinkedIn profile" },
    { label: "github.com/ParrvLuthra22", href: "https://github.com/ParrvLuthra22", ariaLabel: "GitHub profile: github.com/ParrvLuthra22" },
  ],
  availability: "Open to applied AI roles and remote internships",
} as const satisfies Contact;

export const profile = {
  name: "Parrv Luthra",
  /** Short professional title, for the page title and structured data. */
  title: "Applied AI engineer",
  headline: "Applied AI engineer. I build systems that see, reason and act.",
  year: "Third-year",
  education: "B.Tech in AI, Newton School of Technology",
  school: "Newton School of Technology",
  // TODO(parrv): expected graduation year, if you want it shown.
  currentRole: "Co-founder and CTO, upSosh",
  location: "Delhi NCR",
  country: "IN",
  stats: {
    projects: 52,
    projectsInWords: "Fifty-two",
    hackathons: 12,
    hackathonResults: {
      every: "Top ten in every one",
      innowave: "Top five at Innowave, IIT Roorkee",
      codeGenesis: "finalist at Code Genesis",
    },
  },
  motto: { line: "Sirf kaam hai.", translation: "Only the work matters." },
  github: { label: "github.com/ParrvLuthra22", href: "https://github.com/ParrvLuthra22" },
  contact,
} as const;
