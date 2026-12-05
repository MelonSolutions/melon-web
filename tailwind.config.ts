import type { Config } from 'tailwindcss';

// Keep in sync with scripts/gen-theme-tokens.js
const HUES = [
  'blue', 'red', 'green', 'amber', 'yellow', 'emerald', 'purple', 'orange',
  'indigo', 'slate', 'rose', 'teal', 'violet', 'cyan', 'sky', 'pink', 'lime',
];
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const ramp = (hue: string) =>
  Object.fromEntries(SHADES.map((shade) => [shade, token(`${hue}-${shade}`)]));

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Every colour reads a CSS variable from src/app/theme-tokens.css, so
        // the .dark class re-themes existing classes (text-gray-900, bg-blue-50)
        // without touching each page.
        background: token('background'),
        surface: {
          DEFAULT: token('surface'),
          secondary: token('surface-secondary'),
        },
        primary: {
          DEFAULT: token('primary'),
          hover: token('primary-hover'),
          light: token('primary-light'),
        },
        gray: ramp('gray'),
        ...Object.fromEntries(HUES.map((hue) => [hue, ramp(hue)])),
        success: {
          DEFAULT: token('emerald-500'),
          light: token('emerald-100'),
        },
        warning: {
          DEFAULT: token('amber-500'),
          light: token('amber-100'),
        },
        error: {
          DEFAULT: token('red-500'),
          light: token('red-100'),
        },
        info: {
          DEFAULT: token('blue-500'),
          light: token('blue-100'),
        },
      },
      fontFamily: {
        // Brand typeface: Metropolis (loaded in app/layout.tsx)
        sans: ['var(--font-metropolis)', 'system-ui', 'sans-serif'],
        heading: ['var(--font-metropolis)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        xs: ['12px', { lineHeight: '1.5' }],
        sm: ['14px', { lineHeight: '1.5' }],
        base: ['16px', { lineHeight: '1.5' }],
        lg: ['18px', { lineHeight: '1.5' }],
        xl: ['20px', { lineHeight: '1.2' }],
        '2xl': ['24px', { lineHeight: '1.2' }],
        '3xl': ['30px', { lineHeight: '1.2' }],
        '4xl': ['36px', { lineHeight: '1.2' }],
      },
      spacing: {
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        '2xl': '48px',
        '3xl': '64px',
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        md: '6px',
        lg: '8px',
        xl: '12px',
        '2xl': '16px',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        DEFAULT: 'var(--shadow-md)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
      },
      transitionDuration: {
        fast: '150ms',
        DEFAULT: '200ms',
        slow: '300ms',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        marquee: 'marquee 25s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
