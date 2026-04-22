"use client";

import { Button } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faFacebookSquare,
  faInstagram,
  faTwitter,
} from "@fortawesome/free-brands-svg-icons";
import Image from "next/image";
import Link from "next/link";

import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getFooterSections } from "@/lib/navigation";

const socialIcons = [faFacebookSquare, faInstagram, faTwitter];

export default function GlobalFooter() {
  const { locale } = useLocale();
  const messages = getCommonMessages(locale);
  const footerSections = getFooterSections(locale);

  return (
    <footer className="relative overflow-hidden border-t border-[#d8eeee] bg-[linear-gradient(90deg,#00b3b3_45%,#16c4c4_100%)] text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <Image
          src="/assets/theme-mouse/logo.svg"
          alt=""
          width={512}
          height={512}
          className="absolute -top-24 right-24 w-80 opacity-10"
        />
      </div>
      <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-5 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {footerSections.map((section) => (
            <section
              key={section.title}
              className="border border-white/10 bg-white/5 px-4 py-5"
              style={{ color: "#ffffff" }}
            >
              <h3
                className="text-sm font-semibold uppercase tracking-[0.2em]"
                style={{ color: "#ffffff" }}
              >
                {section.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-3 text-sm">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group inline-block"
                      style={{ color: "#ffffff", opacity: 1 }}
                    >
                      <span className="relative inline-block pb-1 transition-colors duration-300 group-hover:text-white/85">
                        {link.label}
                        <span
                          aria-hidden="true"
                          style={{ height: "3px" }}
                          className="absolute bottom-0 left-0 w-full bg-[#d8fbf8]/70 transition-transform duration-300 ease-out origin-right scale-x-0 group-hover:origin-left group-hover:scale-x-100"
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="flex flex-col gap-4 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 text-white/80">
            {socialIcons.map((icon, index) => (
              <Button
                key={index}
                type="text"
                size="large"
                className="!inline-flex !h-10 !w-10 !items-center !justify-center !border !border-white/20 !bg-white/10 !text-white/80 hover:!border-white/30 hover:!bg-white/15 hover:!text-white"
              >
                <FontAwesomeIcon icon={icon} className="text-base" />
              </Button>
            ))}
          </div>
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.9)" }}>
            {messages.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
