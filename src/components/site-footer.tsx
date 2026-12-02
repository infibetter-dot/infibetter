import { Instagram, Facebook, ChevronDown, Check, Heart } from "lucide-react";
import allCardHome from "@/assets/hero/all_cardhome.png";

import { useEffect, useRef, useState, type ReactNode } from "react";

import {

  CURRENCIES,

  getCurrency,

  setCurrency as updateCurrency,

  subscribeToCurrencyChange,

  type CurrencyCode,

} from "@/lib/currency-system";

// Inline currency flags. Keeping the flags as React SVGs avoids broken/blank
// <img> placeholders and does not depend on an external CDN or data-image URL.
function CurrencyFlag({ code }: { code: CurrencyCode }) {
  const common = {
    className: "h-[14px] w-[21px] shrink-0 rounded-[2px] object-cover",
    viewBox: "0 0 24 16",
    role: "img" as const,
    "aria-hidden": true,
  };

  switch (code) {
    case "VND":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#da251d" />
          <path fill="#ff0" d="m12 2.7 1.05 3.25h3.42l-2.77 2.01 1.06 3.25L12 9.2l-2.76 2.01 1.06-3.25-2.77-2.01h3.42z" />
        </svg>
      );
    case "USD":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#fff" />
          <path fill="#b22234" d="M0 0h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24V16H0z" />
          <rect width="10.5" height="8.62" fill="#3c3b6e" />
          <g fill="#fff">
            <circle cx="1.4" cy="1.3" r=".35" /><circle cx="3.5" cy="1.3" r=".35" /><circle cx="5.6" cy="1.3" r=".35" /><circle cx="7.7" cy="1.3" r=".35" /><circle cx="9.8" cy="1.3" r=".35" />
            <circle cx="2.45" cy="2.55" r=".35" /><circle cx="4.55" cy="2.55" r=".35" /><circle cx="6.65" cy="2.55" r=".35" /><circle cx="8.75" cy="2.55" r=".35" />
            <circle cx="1.4" cy="3.8" r=".35" /><circle cx="3.5" cy="3.8" r=".35" /><circle cx="5.6" cy="3.8" r=".35" /><circle cx="7.7" cy="3.8" r=".35" /><circle cx="9.8" cy="3.8" r=".35" />
            <circle cx="2.45" cy="5.05" r=".35" /><circle cx="4.55" cy="5.05" r=".35" /><circle cx="6.65" cy="5.05" r=".35" /><circle cx="8.75" cy="5.05" r=".35" />
            <circle cx="1.4" cy="6.3" r=".35" /><circle cx="3.5" cy="6.3" r=".35" /><circle cx="5.6" cy="6.3" r=".35" /><circle cx="7.7" cy="6.3" r=".35" /><circle cx="9.8" cy="6.3" r=".35" />
            <circle cx="2.45" cy="7.55" r=".35" /><circle cx="4.55" cy="7.55" r=".35" /><circle cx="6.65" cy="7.55" r=".35" /><circle cx="8.75" cy="7.55" r=".35" />
          </g>
        </svg>
      );
    case "CAD":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#fff" /><rect width="6" height="16" fill="#d52b1e" /><rect x="18" width="6" height="16" fill="#d52b1e" />
          <path fill="#d52b1e" d="m12 2 1 3h2l-1.4 1.2.5 2.1L12 7.2 9.9 8.3l.5-2.1L9 5h2z" />
        </svg>
      );
    case "AUD":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#012169" />
          <path stroke="#fff" strokeWidth="3" d="M0 0 12 8 0 16M24 0 12 8l12 8M12 0v16M0 8h24" />
          <path stroke="#c8102e" strokeWidth="1.5" d="M0 0 12 8 0 16M24 0 12 8l12 8M12 0v16M0 8h24" />
          <path fill="#fff" d="m17 5 .5 1.7h1.8l-1.45 1.05.55 1.7L17 8.4l-1.4 1.05.55-1.7-1.45-1.05h1.8z" />
        </svg>
      );
    case "EUR":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#003399" />
          <g fill="#ffcc00">
            <circle cx="12" cy="2.6" r=".65" /><circle cx="16.7" cy="4" r=".65" /><circle cx="19.4" cy="8" r=".65" /><circle cx="16.7" cy="12" r=".65" /><circle cx="12" cy="13.4" r=".65" /><circle cx="7.3" cy="12" r=".65" /><circle cx="4.6" cy="8" r=".65" /><circle cx="7.3" cy="4" r=".65" />
          </g>
        </svg>
      );
    case "GBP":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#012169" />
          <path stroke="#fff" strokeWidth="4" d="M0 0 24 16M24 0 0 16" /><path stroke="#c8102e" strokeWidth="2" d="M0 0 24 16M24 0 0 16" />
          <path stroke="#fff" strokeWidth="5" d="M12 0v16M0 8h24" /><path stroke="#c8102e" strokeWidth="3" d="M12 0v16M0 8h24" />
        </svg>
      );
    case "SGD":
      return (
        <svg {...common}>
          <rect width="24" height="8" fill="#ed2939" /><rect y="8" width="24" height="8" fill="#fff" />
          <circle cx="6" cy="4" r="2.2" fill="#fff" /><circle cx="6.7" cy="4" r="1.8" fill="#ed2939" />
          <g fill="#fff"><circle cx="9.5" cy="2" r=".35" /><circle cx="10.5" cy="2.7" r=".35" /><circle cx="10.9" cy="4" r=".35" /><circle cx="10.5" cy="5.3" r=".35" /><circle cx="9.5" cy="6" r=".35" /></g>
        </svg>
      );
    default:
      return null;
  }
}

