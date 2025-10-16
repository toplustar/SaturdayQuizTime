// @ts-check
import typography from "@tailwindcss/typography";
import safeArea from "tailwindcss-safe-area";
import plugin from "tailwindcss/plugin";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,svelte,ts,tsx,vue}"],
  future: {
    hoverOnlyWhenSupported: true,
  },
  safelist: [
    {
      pattern: /.+-theme-.+/,
    },
  ],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    fontSize: {
      xs: ["var(--font-size-xs)", "var(--base-line-height)"],
      sm: ["var(--font-size-sm)", "var(--base-line-height)"],
      base: ["var(--font-size-base)", "var(--base-line-height)"],
      lg: ["var(--font-size-lg)", "var(--base-line-height)"],
      xl: ["var(--font-size-xl)", "var(--base-line-height)"],
      "2xl": ["var(--font-size-2xl)", "var(--heading-line-height)"],
      "3xl": ["var(--font-size-3xl)", "var(--heading-line-height)"],
      "4xl": ["var(--font-size-4xl)", "var(--heading-line-height)"],
      "5xl": ["var(--font-size-5xl)", "var(--heading-line-height)"],
      "6xl": ["var(--font-size-6xl)", "var(--heading-line-height)"],
      "7xl": ["var(--font-size-7xl)", "var(--heading-line-height)"],
      "8xl": ["var(--font-size-8xl)", "var(--heading-line-height)"],
      "9xl": ["var(--font-size-9xl)", "var(--heading-line-height)"],
      "10xl": ["var(--font-size-10xl)", "var(--heading-line-height)"],
    },
    extend: {
      colors: {
        "utility-black": "rgb(var(--utility-black) / <alpha-value>)",
        "utility-white": "rgb(var(--utility-white) / <alpha-value>)",
        "theme-bone": "rgb(var(--color-theme-bone) / <alpha-value>)",
        "theme-red": "rgb(var(--color-theme-red) / <alpha-value>)",
        "theme-green": "rgb(var(--color-theme-green) / <alpha-value>)",
        "theme-orange": "rgb(var(--color-theme-orange) / <alpha-value>)",
        "theme-yellow": "rgb(var(--color-theme-yellow) / <alpha-value>)",
        "theme-pink": "rgb(var(--color-theme-pink) / <alpha-value>)",
        "theme-beige": "rgb(var(--color-theme-beige) / <alpha-value>)",
        "theme-blue": "rgb(var(--color-theme-blue) / <alpha-value>)",
        "theme-purple": "rgb(var(--color-theme-purple) / <alpha-value>)",
        "theme-gold": "rgb(var(--color-theme-gold) / <alpha-value>)",
        "theme-olive": "rgb(var(--color-theme-olive) / <alpha-value>)",
        "theme-raisin": "rgb(var(--color-theme-raisin) / <alpha-value>)",
        "theme-select": "rgb(var(--foreground) / <alpha-value>)",
        foreground: "rgb(var(--foreground) / <alpha-value>)",
        background: "rgb(var(--background) / <alpha-value>)",
        "background-alt": "rgb(var(--background-alt) / <alpha-value>)",
        accent: "rgb(var(--accent-color) / <alpha-value>)",
        "accent-contrast": "rgb(var(--accent-color-contrast) / <alpha-value>)",
        "accent-contrast-overlay":
          "rgb(var(--accent-color-contrast-overlay) / <alpha-value>)",
        notice: "var(--notice)",
        "notice-text": "var(--notice-text)",
      },
      fontFamily: {
        heading: "var(--deacon-black-font)",
        subheading: "var(--abcsocialcondensed-font)",
        body: "var(--abcsocialcondensed-font)",
        "puzzle-regular": "var(--saans-font)",
        "puzzle-medium": "var(--saans-font)",
        "puzzle-mono": "var(--abc-social-mono-font)",
      },
      fontWeight: {
        heading: "900",
        subheading: "600",
        "puzzle-regular": "400",
        "puzzle-medium": "500",
        "puzzle-mono": "500",
      },
      spacing: {
        0.5: "0.125rem",
        28: "7rem",
      },
      width: {
        7: "1.8em",
        28: "7rem",
      },
      height: {
        7: "1.8em",
        28: "7rem",
      },
      opacity: {
        0: "0",
        10: ".1",
        20: ".2",
        25: ".25",
        30: ".3",
        40: ".4",
        50: ".5",
        60: ".6",
        70: ".7",
        75: ".75",
        80: ".8",
        90: ".9",
        100: "1",
      },
      lineHeight: {
        tighter: "1.15",
        circle: "1.7",
        "small-circle": "1.5",
      },
      letterSpacing: {
        "super-wide": "0.2em",
      },
      gridTemplateRows: {
        9: "repeat(9, minmax(0, 1fr))",
      },
      gridRowStart: {
        8: "8",
        9: "9",
        10: "10",
        11: "11",
        12: "12",
        13: "13",
      },
      translate: {
        "1/3": "33.33333%",
      },
      gap: {
        "6px": "6px",
        0.5: "0.125rem",
      },
      inset: {
        "1/2": "50%",
      },
      transitionProperty: {
        width: "width",
      },
      zIndex: {
        60: "60",
      },
      borderWidth: {
        3: "3px",
      },
      keyframes: {
        accordionSlideDown: {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        accordionSlideUp: {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        collapsibleSlideDown: {
          from: { height: "0" },
          to: { height: "var(--radix-collapsible-content-height)" },
        },
        collapsibleSlideUp: {
          from: { height: "var(--radix-collapsible-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        accordionSlideDown:
          "accordionSlideDown 300ms cubic-bezier(0.87, 0, 0.13, 1)",
        accordionSlideUp:
          "accordionSlideUp 300ms cubic-bezier(0.87, 0, 0.13, 1)",
        collapsibleSlideDown:
          "collapsibleSlideDown 300ms cubic-bezier(0.87, 0, 0.13, 1)",
        collapsibleSlideUp:
          "collapsibleSlideUp 300ms cubic-bezier(0.87, 0, 0.13, 1)",
      },
      // @ts-expect-error not typed properly
      typography: ({ theme }) => ({
        DEFAULT: {
          css: {
            lineHeight: 1.1,
            "--tw-prose-body": theme("colors.foreground"),
            "--tw-prose-headings": theme("colors.foreground"),
            "--tw-prose-lead": theme("colors.foreground"),
            "--tw-prose-links": theme("colors.foreground"),
            "--tw-prose-bold": theme("colors.foreground"),
            "--tw-prose-counters": theme("colors.foreground"),
            "--tw-prose-bullets": theme("colors.foreground"),
            "--tw-prose-hr": theme("colors.foreground"),
            "--tw-prose-quotes": theme("colors.foreground"),
            "--tw-prose-quote-borders": theme("colors.foreground"),
            "--tw-prose-captions": theme("colors.foreground"),
            "--tw-prose-code": theme("colors.foreground"),
            "--tw-prose-pre-code": theme("colors.foreground"),
            "--tw-prose-pre-bg": theme("colors.foreground"),
            "--tw-prose-th-borders": theme("colors.foreground"),
            "--tw-prose-td-borders": theme("colors.foreground"),
            "--tw-prose-invert-body": theme("colors.foreground"),
            "--tw-prose-invert-headings": theme("colors.white"),
            "--tw-prose-invert-lead": theme("colors.foreground"),
            "--tw-prose-invert-links": theme("colors.white"),
            "--tw-prose-invert-bold": theme("colors.white"),
            "--tw-prose-invert-counters": theme("colors.foreground"),
            "--tw-prose-invert-bullets": theme("colors.foreground"),
            "--tw-prose-invert-hr": theme("colors.foreground"),
            "--tw-prose-invert-quotes": theme("colors.foreground"),
            "--tw-prose-invert-quote-borders": theme("colors.foreground"),
            "--tw-prose-invert-captions": theme("colors.foreground"),
            "--tw-prose-invert-code": theme("colors.white"),
            "--tw-prose-invert-pre-code": theme("colors.foreground"),
            "--tw-prose-invert-pre-bg": "rgb(0 0 0 / 50%)",
            "--tw-prose-invert-th-borders": theme("colors.foreground"),
            "--tw-prose-invert-td-borders": theme("colors.foreground"),
          },
        },
        lg: {
          css: {
            lineHeight: 1,
          },
        },
      }),
    },
  },
  plugins: [
    safeArea,
    typography(),
    // We can't extend screens with those because they prevent us from using max- modifiers
    plugin(({ addVariant }) => {
      addVariant(
        "sm-mb",
        "@media only screen and (max-height: 600px) and (orientation: portrait)"
      );
      addVariant(
        "md-mb",
        "@media only screen and (min-height: 601px) and (max-height: 750px) and (orientation: portrait)"
      );
      addVariant(
        "md-mb-dn",
        "@media only screen and (max-height: 750px) and (orientation: portrait)"
      );
    }),
  ],
};
