export type Testimonial = {
  id: string;
  /** Shown verbatim, exactly as the customer approved it. */
  quote: string;
  name: string;
  /** Job title, shown before the company in the caption. */
  role?: string;
  company: string;
  /** Company logo under public/, shown in the caption. */
  logo?: string;
  /** A square monogram instead of a wordmark: drawn taller so it stays legible. */
  logoMark?: boolean;
  /** A shorter approved excerpt for tight spaces. */
  shortQuote?: string;
  /** A case study or the customer's own page. */
  href?: string;
};

export const testimonials: Testimonial[] = [
  {
    id: "felicia-westerlund",
    quote:
      "I use iShortn across my businesses for branded short links and QR codes, including the registration system I developed for SkinChX's onsite skin cancer screenings and remote community registrations. Using our own branded domains, reusable QR code templates and shared team workspace allows us to maintain consistent branding, simplify registration and manage links across different projects. I also use the platform to manage referral links while keeping tracking codes intact and presenting clean, professional branded URLs.",
    name: "Felicia Westerlund",
    company: "White Heart Group LLC",
  },
  {
    id: "chris-lastra-airo",
    quote:
      "iShortn is integral to our weekly reporting. It shows us which campaigns turn eyeballs into clicks and which don't, and it has saved us thousands of dollars. There's no more debate with stakeholders about what works, and we can hold partners to their promised numbers with a verifiable source of truth. I'd recommend it to any marketing team that wants real data behind its strategy instead of guesswork.",
    name: "Chris Lastra",
    role: "Marketing Manager",
    company: "AIRO",
    logo: "/images/customers/airo.svg",
    href: "/customers/airo",
    shortQuote:
      "It shows us which campaigns turn eyeballs into clicks, and it has saved us thousands of dollars.",
  },
  {
    id: "jen-waterbury-acec-ny",
    quote:
      "iShortn has been an excellent tool for us at ACEC New York, and makes shortening links and creating QR codes an easy process. The Pro Plan is affordable for small organizations and unlocked historical data that competitors keep behind steep paywalls.",
    name: "Jen Waterbury",
    role: "Communications Manager",
    company: "ACEC New York",
    logo: "/images/customers/acec-new-york.png",
    href: "/customers/acec-new-york",
    shortQuote:
      "The Pro Plan is affordable for small organizations and unlocked historical data that competitors keep behind steep paywalls.",
  },
  {
    id: "jade-critchfield-critchfield-communications",
    quote:
      "As a one-person agency working mostly with nonprofits, I needed trackable links at a price our budgets could handle. Putting iShortn links and QR codes on brochures and third-party newsletter ads shows my clients whether they worked. That data is now central to how we plan our print and digital advertising each year.",
    name: "Jade Critchfield",
    role: "Owner",
    company: "Critchfield Communications",
    logo: "/images/customers/critchfield-communications.png",
    logoMark: true,
    href: "/customers/critchfield-communications",
    shortQuote:
      "Putting iShortn links and QR codes on brochures and third-party newsletter ads shows my clients whether they worked.",
  },
];
