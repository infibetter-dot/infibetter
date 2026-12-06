
import React from "react";

import compactDesign from "@/assets/hero/compact design.png";
import compactDesignDesktop from "@/assets/hero/compact design_desktop.png";

const PRODUCT_URL =
  "/products/infi-maggo-5-in-1-10000mah-power-bank";

const FONT_TEXT =
  '"SF Pro Text", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif';

const FONT_DISPLAY =
  '"SF Pro Display", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif';

const WHITE_TEXT_STYLE: React.CSSProperties = {
  color: "#FFFFFF",
  WebkitTextFillColor: "#FFFFFF",
  textShadow: "0 2px 8px rgba(0,0,0,0.65)",
};

const MagGoSection: React.FC = () => {
  return (
    <section
      aria-label="INFI MagGo 5-in-1 10000mAh Power Bank"
      className="relative left-1/2 my-0 w-screen max-w-none -translate-x-1/2 overflow-hidden bg-[#F5F5F7]"
    >
      {/* MOBILE BANNER */}
      <div className="relative aspect-[3/4] w-full overflow-hidden sm:hidden">
        <img
          src={compactDesign}
          alt="INFI MagGo 5-in-1 10000mAh Magnetic Power Bank"
          width={1086}
          height={1448}
          loading="lazy"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-0"
        />

        {/* DARK OVERLAY */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[42%] bg-gradient-to-b from-black/40 via-black/15 to-transparent" />

        {/* MOBILE CONTENT */}
        <div className="absolute inset-x-0 top-0 z-10 flex flex-col items-center px-4 pt-[5.5%] text-center">

          {/* BRAND */}
          <p
            className="!text-white text-[8px] font-medium uppercase tracking-[0.18em]"
            style={{
              fontFamily: FONT_TEXT,
              fontWeight: 500,
              ...WHITE_TEXT_STYLE,
            }}
          >
            INFIBETTER · MAGGO SERIES
          </p>

          {/* HEADLINE */}
          <h2
            className="!text-white mt-2 max-w-[330px] text-[clamp(1.5rem,6vw,1.9rem)] font-bold leading-[0.98] tracking-[-0.055em]"
            style={{
              fontFamily: FONT_DISPLAY,
              fontWeight: 700,
              ...WHITE_TEXT_STYLE,
            }}
          >
            Power More.
            <span
              className="!text-white block"
              style={{
                color: "#FFFFFF",
                WebkitTextFillColor: "#FFFFFF",
              }}
            >
              Carry Less.
            </span>
          </h2>

          {/* SUBTITLE */}
          <p
            className="!text-white mt-2 max-w-[290px] text-[10px] font-normal leading-[1.45]"
            style={{
              fontFamily: FONT_TEXT,
              fontWeight: 400,
              ...WHITE_TEXT_STYLE,
            }}
          >
            10,000mAh power. Wireless freedom.
            Everything you need, in one compact design.
          </p>

          {/* CTA */}
          <a
            href={PRODUCT_URL}
            className="mt-3 inline-flex min-h-9 items-center justify-center rounded-full bg-white px-5 py-2 text-[12px] font-medium text-[#0071E3] transition-colors duration-200 hover:bg-[#F5F5F7] active:bg-[#E5E5EA]"
            style={{
              fontFamily: FONT_TEXT,
              fontWeight: 500,
              color: "#0071E3",
              WebkitTextFillColor: "#0071E3",
            }}
          >
            Learn more
          </a>
        </div>
      </div>

      {/* DESKTOP BANNER */}
      <div className="relative hidden w-full overflow-hidden sm:block sm:aspect-[16/9] lg:aspect-[16/6.5] xl:aspect-[16/6]">
        <img
          src={compactDesignDesktop}
          alt="INFI MagGo 5-in-1 Magnetic Power Bank"
          loading="lazy"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* DARK OVERLAY */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/10 to-transparent" />

        {/* DESKTOP CONTENT */}
        <div className="absolute inset-x-0 top-0 z-10 flex justify-center px-8 pt-[3%] text-center">
          <div className="max-w-[650px]">

            {/* BRAND */}
            <p
              className="!text-white text-xs font-medium uppercase tracking-[0.2em]"
              style={{
                fontFamily: FONT_TEXT,
                fontWeight: 500,
                ...WHITE_TEXT_STYLE,
              }}
            >
              INFIBETTER · MAGGO SERIES
            </p>

            {/* HEADLINE */}
            <h2
              className="!text-white mt-3 text-[clamp(2.2rem,4vw,3.8rem)] font-bold leading-[1] tracking-[-0.055em]"
              style={{
                fontFamily: FONT_DISPLAY,
                fontWeight: 700,
                ...WHITE_TEXT_STYLE,
              }}
            >
              Power More.
              <span
                className="!text-white block"
                style={{
                  color: "#FFFFFF",
                  WebkitTextFillColor: "#FFFFFF",
                }}
              >
                Carry Less.
              </span>
            </h2>

            {/* SUBTITLE */}
            <p
              className="!text-white mt-3 text-sm font-normal"
              style={{
                fontFamily: FONT_TEXT,
                fontWeight: 400,
                ...WHITE_TEXT_STYLE,
              }}
            >
              10,000mAh power. Wireless freedom. Everything in one.
            </p>

            {/* CTA */}
            <a
              href={PRODUCT_URL}
              className="mt-5 inline-flex min-h-9 items-center justify-center rounded-full bg-white px-5 py-2 text-[12px] font-medium transition-colors duration-200 hover:bg-[#F5F5F7] active:bg-[#E5E5EA]"
              style={{
                fontFamily: FONT_TEXT,
                fontWeight: 500,
                color: "#0071E3",
                WebkitTextFillColor: "#0071E3",
              }}
            >
              Learn more
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MagGoSection;
