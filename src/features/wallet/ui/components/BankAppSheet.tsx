import React, { useEffect, useMemo, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import {
  BankIcon,
  ChevronRightIcon,
  Group,
  PressableScale,
  SearchIcon,
  Separator,
  Sheet,
  showAlert,
  Skeleton,
  SkeletonText,
  Text,
  TextField,
} from '../../../../shared/ui';
import { bankAppLink, loadBankApps, normalizeSearch } from '../../libs/bank-apps';
import type { BankApp, BankTransfer } from '../../libs/bank-apps';

// ============================================================
// Chọn app ngân hàng để chuyển khoản: app có hỗ trợ thì mở thẳng màn chuyển tiền đã điền sẵn
// số tài khoản, số tiền, nội dung; app khác chỉ mở lên - khách chọn ảnh QR đã lưu để quét.
// ============================================================

export function BankAppSheet({
  visible,
  onClose,
  transfer,
}: {
  visible: boolean;
  onClose: () => void;
  transfer: BankTransfer;
}) {
  const { t } = useTranslation();
  const { ios } = useTheme();
  const [apps, setApps] = useState<BankApp[] | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }
    setQuery('');
    let active = true;
    void loadBankApps().then((list) => {
      if (active) {
        setApps(list);
      }
    });
    return () => {
      active = false;
    };
  }, [visible]);

  const filtered = useMemo(() => {
    const needle = normalizeSearch(query.trim());
    if (!apps || !needle) {
      return apps ?? [];
    }
    return apps.filter((app) =>
      normalizeSearch(`${app.name} ${app.bankName} ${app.id}`).includes(needle)
    );
  }, [apps, query]);

  const open = async (app: BankApp) => {
    try {
      await Linking.openURL(bankAppLink(app, transfer));
      onClose();
    } catch {
      showAlert(t('paymentQr.bankApps.openFailedTitle'), t('paymentQr.bankApps.openFailedDesc'), undefined, {
        tone: 'danger',
      });
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('paymentQr.bankApps.title')}
      description={t('paymentQr.bankApps.desc')}
    >
      <TextField
        leftIcon={<SearchIcon size={18} color={ios.secondary} />}
        value={query}
        onChangeText={setQuery}
        placeholder={t('paymentQr.bankApps.search')}
        autoCorrect={false}
        returnKeyType="search"
      />

      <View className="mt-3">
        {apps === null ? (
          <BankAppListSkeleton />
        ) : filtered.length === 0 ? (
          <Group>
            <Text className="px-4 py-8 text-center text-[14px] text-ios-secondary">
              {t('paymentQr.bankApps.empty')}
            </Text>
          </Group>
        ) : (
          <Group>
            {filtered.map((app, index) => (
              <React.Fragment key={app.id}>
                <BankAppRow app={app} onPress={() => void open(app)} />
                {index < filtered.length - 1 && <Separator inset={68} />}
              </React.Fragment>
            ))}
          </Group>
        )}
      </View>
    </Sheet>
  );
}

/** Giữ chỗ danh sách app ngân hàng lúc đang tải - cùng khung với BankAppRow (logo + 2 dòng). */
function BankAppListSkeleton() {
  const rows = [
    { name: '46%', bank: '62%' },
    { name: '38%', bank: '54%' },
    { name: '50%', bank: '66%' },
    { name: '42%', bank: '58%' },
    { name: '36%', bank: '50%' },
  ] as const;

  return (
    <Group>
      {rows.map((row, index) => (
        <React.Fragment key={index}>
          <View className="flex-row items-center gap-3 px-4 py-[11px]">
            <Skeleton width={40} height={40} radius={10} />
            <View className="min-w-0 flex-1">
              <SkeletonText size={16} width={row.name} />
              <SkeletonText size={12.5} width={row.bank} className="mt-[1px]" />
            </View>
          </View>
          {index < rows.length - 1 && <Separator inset={68} />}
        </React.Fragment>
      ))}
    </Group>
  );
}

function BankAppRow({ app, onPress }: { app: BankApp; onPress: () => void }) {
  const { t } = useTranslation();
  const { ios } = useTheme();
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.99}
      dimTo={0.7}
      accessibilityRole="button"
      accessibilityLabel={app.name}
      className="flex-row items-center gap-3 px-4 py-[11px] active:bg-ios-ink/[0.05]"
    >
      {/* Logo thật của app - không có/không tải được thì dùng biểu tượng ngân hàng trung tính */}
      <View className="h-[40px] w-[40px] items-center justify-center overflow-hidden rounded-[10px] bg-ios-fill">
        {app.logo && !logoFailed ? (
          <Image
            source={{ uri: app.logo }}
            style={{ width: 40, height: 40 }}
            onError={() => setLogoFailed(true)}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <BankIcon size={20} color={ios.secondary} />
        )}
      </View>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="text-[16px] font-medium tracking-tight text-ios-label">
          {app.name}
        </Text>
        <Text numberOfLines={1} className="mt-[1px] text-[12.5px] text-ios-secondary">
          {app.autofill ? t('paymentQr.bankApps.autofill') : app.bankName}
        </Text>
      </View>
      <ChevronRightIcon size={16} color={ios.tertiary} />
    </PressableScale>
  );
}