export function SiteFooter() {

  const [openSection, setOpenSection] = useState<string | null>(null);

  const [currencyOpen, setCurrencyOpen] = useState(false);

  const [currency, setCurrency] = useState<CurrencyCode>(getCurrency());

  const currencyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {

    setCurrency(getCurrency());

    return subscribeToCurrencyChange((code) => {

      setCurrency(code);

    });

  }, []);

  useEffect(() => {

    const handleOutsideClick = (event: MouseEvent) => {

      if (

        currencyRef.current &&

        !currencyRef.current.contains(event.target as Node)

      ) {

        setCurrencyOpen(false);

      }

    };

    const handleEscape = (event: KeyboardEvent) => {

      if (event.key === "Escape") {

        setCurrencyOpen(false);

      }

    };

    document.addEventListener("mousedown", handleOutsideClick);

    document.addEventListener("keydown", handleEscape);

    return () => {

      document.removeEventListener("mousedown", handleOutsideClick);

      document.removeEventListener("keydown", handleEscape);

    };

  }, []);

  const selectedCurrency = CURRENCIES[currency];

  const selectCurrency = (code: string) => {

    if (!(code in CURRENCIES)) return;

    updateCurrency(code as CurrencyCode);

    setCurrencyOpen(false);

  };

  // Keep these footer links aligned with the actual Collections mega menu in the header.
  // Category slugs match the /shop?category=... filters used by the shop page.
  const productsLinks = [
    { label: "Case", href: "/shop?category=iphone-cases" },
    { label: "Wireless Charging", href: "/shop?category=wireless-charging" },
    { label: "Power Banks", href: "/shop?category=power-banks" },
    { label: "Travel Power", href: "/shop?category=travel-power" },
    { label: "Shop All Products", href: "/shop" },
  ];

  const supportLinks = [
    { label: "FAQs", href: "/faqs" },
    { label: "Contact Us", href: "/contact" },
    { label: "Order & Payment", href: "/order-payment" },
    { label: "Shipping & Returns", href: "/shipping" },
    { label: "Warranty", href: "/warranty" },
  ];

  const policyLinks = [
    { label: "Terms of Service", href: "/terms-of-service" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Refund Policy", href: "/refund-policy" },
    { label: "Shipping Policy", href: "/shipping" },
    { label: "Legal Notice", href: "/legal-notice" },
    { label: "Cancellations", href: "/cancellations" },
  ];

  const toggleSection = (section: string) => {

    setOpenSection((current) => (current === section ? null : section));

  };

  return (
    <>

    <footer

      className="

        relative

        mt-10

        overflow-hidden

        border-t

        border-[#333333]

        bg-[#000000]

        sm:mt-14

      "

    >

      {/* SUBTLE TECH BACKGROUND */}

      <div

        className="

          pointer-events-none

          absolute

          inset-0

          opacity-[0.15]

        "

        aria-hidden="true"

      >

        <svg

          className="h-full w-full"

          viewBox="0 0 1440 700"

          preserveAspectRatio="none"

        >

          <defs>

            <pattern

              id="footer-grid"

              width="180"

              height="180"

              patternUnits="userSpaceOnUse"

            >

              {/* Wave signal */}

              <path

                d="M0 72 C22 36 42 36 64 72 S106 108 128 72 S158 42 180 72"

                fill="none"

                stroke="#AEBBCB"

                strokeWidth="1"

              />

              <path

                d="M0 92 C22 56 42 56 64 92 S106 128 128 92 S158 62 180 92"

                fill="none"

                stroke="#AEBBCB"

                strokeWidth="1"

              />

              {/* Tech rings */}

              <circle

                cx="90"

                cy="90"

                r="24"

                fill="none"

                stroke="#AEBBCB"

                strokeWidth="1"

              />

              <circle

                cx="90"

                cy="90"

                r="10"

                fill="none"

                stroke="#AEBBCB"

                strokeWidth="1"

              />

              {/* Connection nodes */}

              <circle cx="20" cy="28" r="2" fill="#AEBBCB" />

              <circle cx="160" cy="28" r="2" fill="#AEBBCB" />

              <circle cx="20" cy="152" r="2" fill="#AEBBCB" />

              <circle cx="160" cy="152" r="2" fill="#AEBBCB" />

              <path

                d="M20 28 L55 28 L70 43"

                fill="none"

                stroke="#AEBBCB"

                strokeWidth="1"

              />

              <path

                d="M160 152 L125 152 L110 137"

                fill="none"

                stroke="#AEBBCB"

                strokeWidth="1"

              />

              {/* Small grid accents */}

              <path

                d="M0 150 H35 M145 30 H180"

                fill="none"

                stroke="#AEBBCB"

                strokeWidth="1"

              />

            </pattern>

          </defs>

          <rect width="100%" height="100%" fill="url(#footer-grid)" />

        </svg>

      </div>

      <div className="relative">

        {/* MAIN FOOTER */}

        <div

          className="

            mx-auto

            w-full

            max-w-[1320px]

            px-4

            pb-4

            pt-6

            sm:px-5

            sm:pb-8

            sm:pt-8

            lg:px-8

            lg:pt-10

          "

        >

          <div className="grid gap-7 lg:grid-cols-[1.5fr_0.72fr_0.82fr_0.9fr] lg:gap-12">

            {/* BRAND + NEWSLETTER */}

            <div className="w-full max-w-[470px]">

              <div className="text-[24px] font-bold tracking-[-0.04em] text-[#F9FAFB] sm:text-[25px]">

                INFIBETTER

              </div>

              <h2

                className="

                  mt-2

                  text-[29px]

                  font-semibold

                  leading-[1.05]

                  tracking-[-0.035em]

                  text-[#F9FAFB]

                  sm:mt-3

                  sm:text-[30px]

                "

              >

                Charge smarter.

                <br />

                Stay connected.

              </h2>

              <p

                className="

                  mt-2

                  max-w-[420px]

                  text-[14px]

                  leading-5

                  text-[#C4C9D1]

                  sm:mt-3

                  sm:text-[13px]

                  sm:leading-5

                "

              >

                Get first access to new releases, useful tech, and private

                offers. No clutter — only what matters.

              </p>

              <form

                onSubmit={(event) => {

                  event.preventDefault();

                }}

                className="

                  mt-5

                  flex

                  h-[48px]

                  max-w-[420px]

                  overflow-hidden

                  rounded-[11px]

                  border

                  border-[#444444]

                  bg-white

                  shadow-[0_2px_8px_rgba(15,23,42,0.04)]

                "

              >

                <input

                  type="email"

                  placeholder="Email address"

                  aria-label="Email address"

                  className="

                    min-w-0

                    flex-1

                    bg-transparent

                    px-4

                    text-[16px]

                    text-[#F9FAFB]

                    outline-none

                    placeholder:text-[#AEB4BE]

                  "

                />

                <button

                  type="submit"

                  className="

                    flex

                    m-1

                    w-[42px]

                    shrink-0

                    rounded-[8px]

                    items-center

                    justify-center

                    bg-[#262626]

                    text-[11px]

                    font-semibold

                    text-white

                    transition-colors

                    duration-200

                    hover:bg-[#0066E6]

                  "

                >

                  Join

                </button>

              </form>

              {/* MOBILE SOCIAL LINKS + SHOP CTA: directly below newsletter form */}
              <div className="mt-4 flex flex-col items-start gap-3 lg:hidden">
                <div className="flex items-center gap-3">
                  <SocialButton
                    href="#"
                    label="Facebook"
                    icon={<Facebook size={19} strokeWidth={1.8} />}
                  />
                  <SocialButton
                    href="#"
                    label="Instagram"
                    icon={<Instagram size={19} strokeWidth={1.8} />}
                  />
                  <SocialButton
                    href="#"
                    label="TikTok"
                    icon={
                      <img
                        src="https://cdn.simpleicons.org/tiktok/111827"
                        alt=""
                        aria-hidden="true"
                        className="h-[19px] w-[19px]"
                      />
                    }
                  />
                </div>
                <a
                  href="/shop"
                  className="inline-flex min-h-9 w-fit items-center gap-2 rounded-full bg-[#2929D9] px-4 py-2 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#2020B8]"
                >
                  <Heart size={14} strokeWidth={2} />
                  Follow on shop
                </a>
              </div>

              <p className="mt-2 text-[12px] leading-5 text-[#C4C9D1]">

                New releases · Useful tech · Private offers

              </p>

            </div>

            {/* DESKTOP NAV: PRODUCTS / SUPPORT / POLICY & TERMS */}
            <div className="hidden lg:block">
              <FooterColumn title="Products" links={productsLinks} />
            </div>
            <div className="hidden lg:block">
              <FooterColumn title="Support" links={supportLinks} />
            </div>
            <div className="hidden lg:block">
              <FooterColumn title="Policy & Terms" links={policyLinks} />
              <div className="mt-7">
                <h3 className="mb-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#F9FAFB]">
                  Contact Us
                </h3>
                <a
                  href="mailto:support@infibetter.com"
                  className="text-[12px] leading-5 text-[#C4C9D1] transition-colors hover:text-[#F9FAFB] sm:text-[13px]"
                >
                  support@infibetter.com
                </a>
              </div>
            </div>

            {/* MOBILE ACCORDION NAV */}
            <div className="border-t border-[#333333] lg:hidden">
              <FooterAccordion
                title="Products"
                links={productsLinks}
                open={openSection === "products"}
                onClick={() => toggleSection("products")}
              />
              <FooterAccordion
                title="Support"
                links={supportLinks}
                open={openSection === "support"}
                onClick={() => toggleSection("support")}
              />
              <FooterAccordion
                title="Policy & Terms"
                links={policyLinks}
                open={openSection === "policy"}
                onClick={() => toggleSection("policy")}
              />

              <section className="border-b border-[#333333] py-3">
                <h3 className="mb-2 text-[16px] font-semibold text-[#F9FAFB]">
                  Contact Us
                </h3>
                <p className="text-[14px] text-[#D1D5DB]">
                  Email:{" "}
                  <a
                    href="mailto:support@infibetter.com"
                    className="underline underline-offset-2 transition-colors hover:text-[#F9FAFB]"
                  >
                    support@infibetter.com
                  </a>
                </p>
              </section>
            </div>
          </div>

          {/* DESKTOP SOCIAL + PAYMENT */}
          <div className="mt-7 hidden w-full items-center justify-between gap-4 border-t border-[#333333] py-5 lg:flex">
            <div className="flex items-center gap-3">
              <SocialButton
                href="#"
                label="Facebook"
                icon={<Facebook size={18} strokeWidth={1.8} />}
              />
              <SocialButton
                href="#"
                label="Instagram"
                icon={<Instagram size={18} strokeWidth={1.8} />}
              />
              <SocialButton
                href="#"
                label="TikTok"
                icon={
                  <img
                    src="https://cdn.simpleicons.org/tiktok/111827"
                    alt=""
                    aria-hidden="true"
                    className="h-[18px] w-[18px]"
                  />
                }
              />
            </div>

            <img
              src={allCardHome}
              alt="Accepted payment methods"
              loading="lazy"
              className="h-auto w-[190px] object-contain"
            />
          </div>

          {/* MOBILE CURRENCY + PAYMENT */}
          <div className="mt-4 flex flex-col items-center gap-2 py-1 lg:hidden">
            <div ref={currencyRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={currencyOpen}
                onClick={() => setCurrencyOpen((value) => !value)}
                className="inline-flex min-h-8 min-w-[190px] items-center justify-center gap-1.5 rounded-md border border-[#444444] bg-white px-3 py-1.5 text-[13px] text-[#475569] shadow-sm"
              >
                <CurrencyFlag code={currency} />
                <span className="font-semibold text-[#111827]">
                  {currency === "VND"
                    ? "Vietnam (VND)"
                    : `${selectedCurrency.name} (${selectedCurrency.code})`}
                </span>
                <ChevronDown
                  size={12}
                  strokeWidth={1.5}
                  className={`transition-transform duration-200 ${
                    currencyOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {currencyOpen ? (
                <div
                  role="listbox"
                  aria-label="Select currency"
                  className="absolute bottom-[calc(100%+8px)] left-1/2 z-50 w-[245px] -translate-x-1/2 overflow-hidden rounded-xl border border-[#333333] bg-white p-1.5 shadow-[0_12px_35px_rgba(15,23,42,0.14)]"
                >
                  <div className="px-2.5 pb-1.5 pt-1">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#AEB4BE]">
                      Currency
                    </p>
                  </div>
                  {Object.values(CURRENCIES).map((option) => {
                    const selected = option.code === currency;
                    return (
                      <button
                        key={option.code}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => selectCurrency(option.code)}
                        className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                          selected
                            ? "bg-[#F3F7FC] text-[#111827]"
                            : "text-[#C4C9D1] hover:bg-[#000000] hover:text-[#F9FAFB]"
                        }`}
                      >
                        <span className="flex h-7 w-8 shrink-0 items-center justify-center rounded-md border border-[#333333] bg-white">
                          <CurrencyFlag code={option.code} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11px] font-semibold">
                            {option.code}
                          </span>
                          <span className="block truncate text-[10px] text-[#AEB4BE]">
                            {option.name}
                          </span>
                        </span>
                        {selected ? (
                          <Check
                            size={13}
                            strokeWidth={2}
                            className="shrink-0 text-[#0066E6]"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <img
              src={allCardHome}
              alt="Accepted payment methods"
              loading="lazy"
              className="h-auto w-[210px] max-w-full object-contain"
            />
          </div>

          {/* BOTTOM LEGAL LINKS */}
          <div className="mx-auto mt-3 w-full max-w-[1320px] px-4 pb-2 pt-1 text-center text-[12px] leading-5 text-[#D1D5DB] sm:px-5 lg:px-8">
            <p className="mb-1">
              © {new Date().getFullYear()} INFIBETTER. All rights reserved.
            </p>

            <nav
              aria-label="Footer legal links"
              className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0"
            >
              <a href="/refund-policy" className="transition hover:text-[#F9FAFB]">
                Refund policy
              </a>
              <a href="/privacy-policy" className="transition hover:text-[#F9FAFB]">
                Privacy policy
              </a>
              <a href="/terms-of-service" className="transition hover:text-[#F9FAFB]">
                Terms of service
              </a>
              <a href="/shipping" className="transition hover:text-[#F9FAFB]">
                Shipping policy
              </a>
            </nav>

            <a
              href="/contact"
              className="mt-0 inline-block font-medium text-[#D1D5DB] transition hover:text-[#F9FAFB]"
            >
              Contact information
            </a>
          </div>

      </div>

    </div>

    </footer>
</>

  );

}


function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <nav aria-label={title}>
      <h3 className="mb-4 text-[12px] font-bold uppercase tracking-[0.14em] text-[#F9FAFB]">
        {title}
      </h3>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={`${title}-${link.label}`}>
            <a
              href={link.href}
              className="text-[12px] leading-5 text-[#C4C9D1] transition-colors hover:text-[#F9FAFB] sm:text-[13px]"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function FooterAccordion({
  title,
  links,
  open,
  onClick,
}: {
  title: string;
  links: { label: string; href: string }[];
  open: boolean;
  onClick: () => void;
}) {
  return (
    <section className="border-b border-[#333333]">
      <button
        type="button"
        aria-expanded={open}
        onClick={onClick}
        className="flex min-h-12 w-full items-center justify-between text-left text-[16px] font-semibold text-[#F9FAFB]"
      >
        {title}
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-3 pb-4">
          {links.map((link) => (
            <li key={`${title}-${link.label}`}>
              <a
                href={link.href}
                className="text-[14px] text-[#D1D5DB] transition-colors hover:text-[#F9FAFB]"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function SocialButton({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: ReactNode;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#D1D5DB] transition-colors hover:bg-white hover:text-[#F9FAFB]"
    >
      {icon}
    </a>
  );
}
