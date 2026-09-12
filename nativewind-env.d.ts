/// <reference types="nativewind/types" />

// TypeScript 6 yêu cầu khai báo kiểu cho side-effect import của file CSS
// (App.tsx nạp global.css để Metro biên dịch Tailwind).
declare module '*.css';
