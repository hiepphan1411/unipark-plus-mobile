/** @type {import('tailwindcss').Config} */
// ============================================================
// UniPark+ Mobile – Tailwind / NativeWind config
// Màu nhấn (primary*) đọc từ CSS variable do ThemeProvider bơm vào runtime
// nên đổi theme trong Cài đặt là toàn bộ app đổi theo, không cần reload.
// Nền/chữ giữ hệ màu iOS (HIG) cố định ở mọi theme.
//
// LƯU Ý về độ mờ: thang `opacity` mặc định của Tailwind chỉ có bội số của 5,
// nên `bg-primary/12` KHÔNG sinh ra CSS nào và phần tử mất luôn nền (nhìn như
// ô trắng trên thẻ sáng). Mức lẻ phải viết dạng arbitrary: `bg-primary/[0.12]`.
// ============================================================
const themed = (name) => `rgb(var(${name}) / <alpha-value>)`;

module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // --- màu nhấn theo theme đang chọn ---
        primary: themed('--color-primary'),
        'primary-dark': themed('--color-primary-dark'),
        'primary-light': themed('--color-primary-light'),
        'on-primary': themed('--color-on-primary'),

        // --- hệ màu iOS cố định (HIG) ---
        ios: {
          bg: '#f2f2f7',
          card: '#ffffff',
          grouped: '#efeff4',
          label: '#000000',
          secondary: '#8e8e93',
          tertiary: '#c7c7cc',
          quaternary: '#d1d1d6',
          fill: 'rgba(120,120,128,0.12)',
          separator: 'rgba(60,60,67,0.13)',
          red: '#ff3b30',
          orange: '#ff9500',
          yellow: '#ffcc00',
          green: '#34c759',
          blue: '#007aff',
          indigo: '#5856d6',
          purple: '#af52de',
          gray: '#8e8e93',
        },

        // --- nền tối cho phong cách Liquid Glass ---
        glass: {
          base: themed('--color-glass-base'),
          deep: themed('--color-glass-deep'),
        },
      },
      borderRadius: {
        card: '14px',
        glass: '28px',
        pill: '999px',
      },
      fontSize: {
        'title-lg': ['34px', { lineHeight: '38px', letterSpacing: '-1px' }],
        title: ['20px', { lineHeight: '25px', letterSpacing: '-0.4px' }],
        body: ['17px', { lineHeight: '22px' }],
        callout: ['16px', { lineHeight: '21px' }],
        subhead: ['15px', { lineHeight: '20px' }],
        footnote: ['13px', { lineHeight: '18px' }],
        caption: ['12px', { lineHeight: '16px' }],
      },
    },
  },
  plugins: [],
};
