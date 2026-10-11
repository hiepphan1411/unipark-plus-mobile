import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Keyboard, Platform, ScrollView, View } from 'react-native';
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewProps,
  StyleProp,
  TextInput,
  ViewStyle,
} from 'react-native';
import { Easing } from 'react-native-reanimated';

// ============================================================
// Xử lý bàn phím bằng JS thuần (chạy được trên Expo Go, không cần module native).
//
// Android từ Expo SDK 54 luôn edge-to-edge nên `adjustResize` không còn co màn hình khi bàn
// phím mở, KeyboardAvoidingView với behavior undefined thì không làm gì - ô nhập ở cuối màn bị
// che. Ở đây tự đo bàn phím rồi:
// - chừa một khoảng trống đúng bằng phần bị che ở cuối vùng cuộn, và
// - cuộn ô đang nhập lên ngay trên mép bàn phím.
// ============================================================

export interface KeyboardMetrics {
  /** Chiều cao bàn phím, 0 khi đang ẩn. */
  height: number;
  /** Mép trên bàn phím theo toạ độ cửa sổ; Infinity khi đang ẩn. */
  top: number;
  /** Thời lượng hoạt ảnh của hệ thống (Android không báo - dùng giá trị mặc định). */
  duration: number;
}

const DEFAULT_DURATION = 250;

/** Đường cong gần đúng của bàn phím iOS để thứ chạy theo bàn phím không bị lệch nhịp. */
export const KEYBOARD_EASING = Easing.bezier(0.17, 0.59, 0.4, 0.77);

export function useKeyboardMetrics(): KeyboardMetrics {
  const [metrics, setMetrics] = useState<KeyboardMetrics>({
    height: 0,
    top: Number.POSITIVE_INFINITY,
    duration: DEFAULT_DURATION,
  });

  useEffect(() => {
    // iOS có sự kiện "will" nên chạy được cùng lúc bàn phím trượt lên; Android chỉ có "did".
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const show = Keyboard.addListener(showEvent, (event) => {
      setMetrics({
        height: event.endCoordinates.height,
        top: event.endCoordinates.screenY,
        duration: event.duration || DEFAULT_DURATION,
      });
    });
    const hide = Keyboard.addListener(hideEvent, (event) => {
      setMetrics({
        height: 0,
        top: Number.POSITIVE_INFINITY,
        duration: event?.duration || DEFAULT_DURATION,
      });
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return metrics;
}

// ------------------------------------------------------------
// Ô nhập báo cho vùng cuộn chứa nó biết là mình vừa được chạm vào
// ------------------------------------------------------------

interface KeyboardScrollContextValue {
  onFieldFocus: (input: TextInput | null) => void;
}

const KeyboardScrollContext = createContext<KeyboardScrollContextValue | null>(null);

/**
 * Gọi trong onFocus của ô nhập. Dùng context thay vì sự kiện toàn cục để chỉ đúng vùng cuộn
 * chứa ô nhập phản ứng - màn phía sau trong stack vẫn mount nhưng không được cuộn theo.
 */
export function useKeyboardAwareField(): KeyboardScrollContextValue | null {
  return useContext(KeyboardScrollContext);
}

export interface KeyboardAwareScrollViewProps extends ScrollViewProps {
  /**
   * Chừa khoảng trống bằng phần bị bàn phím che ở cuối nội dung. Tắt khi khung chứa đã tự
   * nâng lên trên bàn phím (bảng trượt).
   */
  keyboardSpacer?: boolean;
  /** Khoảng hở giữa ô nhập và mép bàn phím. */
  keyboardOffset?: number;
  /** Chờ bao lâu sau khi bàn phím mở mới đo - khung chứa đang chạy hoạt ảnh thì cần lâu hơn. */
  revealDelay?: number;
  /** Style của lớp bao để đo khung nhìn (mặc định giãn hết chỗ). */
  containerStyle?: StyleProp<ViewStyle>;
}

/** ScrollView tự chừa chỗ và tự cuộn ô đang nhập lên trên bàn phím. */
export const KeyboardAwareScrollView = forwardRef<ScrollView, KeyboardAwareScrollViewProps>(
  function KeyboardAwareScrollView(
    {
      children,
      keyboardSpacer = true,
      keyboardOffset = 24,
      revealDelay = 60,
      containerStyle,
      onScroll,
      scrollEventThrottle,
      keyboardShouldPersistTaps = 'handled',
      ...scrollProps
    },
    ref
  ) {
    const keyboard = useKeyboardMetrics();
    const scrollRef = useRef<ScrollView>(null);
    const containerRef = useRef<View>(null);
    const scrollY = useRef(0);
    const focused = useRef<TextInput | null>(null);
    const keyboardTop = useRef(keyboard.top);
    keyboardTop.current = keyboard.top;
    const [spacer, setSpacer] = useState(0);

    useImperativeHandle(ref, () => scrollRef.current as ScrollView);

    const revealFocused = useCallback(() => {
      const input = focused.current;
      const container = containerRef.current;
      if (!input || !container || !input.isFocused() || !Number.isFinite(keyboardTop.current)) {
        return;
      }
      container.measureInWindow((_cx, cy, _cw, ch) => {
        input.measureInWindow((_x, y, _w, h) => {
          const visibleBottom = Math.min(cy + ch, keyboardTop.current) - keyboardOffset;
          const overflow = y + h - visibleBottom;
          if (overflow > 0) {
            scrollRef.current?.scrollTo({ y: scrollY.current + overflow, animated: true });
          }
        });
      });
    }, [keyboardOffset]);

    // Bàn phím mở/đóng: tính phần khung nhìn bị che, chừa đủ chỗ rồi mới cuộn.
    useEffect(() => {
      if (keyboard.height === 0) {
        setSpacer(0);
        return;
      }
      containerRef.current?.measureInWindow((_x, y, _w, h) => {
        if (keyboardSpacer) {
          setSpacer(Math.max(0, y + h - keyboard.top));
        }
      });
      const timer = setTimeout(revealFocused, revealDelay);
      return () => clearTimeout(timer);
    }, [keyboard.height, keyboard.top, keyboardSpacer, revealDelay, revealFocused]);

    const contextValue = useMemo<KeyboardScrollContextValue>(
      () => ({
        onFieldFocus: (input) => {
          focused.current = input;
          // Chuyển sang ô khác khi bàn phím đã mở: Android không phát lại sự kiện bàn phím.
          if (Number.isFinite(keyboardTop.current)) {
            setTimeout(revealFocused, 60);
          }
        },
      }),
      [revealFocused]
    );

    const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = event.nativeEvent.contentOffset.y;
      onScroll?.(event);
    };

    return (
      <KeyboardScrollContext.Provider value={contextValue}>
        <View ref={containerRef} collapsable={false} style={containerStyle ?? { flex: 1 }}>
          <ScrollView
            ref={scrollRef}
            onScroll={handleScroll}
            scrollEventThrottle={scrollEventThrottle ?? 16}
            keyboardShouldPersistTaps={keyboardShouldPersistTaps}
            {...scrollProps}
          >
            {children}
            {spacer > 0 && <View style={{ height: spacer }} />}
          </ScrollView>
        </View>
      </KeyboardScrollContext.Provider>
    );
  }
);
