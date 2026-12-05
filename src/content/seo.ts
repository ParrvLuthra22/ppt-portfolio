import { contact, profile } from "./profile";
import { drishti, upsosh, vantage, vesper } from "./projects";

/** What search engines and link previews show for the home page. */
export const seo = {
  title: `${profile.name} — ${profile.title}`,
  description: `${profile.headline} ${profile.year} ${profile.education}; ${profile.currentRole}. Projects include ${[drishti, vantage, vesper, upsosh].map((p) => p.title).join(", ")}.`,
  /** The monogram on the favicon and the home screen icon. */
  monogram: profile.name
    .split(" ")
    .map((w) => w[0])
    .join(""),
} as const;

/** schema.org Person, for search engines: who this is and where else to find them. */
export const personSchema = (url: string) => ({
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.title,
  description: profile.headline,
  url,
  email: `mailto:${contact.email}`,
  address: { "@type": "PostalAddress", addressLocality: profile.location, addressCountry: profile.country },
  alumniOf: { "@type": "CollegeOrUniversity", name: profile.school },
  // LinkedIn and GitHub
  sameAs: contact.links.filter((l) => l.href.startsWith("https://")).map((l) => l.href),
});
