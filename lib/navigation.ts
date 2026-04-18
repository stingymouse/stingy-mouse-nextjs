export type PrimaryNavItem = {
  name: string;
  href: string;
  icon: string;
  matchers: string[];
};

export type FooterSection = {
  title: string;
  links: Array<{
    label: string;
    href: string;
  }>;
};

export const primaryNav: PrimaryNavItem[] = [
  {
    name: "News",
    href: "/news-list",
    icon: "/assets/theme-mouse/nav/news.svg",
    matchers: ["/news-list", "/news-detail"],
  },
  {
    name: "Items",
    href: "/item-list",
    icon: "/assets/theme-mouse/nav/item.svg",
    matchers: ["/item-list", "/item-detail"],
  },
  {
    name: "Sites",
    href: "/site-list",
    icon: "/assets/theme-mouse/nav/site.svg",
    matchers: ["/site-list", "/site-detail"],
  },
  {
    name: "Brands",
    href: "/brand-list",
    icon: "/assets/theme-mouse/nav/brand.svg",
    matchers: ["/brand-list", "/brand-detail"],
  },
];

export const footerSections: FooterSection[] = [
  {
    title: "Use Cases",
    links: [
      { label: "Price Watch", href: "/watch" },
      { label: "Commodity Valuation", href: "/valuation" },
      { label: "Brand/Site Analytics", href: "/analytics" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Mission", href: "/mission" },
      { label: "About Us", href: "/about-us" },
    ],
  },
  {
    title: "Policy",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Use", href: "/terms" },
      { label: "Cookies Policy", href: "/cookies" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "FAQ", href: "/faq" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
];
