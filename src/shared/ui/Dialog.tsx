import React, { useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { create } from 'zustand';
import { useTranslation } from '../../core/config/i18n';
import { useDisplaySizes, useTheme } from '../../core/config/theme';
import { BlurView } from './blur';
import { Button } from './Button';
import { CheckCircleIcon, WarnIcon } from './icons';
import { Animated, IOS_SPRING, PressableScale } from './motion';
import { useHardwareBack } from './Portal';
import { Text } from './Text';

// ============================================================
// Hộp thoại của app thay cho Alert mặc định của hệ điều hành (Android vẽ hộp vuông kiểu Material,
// lệch hẳn giao diện). Gọi được từ bất kỳ đâu, không cần state ở màn hình:
//
//   showAlert(t('common.success'), t('wallet.topUpSuccess'), undefined, { tone: 'success' });
//   showAlert(title, message, [
//     { text: t('common.cancel'), style: 'cancel' },
//     { text: t('settings.account.logout'), style: 'destructive', onPress: logout },
//   ]);
//
// Cùng chữ ký với Alert.alert (title, message, buttons) để thay thế 1-1. Hai nút xếp ngang như
// hộp thoại iOS 26 (nhãn dài quá nửa thẻ thì chồng lên nhau), từ ba nút trở lên xếp dọc thành
// danh sách thao tác. Nhiều hộp thoại gọi liên tiếp thì xếp hàng, hiện lần lượt - không cái nào
// bị nuốt mất.
// ============================================================

export type DialogActionStyle = 'default' | 'cancel' | 'destructive';

export interface DialogAction {
  text: string;
  style?: DialogActionStyle;
  onPress?: () => void;
}

/** Biểu tượng nhỏ phía trên tiêu đề - chỉ dùng cho báo kết quả, xác nhận thì để trống. */
export type DialogTone = 'default' | 'success' | 'danger';

export interface DialogOptions {
  title: string;
  message?: string;
  actions?: DialogAction[];
  tone?: DialogTone;
}

interface DialogEntry extends DialogOptions {
  id: number;
}

interface DialogState {
  queue: DialogEntry[];
  push: (options: DialogOptions) => void;
  shift: () => void;
}

let nextId = 1;

const useDialogStore = create<DialogState>((set) => ({
  queue: [],
  push: (options) => set((s) => ({ queue: [...s.queue, { ...options, id: nextId++ }] })),
  shift: () => set((s) => ({ queue: s.queue.slice(1) })),
}));

export function showDialog(options: DialogOptions): void {
  useDialogStore.getState().push(options);
}

/** Cùng thứ tự tham số với Alert.alert để đổi sang dễ dàng. */
export function showAlert(
  title: string,
  message?: string,
  actions?: DialogAction[],
  extra?: { tone?: DialogTone }
): void {
  showDialog({ title, message, actions, tone: extra?.tone });
}

const ENTER_MS = 180;
const EXIT_MS = 150;

/** row: hai nút ngang; column: hai nút chồng nhau; list: danh sách thao tác (≥ 3 nút). */
type ActionLayout = 'row' | 'column' | 'list';

const CARD_PADDING_X = 16;
const INLINE_GAP = 10;
// Khớp Button size="md": px-4, chữ 15px
const BUTTON_PADDING_X = 16;
const BUTTON_FONT_SIZE = 15;
// Bề ngang trung bình một ký tự (chữ đậm vừa, có dấu) so với cỡ chữ, ước dư để không bị cắt
const CHAR_WIDTH_RATIO = 0.56;

/**
 * Đặt một lần ở gốc app, SAU PortalHost để nằm trên cả bảng trượt (thông báo bật lên khi đang
 * mở bảng hủy gói, bảng thanh toán…).
 */
export function DialogHost() {
  const current = useDialogStore((s) => s.queue[0]);
  const shift = useDialogStore((s) => s.shift);

  if (!current) {
    return null;
  }
  // key theo id: mỗi hộp thoại mới chạy lại hoạt ảnh mở từ đầu
  return <DialogView key={current.id} entry={current} onFinished={shift} />;
}

function DialogView({ entry, onFinished }: { entry: DialogEntry; onFinished: () => void }) {
  const { t } = useTranslation();
  const { ios, isDark } = useTheme();
  const { body } = useDisplaySizes();
  const { width } = useWindowDimensions();
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);

  const backdrop = useSharedValue(0);
  const card = useSharedValue(0);

  useEffect(() => {
    backdrop.value = withTiming(1, { duration: ENTER_MS });
    card.value = withSpring(1, IOS_SPRING);
  }, [backdrop, card]);

  const actions: DialogAction[] =
    entry.actions && entry.actions.length > 0 ? entry.actions : [{ text: t('common.ok') }];
  const cancelAction = actions.find((action) => action.style === 'cancel');

  /** Đóng (chạy hoạt ảnh) rồi mới gọi onPress - màn sau mở ra không bị hộp thoại che. */
  const finish = (action?: DialogAction) => {
    if (closingRef.current) {
      return;
    }
    closingRef.current = true;
    setClosing(true);
    backdrop.value = withTiming(0, { duration: EXIT_MS });
    card.value = withTiming(0, { duration: EXIT_MS, easing: Easing.in(Easing.quad) });
    setTimeout(() => {
      onFinished();
      action?.onPress?.();
    }, EXIT_MS);
  };

  // Nút back / chạm nền: như bấm Huỷ; hộp thoại chỉ có một nút thì như bấm nút đó. Hộp thoại
  // nhiều lựa chọn mà không có Huỷ thì bắt buộc chọn.
  const dismissAction = cancelAction ?? (actions.length === 1 ? actions[0] : undefined);
  useHardwareBack(!closing, () => {
    if (dismissAction) {
      finish(dismissAction);
    }
  });

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: card.value,
    transform: [{ scale: 0.9 + card.value * 0.1 }],
  }));

  const cardWidth = Math.min(340, width - 48);
  const layout = pickActionLayout(actions, cardWidth, body);

  return (
    <View
      pointerEvents={closing ? 'none' : 'auto'}
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000 }}
      accessibilityViewIsModal
    >
      <Animated.View
        style={[{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }, backdropStyle]}
      >
        <Pressable
          onPress={() => dismissAction && finish(dismissAction)}
          accessibilityLabel={dismissAction?.text}
          className={isDark ? 'flex-1 bg-black/60' : 'flex-1 bg-black/40'}
        />
      </Animated.View>

      <View pointerEvents="box-none" className="flex-1 items-center justify-center px-6">
        <Animated.View style={[{ width: cardWidth }, cardStyle]}>
          <View
            accessibilityRole="alert"
            className="overflow-hidden rounded-[30px] border-[0.5px] border-ios-ink/[0.08]"
          >
            {/* Kính gần như đặc: ở 0.9 các nút màu phía sau lộ thành vệt mờ trong thẻ */}
            <BlurView
              intensity={70}
              tint={isDark ? 'dark' : 'light'}
              className="absolute inset-0"
            />
            <View pointerEvents="none" className="absolute inset-0 bg-ios-card/[0.97]" />

            <View className="items-center px-6 pb-5 pt-6">
              {entry.tone === 'success' && (
                <View className="mb-3">
                  <CheckCircleIcon size={40} color={ios.green} strokeWidth={1.8} />
                </View>
              )}
              {entry.tone === 'danger' && (
                <View className="mb-3">
                  <WarnIcon size={38} color={ios.red} strokeWidth={1.9} />
                </View>
              )}
              <Text className="text-center text-[18px] font-semibold leading-[23px] tracking-tight text-ios-label">
                {entry.title}
              </Text>
              {!!entry.message && (
                <Text className="mt-[6px] text-center text-[15px] leading-[21px] text-ios-secondary">
                  {entry.message}
                </Text>
              )}
            </View>

            <View
              className={[
                'px-4 pb-4',
                layout === 'row' ? 'flex-row gap-[10px]' : 'gap-2',
              ].join(' ')}
            >
              {layout === 'list'
                ? orderStacked(actions).map((action, index) => (
                    <StackedAction key={`${action.text}-${index}`} action={action} onPress={finish} />
                  ))
                : (layout === 'row' ? orderInline(actions) : orderStacked(actions)).map(
                    (action, index) => (
                      <View
                        key={`${action.text}-${index}`}
                        className={layout === 'row' ? 'flex-1' : undefined}
                      >
                        <Button
                          title={action.text}
                          size="md"
                          variant={
                            action.style === 'cancel'
                              ? 'neutral'
                              : action.style === 'destructive'
                                ? 'destructive'
                                : 'primary'
                          }
                          onPress={() => finish(action)}
                        />
                      </View>
                    )
                  )}
            </View>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

