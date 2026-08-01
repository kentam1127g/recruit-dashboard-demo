import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // text-xs より小さい標準サイズ。px 固定（text-[10px] 等）の代替。
      // admin-scope では globals.css で em ベースに再マッピングされスケールする。
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],    // 11px
        '3xs': ['0.625rem',  { lineHeight: '0.875rem' }], // 10px
      },
      colors: {
        ink: '#1f2430',
        // ─── デザイントークン ─────────────────────────
        // main（メイン）：#0F766E（ティール）
        main: {
          50:  '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#0F766E',
          600: '#115e59',
        },
        // sub-main（サブメイン）：#376DF0（ブルー）
        'sub-main': {
          100: '#e7eefd',
          200: '#bcd2fa',
          300: '#376DF0',
          400: '#2256d4',
          500: '#1841a3',
        },
        // accent（アクセント）：#FFDF2B（イエロー）— 強調ハイライトバッジ用
        accent: {
          100: '#fffbe0',
          200: '#fff3a8',
          300: '#FFDF2B',
          400: '#e6c400',
          500: '#b39800',
        },
        // sub（サブ）：#E6355D（ローズレッド）— お気に入りハートなど極一部
        sub: {
          100: '#fdeaef',
          200: '#f9c2d0',
          300: '#f28ba2',
          400: '#ec5c7b',
          500: '#E6355D',
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        // グラスモーフィズム用
        glass: '0 4px 24px 0 rgba(15,118,110,0.08), 0 1px 4px 0 rgba(0,0,0,0.04)',
        'glass-md': '0 8px 32px 0 rgba(15,118,110,0.12), 0 2px 8px 0 rgba(0,0,0,0.06)',
        'glass-lg': '0 16px 48px 0 rgba(15,118,110,0.15), 0 4px 12px 0 rgba(0,0,0,0.08)',
      },
      fontFamily: {
        sans: ['"Hiragino Sans"', '"Noto Sans JP"', 'sans-serif'],
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        'dot-bounce': {
          '0%, 100%': { transform: 'translateY(0)', animationTimingFunction: 'cubic-bezier(0.8, 0, 1, 1)' },
          '50%':       { transform: 'translateY(-6px)', animationTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)' },
        },
        'pop-in': {
          '0%':   { transform: 'scale(0)',    opacity: '0' },
          '60%':  { transform: 'scale(1.25)', opacity: '1' },
          '100%': { transform: 'scale(1)',    opacity: '1' },
        },
        'fade-up': {
          '0%':   { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',     opacity: '1' },
        },
      },
      animation: {
        'dot-bounce': 'dot-bounce 0.8s infinite',
        'pop-in':     'pop-in 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'fade-up':    'fade-up 0.4s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
