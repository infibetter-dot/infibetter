
import React from "react";

import gan3Mobile from "@/assets/hero/Gan3_mobile.png";
import gan3Desktop from "@/assets/hero/Gan3_desktop.png";

const PRODUCT_URL =
  "/products/infi-maxcharge-240w-gan-6-port-dynamic-display-charging-station";

const Gan3Section: React.FC = () => {
  return (
    <section
      aria-label="INFI MaxCharge 240W GaN³ 6-Port Dynamic Display Charging Station"
      className="relative w-full overflow-hidden bg-[#F5F5F7]"
    >
      {/* BANNER IMAGE */}
      <picture className="block w-full">
        <source
          media="(min-width: 640px)"
          srcSet={gan3Desktop}
        />

        <img
          src={gan3Mobile}
          alt="INFI MaxCharge 240W GaN³ 6-Port Dynamic Display Charging Station"
          loading="lazy"
          decoding="async"
          draggable={false}
          className="block h-auto w-full"
        />
      </picture>

      {/* TEXT CONTENT */}
      <div className="absolute inset-x-0 top-0 z-10 flex justify-center px-4 pt-[5%] text-center sm:px-8 sm:pt-[3%]">
        <div className="max-w-[680px]">
          {/* BRAND */}
          <p
            className="text-[8px] font-medium uppercase tracking-[0.18em] text-white sm:text-xs sm:tracking-[0.2em]"
            style={{
              fontFamily:
                '"SF Pro Text", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif',
            }}
          >
            INFIBETTER · GAN³ SERIES
          </p>

          {/* HEADLINE */}
          <h2
            className="mt-2 text-[clamp(1.45rem,5.8vw,2rem)] font-bold leading-[1.02] tracking-[-0.055em] text-white sm:mt-3 sm:text-[clamp(1.8rem,3vw,2.8rem)] sm:leading-[1]"
            style={{
              fontFamily:
                '"SF Pro Display", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif',
            }}
          >
            From Laptop to Smartphone.
            <span className="block">Charge It All.</span>
          </h2>

          {/* SUBTITLE */}
          <p
            className="mx-auto mt-2 max-w-[300px] text-[10px] leading-[1.45] text-white sm:mt-3 sm:max-w-none sm:text-sm"
            style={{
              fontFamily:
                '"SF Pro Text", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif',
            }}
          >
            Charge All Your Devices with 240W of Power.
          </p>

          {/* CTA */}
          <a
            href={PRODUCT_URL}
            className="mt-3 inline-flex min-h-9 items-center justify-center rounded-full bg-white px-5 py-2 text-[11px] font-medium text-[#0071E3] shadow-sm transition-colors duration-200 hover:bg-[#F5F5F7] active:bg-[#E5E5EA] sm:mt-5 sm:min-h-10 sm:px-6 sm:text-[12px]"
            style={{
              fontFamily:
                '"SF Pro Text", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif',
            }}
          >
            Learn more
          </a>
        </div>
      </div>
    </section>
  );
};

export default Gan3Section;
