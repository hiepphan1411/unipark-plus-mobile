import type { ImageSourcePropType } from 'react-native';
import type { HeroPresetId } from '../../core/config/home-appearance';

// ============================================================
// Ảnh nền đầu trang chủ (cũng dùng làm ảnh bìa hồ sơ và nền thẻ kiểu Liquid Glass).
// Mỗi ảnh có bản thu nhỏ (360px) cho ô chọn trong Cài đặt và nền kính mờ - giải mã ảnh
// lớn chỉ để làm mờ hay hiện ô nhỏ là phí bộ nhớ.
//
// Nguồn: Unsplash (Unsplash License - dùng tự do, kể cả thương mại, không bắt buộc ghi nguồn).
// Mã trong ngoặc là đuôi đường dẫn unsplash.com/photos/<mã>.
// Phần trên mọi ảnh là bầu trời khá trống nên chữ chào đặt lên vẫn dễ đọc.
// ============================================================

export interface HeroImage {
  image: ImageSourcePropType;
  thumb: ImageSourcePropType;
}

export const HERO_IMAGES: Record<HeroPresetId, HeroImage> = {
  // --- chế độ sáng ---
  // Đồi chè Long Cốc, Phú Thọ trong sương sớm (YbdPfdCToIY)
  'day-tea': {
    image: require('../../../assets/images/hero/day-tea.jpg'),
    thumb: require('../../../assets/images/hero/day-tea-thumb.jpg'),
  },
  // Vịnh xanh ngọc giữa núi đá vôi, Hạ Long (kG7pOXbBfNs)
  'day-bay': {
    image: require('../../../assets/images/hero/day-bay.jpg'),
    thumb: require('../../../assets/images/hero/day-bay-thumb.jpg'),
  },
  // Hang Múa, Ninh Bình nhìn từ trên cao (3VK6Urf2vE8)
  'day-karst': {
    image: require('../../../assets/images/hero/day-karst.jpg'),
    thumb: require('../../../assets/images/hero/day-karst-thumb.jpg'),
  },
  // Ruộng bậc thang Mù Cang Chải trong sương (PeRt3uMmjYM)
  'day-terraces': {
    image: require('../../../assets/images/hero/day-terraces.jpg'),
    thumb: require('../../../assets/images/hero/day-terraces-thumb.jpg'),
  },
  // Núi rừng Tây Bắc dưới trời xanh (liAW4Uw_kfo)
  'day-mountains': {
    image: require('../../../assets/images/hero/day-mountains.jpg'),
    thumb: require('../../../assets/images/hero/day-mountains-thumb.jpg'),
  },
  // Bờ biển miền Trung nhìn từ trên cao (v63UL8s28Ew)
  'day-coast': {
    image: require('../../../assets/images/hero/day-coast.jpg'),
    thumb: require('../../../assets/images/hero/day-coast-thumb.jpg'),
  },

  // --- chế độ tối ---
  // Dải Ngân Hà trên đồi (PodujVcl3G0)
  'night-milkyway': {
    image: require('../../../assets/images/hero/night-milkyway.jpg'),
    thumb: require('../../../assets/images/hero/night-milkyway-thumb.jpg'),
  },
  // Sài Gòn về đêm bên sông (Fv7pAQxq3ZU)
  'night-saigon': {
    image: require('../../../assets/images/hero/night-saigon.jpg'),
    thumb: require('../../../assets/images/hero/night-saigon-thumb.jpg'),
  },
  // Đèn hoa đăng trên sông Hoài, Hội An (scAOTOLLEaM)
  'night-hoian': {
    image: require('../../../assets/images/hero/night-hoian.jpg'),
    thumb: require('../../../assets/images/hero/night-hoian-thumb.jpg'),
  },
  // Cực quang trên hồ và dãy núi (e2MnKlEFcTg)
  'night-aurora': {
    image: require('../../../assets/images/hero/night-aurora.jpg'),
    thumb: require('../../../assets/images/hero/night-aurora-thumb.jpg'),
  },
  // Rừng thông dưới bầu trời sao xanh thẫm (5aa3pvZFcQA)
  'night-forest': {
    image: require('../../../assets/images/hero/night-forest.jpg'),
    thumb: require('../../../assets/images/hero/night-forest-thumb.jpg'),
  },
  // Hồ núi lúc chạng vạng (fPyfC5gX6Nk)
  'night-lake': {
    image: require('../../../assets/images/hero/night-lake.jpg'),
    thumb: require('../../../assets/images/hero/night-lake-thumb.jpg'),
  },
};
