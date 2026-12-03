import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { SearchField } from '../../../components/SearchField';
import { StatusBadge } from '../../../components/StatusBadge';
import { OptionSheet } from '../../../components/OptionSheet';
import { AppButton } from '../../../components/AppButton';
import { AppInput } from '../../../components/AppInput';
import { StockCatalogItem, StockCategory } from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

type StockBucket = 'all' | 'zero' | 'low';

const CATEGORY_FILTERS: ('All' | StockCategory)[] = [
  'All',
  'Phones',
  'Accessories',
  'Audio',
  'Smartwatch',
];

export default function StockLevelsScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { stockItems, addStockRequest, showToast } = useAppState();

  const [allBranches, setAllBranches] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [bucket, setBucket] = useState<StockBucket>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | StockCategory>(
    'All'
  );
  const [qtyAsc, setQtyAsc] = useState(true);
  const [showFilterModal, setShowFilterModal] = useState(false);

  const [requestTarget, setRequestTarget] = useState<StockCatalogItem | null>(
    null
  );
  const [requestQty, setRequestQty] = useState('2');
  const [requestNote, setRequestNote] = useState('');

  const branchItems = useMemo(
    () =>
      allBranches ? stockItems : stockItems.filter((item) => item.isMyStore),
    [stockItems, allBranches]
  );

  const searchedAndCategorized = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchItems.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.variant.toLowerCase().includes(q) ||
        item.subcategory.toLowerCase().includes(q)
      );
    });
  }, [branchItems, searchQuery, categoryFilter]);

  const counts = useMemo(() => {
    const zero = searchedAndCategorized.filter((i) => i.quantity === 0).length;
    const low = searchedAndCategorized.filter(
      (i) => i.quantity > 0 && i.quantity < i.minQuantity
    ).length;
    return {
      all: searchedAndCategorized.length,
      zero,
      low,
    };
  }, [searchedAndCategorized]);

  const visibleItems = useMemo(() => {
    const filtered = searchedAndCategorized.filter((item) => {
      if (bucket === 'zero') return item.quantity === 0;
      if (bucket === 'low') {
        return item.quantity > 0 && item.quantity < item.minQuantity;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (a.quantity !== b.quantity) {
        return qtyAsc ? a.quantity - b.quantity : b.quantity - a.quantity;
      }
      return (a.isPhoneModel ? 1 : 0) - (b.isPhoneModel ? 1 : 0);
    });
  }, [searchedAndCategorized, bucket, qtyAsc]);

  const openRequestSheet = (item: StockCatalogItem) => {
    const deficit = Math.max(1, item.minQuantity - item.quantity);
    setRequestTarget(item);
    setRequestQty(String(deficit));
    setRequestNote(`Restock to reach minimum (${item.minQuantity})`);
  };

  const handleConfirmRequest = () => {
    if (!requestTarget) return;
    const parsedQty = Math.max(1, parseInt(requestQty, 10) || 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const created = addStockRequest({
      productId: requestTarget.id,
      productName: requestTarget.name,
      variant: requestTarget.variant,
      branch: requestTarget.branch,
      requestedQty: parsedQty,
      notes: requestNote,
    });
    setRequestTarget(null);
    showToast(
      `Requested ${created.requestedQty}x ${created.productName}`,
      'success'
    );
    router.push('/sales/stock-requests');
  };

  return (
    <AppScreen>
      <PageHeader
        title="Stock Levels"
        subtitle="Zero stock first. Lowest quantities at a glance."
      />

      {/* Branch Card */}
      <SurfaceCard style={styles.branchCard}>
        <View style={styles.branchRow}>
          <View style={styles.branchLeft}>
            <Text style={styles.branchTitle}>
              {allBranches ? 'All Store Branches' : 'One Store · Kottarakkara'}
            </Text>
            <Text style={styles.branchSub}>Each branch counted separately</Text>
          </View>
          <View style={styles.switchWrap}>
            <Text style={styles.allBranchesText}>All Branches</Text>
            <Switch
              value={allBranches}
              onValueChange={(v) => {
                Haptics.selectionAsync().catch(() => {});
                setAllBranches(v);
              }}
              trackColor={{ false: COLORS.borderStrong, true: COLORS.blue }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      </SurfaceCard>

      {/* Search + Filter */}
      <SearchField
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Product, model, brand..."
        filterActive={categoryFilter !== 'All'}
        filterCount={categoryFilter !== 'All' ? 1 : 0}
        onFilterPress={() => setShowFilterModal(true)}
      />

      {/* 3-Column Summary Metric Tiles */}
      <View style={styles.tilesRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.metricTile, bucket === 'all' && styles.metricTileActive]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setBucket('all');
          }}
        >
          <Text style={styles.metricTileLabel}>All</Text>
          <Text style={styles.metricTileNumber}>{counts.all}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[
            styles.metricTile,
            bucket === 'zero' && styles.metricTileActive,
          ]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setBucket('zero');
          }}
        >
          <Text style={styles.metricTileLabel}>Zero Stock</Text>
          <Text
            style={[
              styles.metricTileNumber,
              counts.zero > 0 && { color: COLORS.red },
            ]}
          >
            {counts.zero}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.metricTile, bucket === 'low' && styles.metricTileActive]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setBucket('low');
          }}
        >
          <Text style={styles.metricTileLabel}>Low Stock</Text>
          <Text
            style={[
              styles.metricTileNumber,
              counts.low > 0 && { color: COLORS.amberText },
            ]}
          >
            {counts.low}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Count & Sort Row */}
      <View style={styles.countSortRow}>
        <Text style={styles.productsCountText}>
          {visibleItems.length} product{visibleItems.length === 1 ? '' : 's'}
        </Text>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.sortPill}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setQtyAsc((prev) => !prev);
          }}
        >
          <Ionicons name="stats-chart" size={14} color={COLORS.blue} />
          <Text style={styles.sortLabel}>
            {qtyAsc ? 'Qty: Low → High' : 'Qty: High → Low'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Product Stock Cards */}
      {visibleItems.map((item) => {
        const isZero = item.quantity === 0;
        const isLow = item.quantity > 0 && item.quantity < item.minQuantity;
        const deficit = Math.max(0, item.minQuantity - item.quantity);

        return (
          <SurfaceCard key={item.id} style={styles.stockCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.itemIconBox}>
                <Ionicons
                  name={item.isPhoneModel ? 'phone-portrait' : 'cube'}
                  size={22}
                  color={COLORS.blue}
                />
              </View>

              <View style={styles.itemMidCol}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemVariant}>{item.variant}</Text>
                <Text style={styles.itemSubcat}>{item.subcategory}</Text>
                <View style={styles.branchRowMini}>
                  <Ionicons name="cube" size={12} color={COLORS.blue} />
                  <Text style={styles.branchNameMini}>{item.branch}</Text>
                </View>
              </View>

              <View style={styles.qtyCol}>
                <Text
                  style={[
                    styles.qtyBigNum,
                    {
                      color: isZero
                        ? COLORS.red
                        : isLow
                          ? COLORS.amberText
                          : COLORS.emerald,
                    },
                  ]}
                >
                  {item.quantity}
                </Text>
                <Text style={styles.inStockCaption}>in stock</Text>
                <StatusBadge
                  label={isZero ? 'Zero Stock' : isLow ? 'Low Stock' : 'Healthy'}
                  tone={isZero ? 'danger' : isLow ? 'warning' : 'success'}
                  style={{ marginTop: 6 }}
                />
              </View>
            </View>

            <View style={styles.thresholdSection}>
              <View style={styles.thresholdRow}>
                <Text style={styles.thresholdAvailable}>
                  {item.quantity} available
                </Text>
                <Text style={styles.thresholdMin}>
                  Minimum{' '}
                  <Text style={styles.thresholdMinBold}>{item.minQuantity}</Text>
                </Text>
              </View>
              {deficit > 0 ? (
                <Text
                  style={[
                    styles.deficitText,
                    isZero && { color: COLORS.redText },
                  ]}
                >
                  {deficit} more to reach minimum
                </Text>
              ) : null}
            </View>

            <View style={styles.cardFooterRow}>
              <Text style={styles.footerPrompt}>Need stock for this store?</Text>
              <AppButton
                title="Request Stock"
                icon="add"
                variant="secondary"
                size="compact"
                onPress={() => openRequestSheet(item)}
              />
            </View>
          </SurfaceCard>
        );
      })}

      {visibleItems.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <Ionicons
            name="checkmark-done-circle-outline"
            size={30}
            color={COLORS.emerald}
          />
          <Text style={styles.emptyTitle}>No products in this bucket</Text>
          <Text style={styles.emptySub}>
            Switch back to All or adjust your search query.
          </Text>
        </SurfaceCard>
      ) : null}

      {/* Category Filter Sheet */}
      <OptionSheet
        visible={showFilterModal}
        title="Filter by Category"
        onClose={() => setShowFilterModal(false)}
        selectedValue={categoryFilter}
        options={CATEGORY_FILTERS.map((cat) => ({ value: cat, label: cat }))}
        onSelect={(val) => {
          setCategoryFilter(val as 'All' | StockCategory);
          setShowFilterModal(false);
        }}
      />

      {/* Quick Request Stock Sheet */}
      <OptionSheet
        visible={requestTarget !== null}
        title="Request Stock"
        subtitle={
          requestTarget
            ? `${requestTarget.name} · ${requestTarget.variant}`
            : undefined
        }
        onClose={() => setRequestTarget(null)}
        footer={
          <View style={styles.modalFooterBtns}>
            <AppButton
              title="Cancel"
              variant="secondary"
              onPress={() => setRequestTarget(null)}
              style={{ flex: 1 }}
            />
            <AppButton
              title="Send Request"
              onPress={handleConfirmRequest}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <AppInput
          label="Quantity to request"
          required
          value={requestQty}
          onChangeText={setRequestQty}
          keyboardType="number-pad"
          placeholder="e.g. 2"
        />
        <AppInput
          label="Note for Warehouse / Store Lead"
          value={requestNote}
          onChangeText={setRequestNote}
          multiline
          placeholder="Urgency or transfer source..."
        />
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  branchCard: {
    marginBottom: SPACING.md,
    paddingVertical: SPACING.md,
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  branchLeft: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  branchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  branchSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  allBranchesText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  tilesRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  metricTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricTileActive: {
    borderColor: COLORS.blue,
    backgroundColor: COLORS.blueSoft,
  },
  metricTileLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  metricTileNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
    ...TYPOGRAPHY.tabular,
  },
  countSortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  productsCountText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    ...TYPOGRAPHY.tabular,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sortLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
  stockCard: {
    marginBottom: SPACING.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  itemIconBox: {
    width: 44,
    height: 44,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemMidCol: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  itemVariant: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemSubcat: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  branchRowMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
  },
  branchNameMini: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  qtyCol: {
    alignItems: 'flex-end',
  },
  qtyBigNum: {
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 28,
    ...TYPOGRAPHY.tabular,
  },
  inStockCaption: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  thresholdSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderColor: COLORS.divider,
  },
  thresholdRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  thresholdAvailable: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  thresholdMin: {
    fontSize: 13,
    color: COLORS.textSecondary,
    ...TYPOGRAPHY.tabular,
  },
  thresholdMinBold: {
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  deficitText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.amberText,
    marginTop: 4,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderColor: COLORS.divider,
    gap: SPACING.sm,
  },
  footerPrompt: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  modalFooterBtns: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
});
