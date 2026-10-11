/** @type {import('tailwindcss').Config} */
// ============================================================
// UniPark+ Mobile – Tailwind / NativeWind config
// Màu nhấn (primary*) và hệ màu iOS (ios-*) đều đọc từ CSS variable do ThemeProvider
// bơm vào runtime, nên đổi theme hay bật chế độ tối trong Cài đặt là toàn bộ app đổi
// theo, không cần reload. Giá trị mặc định (theme Nature, chế độ sáng) khai ở global.css
// cho khung màn hình dựng trước khi ThemeProvider kịp mount.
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

        // --- hệ màu iOS theo chế độ sáng/tối (ThemeProvider bơm giá trị) ---
        ios: {
          bg: themed('--ios-bg'),
          card: themed('--ios-card'),
          elevated: themed('--ios-elevated'),
          label: themed('--ios-label'),
          secondary: themed('--ios-secondary'),
          tertiary: themed('--ios-tertiary'),
          quaternary: themed('--ios-quaternary'),
          // Hai màu trong mờ giữ độ mờ cố định, chế độ tối chỉ đổi sắc (xem IOS_TRANSLUCENT_RGB).
          fill: 'rgb(var(--ios-fill) / 0.12)',
          separator: 'rgb(var(--ios-separator) / 0.13)',
          // "Mực": đen ở chế độ sáng, trắng ở chế độ tối. Thay cho bg-black/[0.0x] ở nền nút,
          // trạng thái nhấn, rãnh thanh tiến trình - đen trên thẻ tối sẽ biến mất.
          ink: themed('--ios-ink'),
          red: themed('--ios-red'),
          orange: themed('--ios-orange'),
          yellow: themed('--ios-yellow'),
          green: themed('--ios-green'),
          blue: themed('--ios-blue'),
          indigo: themed('--ios-indigo'),
          purple: themed('--ios-purple'),
          gray: themed('--ios-gray'),
        },

        // --- tông tối của theme (logo, ô xem trước màu) ---
        glass: {
          base: themed('--color-glass-base'),
          deep: themed('--color-glass-deep'),
        },
      },
      borderRadius: {
        card: '14px',
        glass: '24px',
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
