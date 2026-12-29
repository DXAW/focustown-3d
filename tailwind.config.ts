import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Nunito', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
        display: ['"ZCOOL KuaiLe"', 'Nunito', '"Noto Sans SC"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        cream: { 50: '#fffaf2', 100: '#fdf2e1', 200: '#f8e3c4', 300: '#f1cd9c' },
        cocoa: { 400: '#a07a5c', 500: '#7d5a42', 600: '#5e4231', 700: '#433024', 800: '#2c1f18' },
        night: { 700: '#1d2540', 800: '#141a2e', 900: '#0c1020' },
        amberglow: '#ffb35c',
        sage: '#9cc5a1',
      },
      boxShadow: {
        glass: '0 10px 40px -12px rgba(8, 10, 30, 0.55), inset 0 1px 0 rgba(255,255,255,0.12)',
      },
    },
  },
  plugins: [],
};
export default config;
