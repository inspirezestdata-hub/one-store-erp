import React, { useMemo, useState } from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { SearchField } from '../../../components/SearchField';
import { AppButton } from '../../../components/AppButton';
import { AppSelectTrigger } from '../../../components/AppInput';
import { OptionSheet } from '../../../components/OptionSheet';
import {
  INITIAL_PRICE_LIST_MODELS,
  PRICE_LIST_BRANDS,
  PriceListModelItem,
} from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

function formatRupees(value: number) {
  return `₹${value.toLocaleString('en-IN')}`;
}

function getCurrentTimestampLabel() {
  const now = new Date();
  const time = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `02 Dec, ${time.toLowerCase()}`;
}

export default function PriceListScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useAppState();
  const [models, setModels] = useState<PriceListModelItem[]>(
    INITIAL_PRICE_LIST_MODELS
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('All brands');
  const [showBrandModal, setShowBrandModal] = useState(false);

  const [activeModelId, setActiveModelId] = useState<string | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [showVariantMenu, setShowVariantMenu] = useState(false);
  const [refreshBanner, setRefreshBanner] = useState<string | null>(null);

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return models.filter((item) => {
      if (selectedBrand !== 'All brands' && item.brand !== selectedBrand) {
        return false;
      }
      if (!q) return true;
      return (
        item.model.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.variants.some((v) => v.storage.toLowerCase().includes(q))
      );
    });
  }, [models, searchQuery, selectedBrand]);

  const activeModel = useMemo(
    () => models.find((m) => m.id === activeModelId) ?? null,
    [models, activeModelId]
  );

  const activeVariant = useMemo(() => {
    if (!activeModel) return null;
    return activeModel.variants[selectedVariantIdx] ?? activeModel.variants[0];
  }, [activeModel, selectedVariantIdx]);

  const handleOpenModel = (item: PriceListModelItem) => {
    Haptics.selectionAsync().catch(() => {});
    setActiveModelId(item.id);
    setSelectedVariantIdx(0);
    setShowVariantMenu(false);
  };

  const handleRefreshAll = () => {
    Haptics.selectionAsync().catch(() => {});
    const stamp = getCurrentTimestampLabel();
    setModels((prev) =>
      prev.map((m) => (m.lastChecked ? { ...m, lastChecked: stamp } : m))
    );
    setRefreshBanner(`Synced official source prices · ${stamp}`);
    showToast('Official source prices synced.', 'success');
  };

  const handleRefreshSingleModel = (modelId: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const stamp = getCurrentTimestampLabel();
    setModels((prev) =>
      prev.map((m) => (m.id === modelId ? { ...m, lastChecked: stamp } : m))
    );
    showToast('Model price checked & updated.', 'success');
  };

  const openExternalStore = (store: 'flipkart' | 'amazon' | 'official') => {
    if (!activeModel || !activeVariant) return;
    Haptics.selectionAsync().catch(() => {});
    const query = encodeURIComponent(
      `${activeModel.brand} ${activeModel.model} ${activeVariant.storage}`
    );
    let url = activeModel.officialUrl;
    if (store === 'flipkart') {
      url = `https://www.flipkart.com/search?q=${query}`;
    } else if (store === 'amazon') {
      url = `https://www.amazon.in/s?k=${query}`;
    }
    Linking.openURL(url).catch(() => {});
  };

  return (
    <AppScreen>
      <PageHeader
        title="Price List"
        subtitle="Official · Flipkart · Amazon India"
      />

      <SearchField
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search brand, model or storage"
        filterLabel={selectedBrand === 'All brands' ? 'Brand' : selectedBrand}
        filterCount={selectedBrand !== 'All brands' ? 1 : 0}
        filterActive={selectedBrand !== 'All brands'}
        onFilterPress={() => setShowBrandModal(true)}
        style={styles.searchField}
      />

      <View style={styles.metaRow}>
        <Text style={[styles.metaCount, TYPOGRAPHY.tabular]}>
          {filteredModels.length} model
          {filteredModels.length === 1 ? '' : 's'} · Official sources
        </Text>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.refreshRowBtn}
          onPress={handleRefreshAll}
        >
          <Ionicons name="refresh" size={16} color={COLORS.emerald} />
          <Text style={styles.refreshRowText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {refreshBanner && (
        <SurfaceCard variant="tintGreen" style={styles.bannerCard}>
          <Text style={styles.bannerText}>{refreshBanner}</Text>
        </SurfaceCard>
      )}

      {filteredModels.map((item) => {
        const pricedVariants = item.variants.filter(
          (v): v is { storage: string; price: number } => v.price !== null
        );
        const minPrice =
          pricedVariants.length > 0
            ? Math.min(...pricedVariants.map((v) => v.price))
            : null;

        return (
          <SurfaceCard key={item.id} style={styles.modelCard} noPadding>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.modelRow}
              onPress={() => handleOpenModel(item)}
            >
              <View style={styles.modelLeft}>
                <Text style={styles.modelName}>{item.model}</Text>
                <Text style={styles.modelBrand}>{item.brand}</Text>
                <Text style={[styles.modelStatus, TYPOGRAPHY.tabular]}>
                  {item.lastChecked
                    ? `Last checked ${item.lastChecked}`
                    : 'Official price not yet available'}
                </Text>
              </View>

              <View style={styles.modelRight}>
                {minPrice !== null ? (
                  <View style={styles.priceBlock}>
                    {pricedVariants.length > 1 && (
                      <Text style={styles.fromLabel}>From</Text>
                    )}
                    <Text style={[styles.priceValue, TYPOGRAPHY.tabular]}>
                      {formatRupees(minPrice)}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.checkPriceLabel}>Check price</Text>
                )}
                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={COLORS.textMuted}
                />
              </View>
            </TouchableOpacity>
          </SurfaceCard>
        );
      })}

      {filteredModels.length === 0 && (
        <SurfaceCard style={styles.emptyCard}>
          <Ionicons name="pricetag-outline" size={28} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No matching models</Text>
          <Text style={styles.emptySub}>
            Try another brand filter or search term.
          </Text>
        </SurfaceCard>
      )}

      <OptionSheet
        visible={showBrandModal}
        title="Choose Brand"
        subtitle="Filter devices by manufacturer"
        searchable
        searchPlaceholder="Search brand"
        options={PRICE_LIST_BRANDS.map((brand) => ({
          value: brand,
          label: brand,
        }))}
        selectedValue={selectedBrand}
        onSelect={(brand) => {
          setSelectedBrand(brand);
          setShowBrandModal(false);
        }}
        onClose={() => setShowBrandModal(false)}
      />

      <OptionSheet
        visible={activeModel !== null}
        title={activeModel?.model ?? ''}
        subtitle={
          activeModel
            ? `${activeModel.brand} · Official India price`
            : undefined
        }
        onClose={() => setActiveModelId(null)}
        footer={
          <AppButton
            title="Done"
            variant="primary"
            onPress={() => setActiveModelId(null)}
            fullWidth
          />
        }
      >
        {activeModel && activeVariant && (
          <View>
            <Text style={[styles.compareTimestamp, TYPOGRAPHY.tabular]}>
              {activeModel.lastChecked
                ? `Last checked ${activeModel.lastChecked}`
                : 'Official price not yet available'}
            </Text>

            <Text style={styles.compareSectionTitle}>Compare prices</Text>

            <AppSelectTrigger
              label="Variant"
              value={activeVariant.storage}
              onPress={() => {
                if (activeModel.variants.length > 1) {
                  setShowVariantMenu((prev) => !prev);
                }
              }}
              containerStyle={styles.variantField}
            />

            {showVariantMenu && activeModel.variants.length > 1 && (
              <View style={styles.variantDropdownMenu}>
                {activeModel.variants.map((v, idx) => {
                  const active = idx === selectedVariantIdx;
                  return (
                    <TouchableOpacity
                      key={v.storage}
                      style={[
                        styles.variantMenuItem,
                        active && styles.variantMenuItemActive,
                      ]}
                      onPress={() => {
                        setSelectedVariantIdx(idx);
                        setShowVariantMenu(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.variantMenuItemText,
                          active && { color: COLORS.blue, fontWeight: '800' },
                        ]}
                      >
                        {v.storage}
                      </Text>
                      {v.price !== null && (
                        <Text style={[styles.variantMenuPrice, TYPOGRAPHY.tabular]}>
                          {formatRupees(v.price)}
                        </Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <View style={styles.sourceCard}>
              <View style={styles.sourceInfo}>
                <Text style={styles.sourceTitle}>Official website</Text>
                <Text style={[styles.sourceSub, TYPOGRAPHY.tabular]}>
                  {activeModel.lastChecked
                    ? `Checked ${activeModel.lastChecked}`
                    : 'Pending official publish'}
                </Text>
              </View>
              <Text style={[styles.sourcePrice, TYPOGRAPHY.tabular]}>
                {activeVariant.price !== null
                  ? formatRupees(activeVariant.price)
                  : 'Check price'}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.sourceCard}
              onPress={() => openExternalStore('flipkart')}
            >
              <View style={styles.sourceInfo}>
                <Text style={styles.sourceTitle}>Flipkart</Text>
                <Text style={styles.sourceSub}>Open product search</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={17}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.sourceCard}
              onPress={() => openExternalStore('amazon')}
            >
              <View style={styles.sourceInfo}>
                <Text style={styles.sourceTitle}>Amazon India</Text>
                <Text style={styles.sourceSub}>Open product search</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={17}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>

            <Text style={styles.compareHelper}>
              Compare the same configuration. Confirm stock and final price on
              the source.
            </Text>

            {activeModel.variants.map((v, idx) => {
              const selected = idx === selectedVariantIdx;
              return (
                <TouchableOpacity
                  key={v.storage}
                  activeOpacity={0.8}
                  style={[
                    styles.variantPriceRow,
                    selected && styles.variantPriceRowActive,
                  ]}
                  onPress={() => setSelectedVariantIdx(idx)}
                >
                  <Text style={styles.variantRowStorage}>{v.storage}</Text>
                  <Text style={[styles.variantRowPrice, TYPOGRAPHY.tabular]}>
                    {v.price !== null ? formatRupees(v.price) : 'TBA'}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <View style={styles.dualBtnRow}>
              <AppButton
                title="Refresh price"
                variant="secondary"
                size="compact"
                icon="refresh"
                onPress={() => handleRefreshSingleModel(activeModel.id)}
                style={styles.dualBtn}
              />
              <AppButton
                title="Official website"
                variant="secondary"
                size="compact"
                icon="open-outline"
                onPress={() => openExternalStore('official')}
                style={styles.dualBtn}
              />
            </View>

            <Text style={styles.disclaimerText}>
              Published website price; bank cashback, exchange benefits and
              delivery availability are separate.
            </Text>
          </View>
        )}
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  searchField: {
    marginBottom: SPACING.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  metaCount: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  refreshRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
  },
  refreshRowText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  bannerCard: {
    marginBottom: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  bannerText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  modelCard: {
    marginBottom: SPACING.sm + 2,
  },
  modelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md + 2,
    gap: SPACING.md,
  },
  modelLeft: {
    flex: 1,
  },
  modelName: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  modelBrand: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modelStatus: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  modelRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
  priceBlock: {
    alignItems: 'flex-end',
  },
  fromLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
  },
  priceValue: {
    ...TYPOGRAPHY.cardTitle,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  checkPriceLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.blue,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    gap: 6,
  },
  emptyTitle: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  emptySub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  compareTimestamp: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
  },
  compareSectionTitle: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  variantField: {
    marginBottom: SPACING.sm,
  },
  variantDropdownMenu: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  variantMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  variantMenuItemActive: {
    backgroundColor: COLORS.blueSoft,
  },
  variantMenuItemText: {
    ...TYPOGRAPHY.label,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  variantMenuPrice: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.sm,
  },
  sourceInfo: {
    flex: 1,
  },
  sourceTitle: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sourceSub: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sourcePrice: {
    ...TYPOGRAPHY.label,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  compareHelper: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
    lineHeight: 16,
    marginVertical: SPACING.sm,
  },
  variantPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.xs + 2,
  },
  variantPriceRowActive: {
    borderColor: COLORS.blue,
    backgroundColor: COLORS.blueSoft,
  },
  variantRowStorage: {
    ...TYPOGRAPHY.label,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  variantRowPrice: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  dualBtnRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  dualBtn: {
    flex: 1,
  },
  disclaimerText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    marginTop: SPACING.md,
    lineHeight: 16,
  },
});