/**
 * Hai nút chỉ xếp ngang khi nhãn dài nhất vừa nửa thẻ ở cỡ chữ đang chọn; không thì chồng lên
 * nhau như iOS, thay vì cắt thành "Gỡ xe khỏi tài k…" (cỡ hiển thị Lớn còn cắt sớm hơn).
 */
function pickActionLayout(
  actions: DialogAction[],
  cardWidth: number,
  bodyScale: number
): ActionLayout {
  if (actions.length > 2) {
    return 'list';
  }
  if (actions.length < 2) {
    return 'row';
  }
  const labelRoom = (cardWidth - CARD_PADDING_X * 2 - INLINE_GAP) / 2 - BUTTON_PADDING_X * 2;
  const longest = Math.max(...actions.map((action) => action.text.length));
  const estimated = longest * BUTTON_FONT_SIZE * bodyScale * CHAR_WIDTH_RATIO;
  return estimated <= labelRoom ? 'row' : 'column';
}

/** Hai nút ngang: Huỷ luôn bên trái, hành động chính bên phải như iOS. */
function orderInline(actions: DialogAction[]): DialogAction[] {
  return [
    ...actions.filter((action) => action.style === 'cancel'),
    ...actions.filter((action) => action.style !== 'cancel'),
  ];
}

/** Nút chồng nhau và danh sách thao tác: Huỷ luôn ở cuối. */
function orderStacked(actions: DialogAction[]): DialogAction[] {
  return [
    ...actions.filter((action) => action.style !== 'cancel'),
    ...actions.filter((action) => action.style === 'cancel'),
  ];
}

/** Một dòng trong danh sách thao tác: viên thuốc xám, chữ màu theo vai trò. */
function StackedAction({
  action,
  onPress,
}: {
  action: DialogAction;
  onPress: (action: DialogAction) => void;
}) {
  const color =
    action.style === 'destructive'
      ? 'text-ios-red'
      : action.style === 'cancel'
        ? 'text-ios-label'
        : 'text-primary';

  return (
    <PressableScale
      onPress={() => onPress(action)}
      scaleTo={0.97}
      accessibilityRole="button"
      className="h-[46px] items-center justify-center rounded-full bg-ios-fill"
    >
      <Text
        numberOfLines={1}
        className={[
          'px-4 text-[16px] tracking-tight',
          action.style === 'cancel' ? 'font-semibold' : 'font-medium',
          color,
        ].join(' ')}
      >
        {action.text}
      </Text>
    </PressableScale>
  );
}
