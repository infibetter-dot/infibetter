
import React from "react";

import hubMobile from "@/assets/hero/110W_hub_mobile.png";
import hubDesktop from "@/assets/hero/110W_hub_desktop.png";

const PRODUCT_URL =
  "/products/infi-gan-powerhub-7-in-1-desktop-charging-station";

const FONT_TEXT =
  '"SF Pro Text", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif';

const FONT_DISPLAY =
  '"SF Pro Display", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif';

const BLACK_TEXT_STYLE: React.CSSProperties = {
  color: "#000000",
  WebkitTextFillColor: "#000000",
  textShadow: "none",
};

const MagGoSection: React.FC = () => {
  return (
    <section
      aria-label="INFI GaN PowerHub 7-in-1 Desktop Charging Station"
      className="relative left-1/2 my-0 w-screen max-w-none -translate-x-1/2 overflow-hidden bg-[#F5F5F7]"
    >
      {/* MOBILE BANNER */}
      <div className="relative aspect-[3/4] w-full overflow-hidden sm:hidden">
        <img
          src={hubMobile}
          alt="INFI GaN PowerHub 110W 7-in-1 Charging Station"
          width={1086}
          height={1448}
          loading="lazy"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* MOBILE CONTENT */}
        <div className="absolute inset-x-0 top-0 z-10 flex flex-col items-center px-4 pt-[5.5%] text-center">

          {/* BRAND */}
          <p
            className="!text-black text-[8px] font-medium uppercase tracking-[0.18em]"
            style={{
              fontFamily: FONT_TEXT,
              fontWeight: 500,
              ...BLACK_TEXT_STYLE,
            }}
          >
            INFIBETTER · POWERHUB SERIES
          </p>

          {/* HEADLINE */}
          <h2
            className="!text-black mt-2 max-w-[340px] text-[clamp(1.5rem,6vw,1.9rem)] font-bold leading-[0.98] tracking-[-0.055em]"
            style={{
              fontFamily: FONT_DISPLAY,
              fontWeight: 700,
              ...BLACK_TEXT_STYLE,
            }}
          >
            High-Speed Power.
            <span
              className="!text-black block"
              style={BLACK_TEXT_STYLE}
            >
              Simplified.
            </span>
          </h2>

          {/* SUBTITLE */}
          <p
            className="!text-black mt-2 max-w-[300px] text-[10px] font-normal leading-[1.45]"
            style={{
              fontFamily: FONT_TEXT,
              fontWeight: 400,
              ...BLACK_TEXT_STYLE,
            }}
          >
            110W GaN fast charging. 4 retractable cables.
            Power up to 8 devices with one compact station.
          </p>

          {/* CTA */}
          <a
            href={PRODUCT_URL}
            className="mt-3 inline-flex min-h-9 items-center justify-center rounded-full bg-white px-5 py-2 text-[12px] font-medium text-black transition-colors duration-200 hover:bg-[#F5F5F7] active:bg-[#E5E5EA]"
            style={{
              fontFamily: FONT_TEXT,
              fontWeight: 500,
              color: "#000000",
              WebkitTextFillColor: "#000000",
            }}
          >
            Shop Now
          </a>
        </div>
      </div>

      {/* DESKTOP BANNER */}
      <div className="relative hidden aspect-[16/9] w-full overflow-hidden sm:block">
        <img
          src={hubDesktop}
          alt="INFI GaN PowerHub 110W 7-in-1 Desktop Charging Station"
          width={1920}
          height={1080}
          loading="lazy"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* DESKTOP CONTENT */}
        <div className="absolute inset-x-0 top-0 z-10 flex justify-center px-8 pt-[3%] text-center">
          <div className="max-w-[720px]">

            {/* BRAND */}
            <p
              className="!text-black text-xs font-medium uppercase tracking-[0.2em]"
              style={{
                fontFamily: FONT_TEXT,
                fontWeight: 500,
                ...BLACK_TEXT_STYLE,
              }}
            >
              INFIBETTER · POWERHUB SERIES
            </p>

            {/* HEADLINE */}
            <h2
              className="!text-black mt-3 text-[clamp(2.2rem,4vw,3.8rem)] font-bold leading-[1] tracking-[-0.055em]"
              style={{
                fontFamily: FONT_DISPLAY,
                fontWeight: 700,
                ...BLACK_TEXT_STYLE,
              }}
            >
              High-Speed Power.
              <span
                className="!text-black block"
                style={BLACK_TEXT_STYLE}
              >
                Simplified.
              </span>
            </h2>

            {/* SUBTITLE */}
            <p
              className="!text-black mt-3 text-sm font-normal"
              style={{
                fontFamily: FONT_TEXT,
                fontWeight: 400,
                ...BLACK_TEXT_STYLE,
              }}
            >
              110W GaN Fast Charging. 4 Retractable Cables.
              Up to 8 Devices. One Compact Station.
            </p>

            {/* CTA */}
            <a
              href={PRODUCT_URL}
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-full bg-white px-6 py-2 text-[13px] font-medium text-black transition-colors duration-200 hover:bg-[#F5F5F7] active:bg-[#E5E5EA]"
              style={{
                fontFamily: FONT_TEXT,
                fontWeight: 500,
                color: "#000000",
                WebkitTextFillColor: "#000000",
              }}
            >
              Shop Now
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MagGoSection;
