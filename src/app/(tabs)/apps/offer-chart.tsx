import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { StatusBadge } from '../../../components/StatusBadge';
import { AppButton } from '../../../components/AppButton';
import {
  OFFER_CATALOG_UNITS,
  UnitOfferDetail,
} from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

type OfferCategory = UnitOfferDetail['category'];

const OFFER_CATEGORIES: OfferCategory[] = [
  'EMI',
  'Buyback',
  'Upgrade',
  'Card',
  'Cashback',
  'Other',
];

export default function OfferChartScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const params = useLocalSearchParams<{ unitId?: string; sample?: string }>();

  const unit = useMemo(
    () =>
      OFFER_CATALOG_UNITS.find((u) => u.unitId === params.unitId) ??
      OFFER_CATALOG_UNITS[0],
    [params.unitId]
  );

  const { showToast } = useAppState();
  const [sampleEnabled, setSampleEnabled] = useState(params.sample === '1');
  const [dateFilter, setDateFilter] = useState<'current' | 'other'>('current');
  const [selectedCategory, setSelectedCategory] =
    useState<OfferCategory | null>(null);

  const activeOffers = useMemo(() => {
    if (!sampleEnabled) return [];
    return unit.sampleOffers.filter((o) =>
      dateFilter === 'current' ? o.isCurrent : !o.isCurrent
    );
  }, [sampleEnabled, unit, dateFilter]);

  const currentTotalCount = useMemo(() => {
    if (!sampleEnabled) return 0;
    return unit.sampleOffers.filter((o) => o.isCurrent).length;
  }, [sampleEnabled, unit]);

  const categoryCounts = useMemo(() => {
    const map: Record<OfferCategory, number> = {
      EMI: 0,
      Buyback: 0,
      Upgrade: 0,
      Card: 0,
      Cashback: 0,
      Other: 0,
    };
    activeOffers.forEach((o) => {
      map[o.category] += 1;
    });
    return map;
  }, [activeOffers]);

  const visibleOffers = useMemo(() => {
    if (!selectedCategory) return activeOffers;
    return activeOffers.filter((o) => o.category === selectedCategory);
  }, [activeOffers, selectedCategory]);

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      <PageHeader
        title="Offer chart"
        subtitle="EMI, buyback, upgrade and card schemes"
      />

      {/* Hero Unit Card */}
      <SurfaceCard variant="tintBlue" style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <StatusBadge label={unit.unitId} tone="info" />
          <Text style={styles.unitBrand}>{unit.brand}</Text>
        </View>
        <Text style={styles.unitName}>{unit.name}</Text>
        <View style={styles.heroBottomRow}>
          <Text style={styles.unitVariant}>{unit.variant}</Text>
          <Text style={styles.unitPrice}>
            ₹{unit.price.toLocaleString('en-IN')}
          </Text>
        </View>
      </SurfaceCard>

        {/* Info Strip */}
        <View style={styles.infoBanner}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color={COLORS.blue}
          />
          <Text style={styles.infoBannerText}>
            Store-configured offers · Confirm eligibility and terms
          </Text>
        </View>

        {/* Date Toggle */}
        <View style={styles.dateRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.datePill,
              dateFilter === 'current' && styles.datePillActive,
            ]}
            onPress={() => setDateFilter('current')}
          >
            <Text
              style={[
                styles.datePillText,
                dateFilter === 'current' && styles.datePillTextActive,
              ]}
            >
              Current ({currentTotalCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.datePill,
              dateFilter === 'other' && styles.datePillActive,
            ]}
            onPress={() => setDateFilter('other')}
          >
            <Text
              style={[
                styles.datePillText,
                dateFilter === 'other' && styles.datePillTextActive,
              ]}
            >
              Other dates / disabled
            </Text>
          </TouchableOpacity>
        </View>

        {/* Balanced 3x2 Category Filter Grid */}
        <View style={styles.chipsGrid}>
          {OFFER_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                activeOpacity={0.8}
                style={[styles.catChip, isSelected && styles.catChipSelected]}
                onPress={() =>
                  setSelectedCategory((prev) => (prev === cat ? null : cat))
                }
              >
                <Text
                  style={[
                    styles.catLabel,
                    isSelected && styles.catTextSelected,
                  ]}
                >
                  {cat}
                </Text>
                <View
                  style={[
                    styles.catBadge,
                    isSelected && styles.catBadgeSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.catCount,
                      isSelected && styles.catTextSelected,
                    ]}
                  >
                    {categoryCounts[cat]}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Empty or Offers List */}
        {visibleOffers.length === 0 ? (
          <SurfaceCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No current offers configured</Text>
            <Text style={styles.emptySubtitle}>
              Ask your manager to add the approved scheme, or view a sample
              chart below.
            </Text>
          </SurfaceCard>
        ) : (
          <View style={styles.offersList}>
            {visibleOffers.map((offer) => (
              <SurfaceCard key={offer.id} style={styles.offerRowCard}>
                <View style={styles.offerTop}>
                  <StatusBadge label={offer.category} tone="info" />
                  <Text style={styles.offerBenefit}>{offer.benefit}</Text>
                </View>
                <Text style={styles.offerTitle}>{offer.title}</Text>
                <Text style={styles.offerTerms}>{offer.terms}</Text>
              </SurfaceCard>
            ))}
          </View>
        )}

        {/* Bottom Actions */}
        <View style={styles.bottomActionsRow}>
          <AppButton
            title="Refresh"
            icon="refresh"
            variant="secondary"
            onPress={() => showToast('Offer schemes refreshed', 'info')}
            style={{ flex: 1 }}
          />
          <AppButton
            title="EMI Calculator"
            icon="calculator-outline"
            variant="soft"
            onPress={() =>
              router.push({
                pathname: '/sales/emi-calculator',
                params: { initialPrice: String(unit.price) },
              })
            }
            style={{ flex: 1.4 }}
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.sampleLinkPill}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setSampleEnabled((v) => !v);
          }}
        >
          <Ionicons name="sparkles-outline" size={15} color={COLORS.blue} />
          <Text style={styles.sampleLinkText}>
            {sampleEnabled ? 'Hide sample chart' : 'View sample chart'}
          </Text>
        </TouchableOpacity>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  scrollContent: {
    gap: SPACING.md + 2,
  },
  heroCard: {
    gap: 8,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unitBrand: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  unitName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  heroBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  unitVariant: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  unitPrice: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.emerald,
    ...TYPOGRAPHY.tabular,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoBannerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  datePill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  datePillActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  datePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  datePillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  chipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  catChip: {
    width: '31.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipSelected: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  catLabel: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  catBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  catBadgeSelected: {
    backgroundColor: '#1E40AF',
  },
  catCount: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.blue,
    ...TYPOGRAPHY.tabular,
  },
  catTextSelected: {
    color: '#FFFFFF',
  },
  emptyCard: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  offersList: {
    gap: SPACING.sm + 2,
  },
  offerRowCard: {
    gap: 4,
  },
  offerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  offerBenefit: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.emerald,
  },
  offerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  offerTerms: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  bottomActionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  sampleLinkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sampleLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
});
