import App from './src/core/App';

// KHÔNG tự gọi registerRootComponent ở đây: package.json "main" trỏ thẳng tới
// node_modules/expo/AppEntry.js, file đó tự import App từ đây rồi tự gọi
// registerRootComponent(App). Gọi thêm 1 lần nữa ở file này tạo ra 2 lệnh
// registerRootComponent độc lập ngay từ lúc mở app (không cần Fast Refresh) - mỗi lệnh
// tạo 1 React root riêng trên cùng <div id="root">, gây lỗi
// "createRoot() on a container that has already been passed to createRoot()" và
// "removeChild ... not a child of this node" theo sau (đã xác nhận bằng cách chạy thật
// qua Playwright: lỗi vẫn xảy ra ngay ở cold boot dù đã thêm guard chống Fast Refresh,
// vì đây là 2 module hoàn toàn khác nhau gọi registerRootComponent, không phải do
// 1 module bị re-execute).
export default App;
