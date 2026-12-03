import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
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
import { SegmentedControl } from '../../../components/SegmentedControl';
import { StatusBadge } from '../../../components/StatusBadge';
import { OptionSheet } from '../../../components/OptionSheet';
import { AppButton } from '../../../components/AppButton';
import { BrandChartItem, SAMPLE_BRAND_CHARTS } from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors } from '../../../theme/tokens';

export default function BrandOffersScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { showToast } = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<'current' | 'other'>('current');
  const [showSampleCharts, setShowSampleCharts] = useState(false);
  const [selectedChart, setSelectedChart] = useState<BrandChartItem | null>(
    null
  );

  const displayedCharts = useMemo(() => {
    if (!showSampleCharts) return [];
    const q = searchQuery.trim().toLowerCase();
    return SAMPLE_BRAND_CHARTS.filter((chart) => {
      const dateOk =
        dateFilter === 'current' ? chart.isCurrent : !chart.isCurrent;
      const queryOk =
        !q ||
        chart.brand.toLowerCase().includes(q) ||
        chart.title.toLowerCase().includes(q) ||
        chart.schemeCode.toLowerCase().includes(q);
      return dateOk && queryOk;
    });
  }, [showSampleCharts, dateFilter, searchQuery]);

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      <PageHeader
        title="Brand Offers"
        subtitle="Original brand PDF & photo scheme charts"
      />

      <SegmentedControl
        value="charts"
        onChange={(next) => {
          if (next === 'offers') router.push('/apps/offers');
        }}
        style={{ marginBottom: 0 }}
        options={[
          { key: 'charts', label: 'Brand charts' },
          { key: 'offers', label: 'Product offers' },
        ]}
      />

      {/* Demo Explorer Banner */}
      <SurfaceCard variant="tintBlue" style={styles.demoCard}>
        <View style={styles.demoTop}>
          <View style={styles.demoIconBox}>
            <Ionicons name="sparkles" size={18} color={COLORS.blue} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.demoTitle}>Try the offer demos</Text>
            <Text style={styles.demoSubtitle}>
              Preview sample brand charts and product schemes safely.
            </Text>
          </View>
        </View>
        <View style={styles.demoButtonsRow}>
          <AppButton
            title={showSampleCharts ? 'Hide charts' : 'Sample charts'}
            variant="secondary"
            size="compact"
            onPress={() => setShowSampleCharts((v) => !v)}
            style={{ flex: 1, borderColor: COLORS.blueBorder }}
          />
          <AppButton
            title="Product offers"
            variant="secondary"
            size="compact"
            onPress={() =>
              router.push({ pathname: '/apps/offers', params: { sample: '1' } })
            }
            style={{ flex: 1, borderColor: COLORS.blueBorder }}
          />
        </View>
      </SurfaceCard>

      {/* Search + Refresh Row */}
      <View style={styles.searchRefreshRow}>
        <SearchField
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search brand, model or scheme..."
          style={{ flex: 1, marginBottom: 0 }}
        />

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.refreshSquareBtn}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            showToast('Brand scheme charts synced', 'info');
          }}
          accessibilityLabel="Refresh charts"
        >
          <Ionicons name="refresh" size={19} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Date Filter Pills */}
      <View style={styles.filterPillsRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.filterPill,
            dateFilter === 'current' && styles.filterPillActive,
          ]}
          onPress={() => setDateFilter('current')}
        >
          <Text
            style={[
              styles.filterPillText,
              dateFilter === 'current' && styles.filterPillTextActive,
            ]}
          >
            Current
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.filterPill,
            dateFilter === 'other' && styles.filterPillActive,
          ]}
          onPress={() => setDateFilter('other')}
        >
          <Text
            style={[
              styles.filterPillText,
              dateFilter === 'other' && styles.filterPillTextActive,
            ]}
          >
            Other dates / disabled
          </Text>
        </TouchableOpacity>
      </View>

      {/* Charts List or Empty State */}
      {displayedCharts.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <Ionicons
              name="document-text-outline"
              size={26}
              color={COLORS.blue}
            />
          </View>
          <Text style={styles.emptyTitle}>No charts uploaded</Text>
          <Text style={styles.emptyText}>
            Ask your manager to upload a brand chart, or tap Sample charts above
            to preview.
          </Text>
        </SurfaceCard>
      ) : (
        <View style={styles.chartsList}>
          {displayedCharts.map((chart) => (
            <TouchableOpacity
              key={chart.id}
              activeOpacity={0.85}
              onPress={() => setSelectedChart(chart)}
            >
              <SurfaceCard style={styles.chartCard}>
                <View style={styles.chartRow}>
                  <StatusBadge label={chart.fileType} tone="info" />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.chartTitle}>{chart.title}</Text>
                    <Text style={styles.chartMeta}>
                      {chart.schemeCode} · {chart.validRange}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={COLORS.textMuted}
                  />
                </View>
              </SurfaceCard>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.footnotes}>
        <Text style={styles.footnoteText}>
          EMI scheme codes (such as 8/0 or 6/0) must be read with the
          brand&apos;s terms.
        </Text>
        <Text style={styles.footnoteText}>
          Uploading a file does not publish model offers automatically.
        </Text>
      </View>

      {/* Brand Chart Reader Sheet */}
      <OptionSheet
        visible={selectedChart !== null}
        title={selectedChart?.title ?? 'Brand Chart'}
        subtitle={
          selectedChart
            ? `${selectedChart.brand} Chart · ${selectedChart.schemeCode} · ${selectedChart.validRange}`
            : undefined
        }
        onClose={() => setSelectedChart(null)}
        footer={
          selectedChart ? (
            <AppButton
              title="Explore Product Offers →"
              onPress={() => {
                setSelectedChart(null);
                router.push({
                  pathname: '/apps/offers',
                  params: { sample: '1' },
                });
              }}
            />
          ) : null
        }
      >
        {selectedChart ? (
          <View style={styles.modalSummaryBox}>
            <Text style={styles.modalSummaryText}>{selectedChart.summary}</Text>
          </View>
        ) : null}
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
  },
  demoCard: {
    gap: SPACING.md,
  },
  demoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  demoIconBox: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  demoSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  demoButtonsRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  searchRefreshRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  refreshSquareBtn: {
    width: 46,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  emptyCard: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  chartsList: {
    gap: SPACING.sm + 2,
  },
  chartCard: {
    padding: SPACING.md + 2,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  chartMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  footnotes: {
    gap: 4,
    paddingHorizontal: 2,
  },
  footnoteText: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 17,
  },
  modalSummaryBox: {
    padding: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalSummaryText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
});
