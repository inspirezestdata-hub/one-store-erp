import React, { ComponentRef, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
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
import { SegmentedControl } from '../../../components/SegmentedControl';
import { StatusBadge } from '../../../components/StatusBadge';
import { OptionSheet } from '../../../components/OptionSheet';
import { AppButton } from '../../../components/AppButton';
import {
  DEMO_STOCK_SEARCH_CHIPS,
  ProductItem,
  StockCatalogItem,
  StockCategory,
} from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

type CategoryFilter = 'All' | StockCategory;
type SortMode =
  | 'Best Match'
  | 'Price: Low → High'
  | 'Price: High → Low'
  | 'Stock: Low → High';

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Phones',
  'Accessories',
  'Audio',
  'Smartwatch',
];

const SORT_OPTIONS: SortMode[] = [
  'Best Match',
  'Price: Low → High',
  'Price: High → Low',
  'Stock: Low → High',
];

function formatRupees(value: number) {
  return `₹${value.toLocaleString('en-IN')}`;
}

function getCategoryIcon(category: StockCategory): keyof typeof Ionicons.glyphMap {
  switch (category) {
    case 'Phones':
      return 'phone-portrait-outline';
    case 'Accessories':
      return 'hardware-chip-outline';
    case 'Audio':
      return 'headset-outline';
    case 'Smartwatch':
      return 'watch-outline';
  }
}

function toProductItem(item: StockCatalogItem): ProductItem {
  return {
    id: item.id,
    sku: item.unitNumber,
    imei: item.imei ?? item.unitNumber,
    name: item.name,
    brand: item.brand,
    storage: item.variant,
    color: item.variant,
    price: item.price,
    stockCount: item.quantity,
    emiMonthly: item.emiMonthly ?? 0,
    cashbackOffer: item.cashbackOffer ?? 'Store offer eligible',
  };
}

