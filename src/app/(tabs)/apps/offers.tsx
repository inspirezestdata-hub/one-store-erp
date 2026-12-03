import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { SearchField } from '../../../components/SearchField';
import { OFFER_CATALOG_UNITS } from '../../../data/mockData';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

export default function OffersListScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const params = useLocalSearchParams<{ sample?: string }>();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return OFFER_CATALOG_UNITS;
    return OFFER_CATALOG_UNITS.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.variant.toLowerCase().includes(q) ||
        u.unitId.toLowerCase().includes(q) ||
        u.brand.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      <PageHeader
        title="Offers"
        subtitle="Select a product to explain available schemes"
      />

      <SearchField
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search product, variant or unit ID..."
        style={{ marginBottom: 0 }}
      />

      <View style={styles.listWrap}>
        {filteredUnits.map((unit) => (
          <TouchableOpacity
            key={unit.unitId}
            activeOpacity={0.82}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push({
                pathname: '/apps/offer-chart',
                params: {
                  unitId: unit.unitId,
                  sample: params.sample === '1' ? '1' : '0',
                },
              });
            }}
          >
            <SurfaceCard style={styles.unitCard} noPadding>
              <View style={styles.unitRow}>
                <View style={styles.unitIconBox}>
                  <Ionicons
                    name="phone-portrait-outline"
                    size={20}
                    color={COLORS.blue}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.unitName}>{unit.name}</Text>
                  <Text style={styles.unitMeta}>
                    {unit.variant} · {unit.unitId}
                  </Text>
                </View>
                <View style={styles.unitRight}>
                  <Text style={styles.unitPrice}>
                    ₹{unit.price.toLocaleString('en-IN')}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={COLORS.textMuted}
                  />
                </View>
              </View>
            </SurfaceCard>
          </TouchableOpacity>
        ))}
      </View>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
  },
  listWrap: {
    gap: SPACING.sm + 2,
  },
  unitCard: {
    borderRadius: RADII.lg,
  },
  unitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md + 2,
    gap: SPACING.md,
  },
  unitIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  unitMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  unitRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unitPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.emerald,
    ...TYPOGRAPHY.tabular,
  },
});
