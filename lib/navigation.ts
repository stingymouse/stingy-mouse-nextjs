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

import { getCommonMessages } from "@/i18n/get-common-messages";
import type { SupportedLocale } from "@/i18n/locale";

export function getPrimaryNav(locale: SupportedLocale): PrimaryNavItem[] {
  return getCommonMessages(locale).nav.map((entry) => ({
    ...entry,
    matchers: [...entry.matchers],
  }));
}

export function getFooterSections(locale: SupportedLocale): FooterSection[] {
  return getCommonMessages(locale).footer.sections.map((section) => ({
    title: section.title,
    links: section.links.map((link) => ({ ...link })),
  }));
}