export default function StockCheckScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const searchInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const {
    stockItems,
    recentlyViewedStockIds,
    markStockViewed,
    stockRequests,
    cart,
    addToCart,
    showToast,
  } = useAppState();

  const [allBranches, setAllBranches] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [sortMode, setSortMode] = useState<SortMode>('Best Match');
  const [onlyRecentlyViewed, setOnlyRecentlyViewed] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [budgetCap, setBudgetCap] = useState<number | null>(null);
  const [showDemoChips, setShowDemoChips] = useState(false);

  const [activeSheet, setActiveSheet] = useState<
    'filter' | 'sort' | 'smart-search' | null
  >(null);
  const [selectedModelGroup, setSelectedModelGroup] = useState<string | null>(
    null
  );
  const [selectedUnit, setSelectedUnit] = useState<StockCatalogItem | null>(
    null
  );

  const cartCount = useMemo(
    () => cart.reduce((acc, c) => acc + c.quantity, 0),
    [cart]
  );

  const openRequestsCount = useMemo(
    () => stockRequests.filter((r) => r.status === 'Open').length,
    [stockRequests]
  );

  const branchScopedItems = useMemo(
    () =>
      allBranches ? stockItems : stockItems.filter((item) => item.isMyStore),
    [stockItems, allBranches]
  );

  const zeroStockCount = useMemo(
    () => branchScopedItems.filter((i) => i.quantity === 0).length,
    [branchScopedItems]
  );

  const lowStockCount = useMemo(
    () =>
      branchScopedItems.filter(
        (i) => i.quantity > 0 && i.quantity < i.minQuantity
      ).length,
    [branchScopedItems]
  );

  const availableBrands = useMemo(() => {
    const unique = Array.from(new Set(branchScopedItems.map((i) => i.brand)));
    return ['All', ...unique];
  }, [branchScopedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = branchScopedItems.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (selectedBrand !== 'All' && item.brand !== selectedBrand) return false;
      if (inStockOnly && item.quantity <= 0) return false;
      if (budgetCap !== null && item.price > budgetCap) return false;
      if (onlyRecentlyViewed && !recentlyViewedStockIds.includes(item.id)) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.variant.toLowerCase().includes(q) ||
        item.unitNumber.toLowerCase().includes(q) ||
        item.subcategory.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'Price: Low → High') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortMode === 'Price: High → Low') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortMode === 'Stock: Low → High') {
      return [...list].sort((a, b) => a.quantity - b.quantity);
    }
    return list;
  }, [
    branchScopedItems,
    searchQuery,
    category,
    selectedBrand,
    inStockOnly,
    budgetCap,
    onlyRecentlyViewed,
    recentlyViewedStockIds,
    sortMode,
  ]);

  const groupedPhoneModels = useMemo(() => {
    const phoneItems = filteredItems.filter((i) => i.isPhoneModel);
    const map = new Map<
      string,
      {
        name: string;
        brand: string;
        availableUnits: number;
        totalUnits: number;
        minPrice: number;
        iconBg: string;
        items: StockCatalogItem[];
      }
    >();

    phoneItems.forEach((item) => {
      const existing = map.get(item.name);
      if (existing) {
        existing.availableUnits += item.quantity > 0 ? 1 : 0;
        existing.totalUnits += item.quantity;
        existing.minPrice = Math.min(existing.minPrice, item.price);
        existing.items.push(item);
      } else {
        map.set(item.name, {
          name: item.name,
          brand: item.brand,
          availableUnits: item.quantity > 0 ? 1 : 0,
          totalUnits: item.quantity,
          minPrice: item.price,
          iconBg: item.iconBg ?? '#1E293B',
          items: [item],
        });
      }
    });

    return Array.from(map.values());
  }, [filteredItems]);

  const nonPhoneItems = useMemo(
    () => filteredItems.filter((i) => !i.isPhoneModel),
    [filteredItems]
  );

  const totalUnitsCount = useMemo(
    () => filteredItems.reduce((sum, item) => sum + item.quantity, 0),
    [filteredItems]
  );

  const activeFilterCount =
    (selectedBrand !== 'All' ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (budgetCap !== null ? 1 : 0);

  const selectedGroupItems = useMemo(() => {
    if (!selectedModelGroup) return [];
    return branchScopedItems.filter((i) => i.name === selectedModelGroup);
  }, [selectedModelGroup, branchScopedItems]);

  const handleOpenUnit = (unit: StockCatalogItem) => {
    Haptics.selectionAsync().catch(() => {});
    markStockViewed(unit.id);
    setSelectedUnit(unit);
  };

  const handleAddUnitToCart = (unit: StockCatalogItem) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    addToCart(toProductItem(unit));
    setSelectedUnit(null);
    setSelectedModelGroup(null);
    showToast(`Added ${unit.name} to cart`, 'success');
  };

  return (
    <AppScreen>
      <PageHeader
        title="Stock Check"
        subtitle="Search, check price, stock and incentives"
      />

      {/* Top 3-Segment Navigation */}
      <SegmentedControl
        value="check"
        onChange={(next) => {
          if (next === 'levels') router.push('/sales/stock-levels');
          if (next === 'requests') router.push('/sales/stock-requests');
        }}
        options={[
          { key: 'check', label: 'Stock Check' },
          { key: 'levels', label: 'Stock Levels', trailingChevron: true },
          {
            key: 'requests',
            label: `Requests${openRequestsCount > 0 ? ` (${openRequestsCount})` : ''}`,
          },
        ]}
      />

      {/* Zero & Low Stock Summary Banner */}
      <SurfaceCard style={styles.alertCard} noPadding>
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.alertRow}
          onPress={() => router.push('/sales/stock-levels')}
        >
          <View style={styles.cubeIconBox}>
            <Ionicons name="cube" size={20} color={COLORS.blue} />
          </View>
          <View style={styles.alertTextWrap}>
            <Text style={styles.alertTitle}>
              {zeroStockCount} Zero Stock · {lowStockCount} Low Stock
            </Text>
            <Text style={styles.alertSubtitle}>
              View quantities · Lowest first
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={COLORS.textSecondary}
          />
        </TouchableOpacity>
      </SurfaceCard>

      {/* Branch Switcher Card */}
      <SurfaceCard style={styles.branchCard}>
        <View style={styles.branchRow}>
          <View style={styles.branchTextWrap}>
            <Text style={styles.branchTitle}>Search stock</Text>
            <Text style={styles.branchSubtitle}>
              {allBranches ? 'All Store Branches' : 'One Store · Kottarakkara'}
            </Text>
          </View>
          <View style={styles.branchToggleWrap}>
            <Text style={styles.allBranchesLabel}>All Branches</Text>
            <Switch
              value={allBranches}
              onValueChange={(val) => {
                Haptics.selectionAsync().catch(() => {});
                setAllBranches(val);
              }}
              trackColor={{ false: COLORS.borderStrong, true: COLORS.blue }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      </SurfaceCard>

      {/* Smart Search Row */}
      <SurfaceCard style={styles.smartSearchCard} noPadding>
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.smartSearchRow}
          onPress={() => setActiveSheet('smart-search')}
        >
          <Ionicons name="search" size={18} color={COLORS.blue} />
          <Text style={styles.smartSearchTitle}>Smart Search</Text>
          <Text style={styles.smartSearchSubtitle} numberOfLines={1}>
            Find a phone for your customer
          </Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={COLORS.textSecondary}
          />
        </TouchableOpacity>
      </SurfaceCard>

      {/* Search Input + Filter Button */}
      <SearchField
        inputRef={searchInputRef}
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search model, brand or unit number..."
        filterCount={activeFilterCount}
        onFilterPress={() => setActiveSheet('filter')}
      />

      {/* Horizontal Category Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <TouchableOpacity
              key={cat}
              activeOpacity={0.85}
              style={[styles.categoryChip, active && styles.categoryChipActive]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setCategory(cat);
              }}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  active && styles.categoryChipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Stock Results Header + Sort */}
      <View style={styles.resultsHeaderRow}>
        <Text style={TYPOGRAPHY.sectionTitle}>Stock Results</Text>
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.sortDropdown}
          onPress={() => setActiveSheet('sort')}
        >
          <Text style={styles.sortDropdownText}>{sortMode}</Text>
          <Ionicons name="chevron-down" size={15} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Quick Pills: Recently Viewed & Cart */}
      <View style={styles.quickPillsRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.quickPill, onlyRecentlyViewed && styles.quickPillActive]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setOnlyRecentlyViewed((prev) => !prev);
          }}
        >
          <Ionicons
            name="time-outline"
            size={14}
            color={onlyRecentlyViewed ? '#FFFFFF' : COLORS.textSecondary}
          />
          <Text
            style={[
              styles.quickPillText,
              onlyRecentlyViewed && styles.quickPillTextActive,
            ]}
          >
            Recently Viewed
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.quickPill}
          onPress={() => router.push('/sales/assisted-billing')}
        >
          <Ionicons name="cart-outline" size={14} color={COLORS.blue} />
          <Text style={[styles.quickPillText, { color: COLORS.blue }]}>
            Cart ({cartCount})
          </Text>
        </TouchableOpacity>

        {selectedBrand !== 'All' ||
        inStockOnly ||
        budgetCap !== null ||
        onlyRecentlyViewed ||
        searchQuery.length > 0 ? (
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.clearQuickPill}
            onPress={() => {
              setSelectedBrand('All');
              setInStockOnly(false);
              setBudgetCap(null);
              setOnlyRecentlyViewed(false);
              setSearchQuery('');
            }}
          >
            <Text style={styles.clearQuickPillText}>Clear all</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Expandable Demo Model Search */}
      <TouchableOpacity
        activeOpacity={0.85}
        style={styles.demoToggleBox}
        onPress={() => setShowDemoChips((prev) => !prev)}
      >
        <View style={styles.demoToggleHeader}>
          <Ionicons
            name={showDemoChips ? 'caret-down' : 'caret-forward'}
            size={14}
            color={COLORS.textPrimary}
          />
          <Text style={styles.demoToggleTitle}>Try a model search · Demo</Text>
        </View>
        {showDemoChips ? (
          <View style={styles.demoChipList}>
            {DEMO_STOCK_SEARCH_CHIPS.map((chip) => (
              <TouchableOpacity
                key={chip}
                activeOpacity={0.8}
                style={styles.demoSampleChip}
                onPress={() => {
                  setCategory('All');
                  setSearchQuery(chip);
                }}
              >
                <Text style={styles.demoSampleChipText}>{chip}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </TouchableOpacity>

      {/* Count Caption */}
      <Text style={styles.summaryCaption}>
        {groupedPhoneModels.length} phone model
        {groupedPhoneModels.length === 1 ? '' : 's'} · {totalUnitsCount} unit
        {totalUnitsCount === 1 ? '' : 's'} · Demo stock
      </Text>

      {/* Grouped Phone Models */}
      {groupedPhoneModels.map((group) => (
        <SurfaceCard key={group.name} style={styles.itemCard} noPadding>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.modelRow}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setSelectedModelGroup(group.name);
            }}
          >
            <View style={[styles.thumbBox, { backgroundColor: COLORS.surfaceMuted }]}>
              <View
                style={[styles.phoneMiniMock, { backgroundColor: group.iconBg }]}
              >
                <Ionicons name="phone-portrait" size={22} color="#FFFFFF" />
              </View>
            </View>
            <View style={styles.modelMid}>
              <Text style={styles.itemTitle}>{group.name}</Text>
              <Text style={styles.itemBrand}>{group.brand}</Text>
              <Text style={styles.modelAvailability}>
                {group.availableUnits} available · {group.totalUnits} unit
                {group.totalUnits === 1 ? '' : 's'}
              </Text>
            </View>
            <View style={styles.modelRight}>
              <Text style={styles.fromPrice}>
                From {formatRupees(group.minPrice)}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={COLORS.textSecondary}
              />
            </View>
          </TouchableOpacity>
        </SurfaceCard>
      ))}

      {/* Individual Accessory / Audio / Smartwatch Cards */}
      {nonPhoneItems.map((item) => {
        const isZero = item.quantity === 0;
        return (
          <SurfaceCard key={item.id} style={styles.itemCard} noPadding>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.unitRow}
              onPress={() => handleOpenUnit(item)}
            >
              <View style={styles.thumbBox}>
                <Ionicons
                  name={getCategoryIcon(item.category)}
                  size={26}
                  color={COLORS.blue}
                />
              </View>
              <View style={styles.unitBody}>
                <View style={styles.unitTopLine}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <StatusBadge label={item.subcategory} tone="neutral" />
                </View>
                <Text style={styles.unitVariant}>{item.variant}</Text>
                <View style={styles.branchPill}>
                  <Ionicons name="cube" size={12} color={COLORS.blue} />
                  <Text style={styles.branchPillText} numberOfLines={1}>
                    {item.branch}
                    {item.isMyStore ? ' · My Store' : ''}
                  </Text>
                </View>
                <View style={styles.unitFooterLine}>
                  <View>
                    <Text style={styles.unitPrice}>
                      {formatRupees(item.price)}
                    </Text>
                    <Text style={styles.unitSku}>{item.unitNumber}</Text>
                  </View>
                  <StatusBadge
                    label={isZero ? 'Zero Stock' : 'In Stock'}
                    tone={isZero ? 'danger' : 'success'}
                    dot
                  />
                </View>
              </View>
            </TouchableOpacity>
          </SurfaceCard>
        );
      })}

      {groupedPhoneModels.length === 0 && nonPhoneItems.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <Ionicons name="cube-outline" size={30} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No matching stock units</Text>
          <Text style={styles.emptySub}>
            Try clearing filters or toggling All Branches.
          </Text>
        </SurfaceCard>
      ) : null}

      {/* Filter Bottom Sheet */}
      <OptionSheet
        visible={activeSheet === 'filter'}
        title="Filter Stock"
        onClose={() => setActiveSheet(null)}
        footer={
          <View style={styles.modalFooterBtns}>
            <AppButton
              title="Reset"
              variant="secondary"
              onPress={() => {
                setSelectedBrand('All');
                setInStockOnly(false);
                setBudgetCap(null);
                setActiveSheet(null);
              }}
              style={{ flex: 1 }}
            />
            <AppButton
              title="Apply"
              onPress={() => setActiveSheet(null)}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <Text style={styles.modalSectionLabel}>Brand</Text>
        <View style={styles.modalChipsWrap}>
          {availableBrands.map((brand) => {
            const active = selectedBrand === brand;
            return (
              <TouchableOpacity
                key={brand}
                style={[styles.modalChip, active && styles.modalChipActive]}
                onPress={() => setSelectedBrand(brand)}
              >
                <Text
                  style={[
                    styles.modalChipText,
                    active && styles.modalChipTextActive,
                  ]}
                >
                  {brand}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.switchOptionRow}>
          <Text style={styles.switchOptionText}>In stock items only</Text>
          <Switch
            value={inStockOnly}
            onValueChange={setInStockOnly}
            trackColor={{ false: COLORS.borderStrong, true: COLORS.blue }}
            thumbColor="#FFFFFF"
          />
        </View>
      </OptionSheet>

      {/* Sort Bottom Sheet */}
      <OptionSheet
        visible={activeSheet === 'sort'}
        title="Sort Stock Results"
        onClose={() => setActiveSheet(null)}
        selectedValue={sortMode}
        options={SORT_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
        onSelect={(val) => {
          setSortMode(val as SortMode);
          setActiveSheet(null);
        }}
      />

      {/* Smart Phone Finder Bottom Sheet */}
      <OptionSheet
        visible={activeSheet === 'smart-search'}
        title="Smart Phone Finder"
        subtitle="Pick a customer budget to narrow phone models immediately."
        onClose={() => setActiveSheet(null)}
        footer={
          <AppButton
            title="Type Custom Model Name"
            onPress={() => {
              setActiveSheet(null);
              setTimeout(() => searchInputRef.current?.focus(), 120);
            }}
          />
        }
      >
        <View style={styles.modalChipsWrap}>
          {[
            { label: 'All Budgets', val: null },
            { label: 'Under ₹50,000', val: 50000 },
            { label: 'Under ₹65,000', val: 65000 },
            { label: 'Under ₹1,25,000', val: 125000 },
          ].map((b) => {
            const active = budgetCap === b.val;
            return (
              <TouchableOpacity
                key={b.label}
                style={[styles.modalChip, active && styles.modalChipActive]}
                onPress={() => {
                  setCategory('Phones');
                  setBudgetCap(b.val);
                  setActiveSheet(null);
                }}
              >
                <Text
                  style={[
                    styles.modalChipText,
                    active && styles.modalChipTextActive,
                  ]}
                >
                  {b.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </OptionSheet>

      {/* Grouped Phone Model Units Sheet */}
      <OptionSheet
        visible={selectedModelGroup !== null}
        title={selectedModelGroup ?? 'Model Units'}
        subtitle={`${selectedGroupItems.length} unit${
          selectedGroupItems.length === 1 ? '' : 's'
        } in store`}
        onClose={() => setSelectedModelGroup(null)}
      >
        {selectedGroupItems.map((u) => (
          <View key={u.id} style={styles.groupUnitRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.groupUnitVariant}>{u.variant}</Text>
              <Text style={styles.groupUnitMeta}>
                {u.unitNumber} · {u.branch} · Incentive ₹{u.incentive}
              </Text>
              <Text style={styles.groupUnitPrice}>{formatRupees(u.price)}</Text>
            </View>
            <AppButton
              title="+ Cart"
              size="compact"
              onPress={() => handleAddUnitToCart(u)}
            />
          </View>
        ))}
      </OptionSheet>

      {/* Single Unit Details Sheet */}
      <OptionSheet
        visible={selectedUnit !== null}
        title={selectedUnit?.name ?? 'Unit Details'}
        subtitle={
          selectedUnit
            ? `${selectedUnit.brand} · ${selectedUnit.variant}`
            : undefined
        }
        onClose={() => setSelectedUnit(null)}
        footer={
          selectedUnit ? (
            <View style={styles.modalFooterBtns}>
              <AppButton
                title="Request Stock"
                variant="secondary"
                onPress={() => {
                  const u = selectedUnit;
                  setSelectedUnit(null);
                  router.push({
                    pathname: '/sales/stock-requests',
                    params: { productId: u.id },
                  });
                }}
                style={{ flex: 1 }}
              />
              <AppButton
                title="+ Add to Cart"
                onPress={() => handleAddUnitToCart(selectedUnit)}
                style={{ flex: 1 }}
              />
            </View>
          ) : null
        }
      >
        {selectedUnit ? (
          <>
            <View style={styles.detailGrid}>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>Unit Price</Text>
                <Text style={styles.detailValue}>
                  {formatRupees(selectedUnit.price)}
                </Text>
              </View>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>Staff Incentive</Text>
                <Text style={[styles.detailValue, { color: COLORS.emerald }]}>
                  {formatRupees(selectedUnit.incentive)}
                </Text>
              </View>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>Unit Code</Text>
                <Text style={styles.detailValue}>
                  {selectedUnit.unitNumber}
                </Text>
              </View>
              <View style={styles.detailBox}>
                <Text style={styles.detailLabel}>Store Qty</Text>
                <Text style={styles.detailValue}>
                  {selectedUnit.quantity} (Min {selectedUnit.minQuantity})
                </Text>
              </View>
            </View>

            {selectedUnit.cashbackOffer ? (
              <View style={styles.offerBanner}>
                <Ionicons name="gift-outline" size={16} color={COLORS.blue} />
                <Text style={styles.offerBannerText}>
                  {selectedUnit.cashbackOffer}
                </Text>
              </View>
            ) : null}
          </>
        ) : null}
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  alertCard: {
    marginBottom: SPACING.md,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: SPACING.md,
  },
  cubeIconBox: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertTextWrap: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  alertSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  branchCard: {
    marginBottom: SPACING.md,
    paddingVertical: SPACING.md,
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  branchTextWrap: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  branchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  branchSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  branchToggleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  allBranchesLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  smartSearchCard: {
    marginBottom: SPACING.md,
  },
  smartSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 13,
    gap: SPACING.sm,
  },
  smartSearchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  smartSearchSubtitle: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  chipsRow: {
    gap: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryChipActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  sortDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  sortDropdownText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  quickPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  quickPillActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  quickPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  quickPillTextActive: {
    color: '#FFFFFF',
  },
  clearQuickPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.redSoft,
  },
  clearQuickPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.redText,
  },
  demoToggleBox: {
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.borderStrong,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  demoToggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  demoToggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  demoChipList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  demoSampleChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  demoSampleChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.blue,
  },
  summaryCaption: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  itemCard: {
    marginBottom: SPACING.md,
  },
  modelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: SPACING.md,
  },
  thumbBox: {
    width: 68,
    height: 68,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneMiniMock: {
    width: 36,
    height: 50,
    borderRadius: RADII.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modelMid: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  itemBrand: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modelAvailability: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
    marginTop: 4,
  },
  modelRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fromPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  unitRow: {
    flexDirection: 'row',
    padding: SPACING.md,
    gap: SPACING.md,
  },
  unitBody: {
    flex: 1,
  },
  unitTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  unitVariant: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  branchPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: SPACING.sm,
    backgroundColor: COLORS.blueSoft,
    borderRadius: RADII.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  branchPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.blue,
  },
  unitFooterLine: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
  },
  unitPrice: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  unitSku: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 1,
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
  modalSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  modalChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  modalChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalChipActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  modalChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalChipTextActive: {
    color: '#FFFFFF',
  },
  switchOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderColor: COLORS.divider,
  },
  switchOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalFooterBtns: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  groupUnitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderColor: COLORS.divider,
  },
  groupUnitVariant: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  groupUnitMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  groupUnitPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
    ...TYPOGRAPHY.tabular,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  detailBox: {
    width: '48%',
    backgroundColor: COLORS.fieldBg,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
    ...TYPOGRAPHY.tabular,
  },
  offerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    backgroundColor: COLORS.blueSoft,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  offerBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
});
