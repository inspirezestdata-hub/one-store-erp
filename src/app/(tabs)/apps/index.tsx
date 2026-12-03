import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { SearchField } from '../../../components/SearchField';
import { SegmentedControl } from '../../../components/SegmentedControl';
import { ALL_APP_TOOLS, AppTool } from '../../../data/mockData';
import { isToolPermitted } from '../../../constants/permissions';
import { useAuth } from '../../../context/AuthContext';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SHADOWS, SPACING, ThemeColors } from '../../../theme/tokens';

export default function AppsScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { openModal } = useAppState();
  const { isSuperAdmin, isAdminOrOwner, hasFeature } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'az' | 'frequent'>('az');

  useFocusEffect(
    useCallback(() => {
      return () => {
        setSearchQuery('');
        setSortMode('az');
      };
    }, [])
  );

  const displayedTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const permitted = ALL_APP_TOOLS.filter((t) =>
      isToolPermitted(t.id, hasFeature)
    );
    let list = permitted;
    if (sortMode === 'frequent') {
      list = permitted
        .filter((t) => t.frequentlyUsedRank !== undefined)
        .sort(
          (a, b) => (a.frequentlyUsedRank ?? 99) - (b.frequentlyUsedRank ?? 99)
        );
    } else {
      list = [...permitted].sort((a, b) => a.title.localeCompare(b.title));
    }

    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      );
    }
    return list;
  }, [searchQuery, sortMode, hasFeature]);

  const rows = useMemo(() => {
    const grouped: AppTool[][] = [];
    for (let i = 0; i < displayedTools.length; i += 3) {
      grouped.push(displayedTools.slice(i, i + 3));
    }
    return grouped;
  }, [displayedTools]);

  const handleOpenTool = (tool: AppTool) => {
    Haptics.selectionAsync().catch(() => {});
    if (tool.id === 'attendance-breaks') {
      router.push('/apps/attendance');
      return;
    }
    if (tool.id === 'new-sale' || tool.id === 'cart-billing') {
      router.push('/sales/assisted-billing');
      return;
    }
    if (tool.id === 'brand-offers') {
      router.push('/apps/brand-offers');
      return;
    }
    if (tool.id === 'used-phone-intake') {
      router.push('/apps/used-phone-intake');
      return;
    }
    if (tool.id === 'imei-check') {
      openModal({ type: 'imei-check' });
      return;
    }
    if (tool.id === 'service-job-entry') {
      router.push('/apps/service-job');
      return;
    }
    if (tool.id === 'enquiries') {
      router.push('/work/enquiries');
      return;
    }
    if (tool.id === 'stock-list') {
      router.push('/sales/stock-check');
      return;
    }
    if (tool.id === 'low-stock-alerts') {
      router.push('/sales/stock-levels');
      return;
    }
    if (tool.id === 'stock-transfer') {
      router.push('/sales/stock-requests');
      return;
    }
    if (tool.id === 'price-list') {
      router.push('/apps/price-list');
      return;
    }
    if (
      tool.id === 'customer-360' ||
      tool.id === 'customer-journey' ||
      tool.id === 'customers'
    ) {
      router.push('/apps/customers');
      return;
    }
    if (tool.id === 'my-work') {
      router.push('/work');
      return;
    }
    if (tool.id === 'transport') {
      router.push('/apps/stock-movement');
      return;
    }
    if (tool.id === 'emi-calculator') {
      router.push('/sales/emi-calculator');
      return;
    }
    if (tool.id === 'settings') {
      openModal({ type: 'settings' });
      return;
    }
    openModal({
      type: 'tool',
      toolId: tool.id,
      title: tool.title,
      subtitle: tool.description,
    });
  };

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      <PageHeader
        title="Apps"
        subtitle={`${displayedTools.length} work functions · ${
          sortMode === 'az' ? 'A–Z directory' : 'Frequently used'
        }`}
        showBack={false}
      />

      <SurfaceCard style={styles.controlCard} strong>
        <SearchField
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search work functions..."
          style={{ marginBottom: 0 }}
        />

        <SegmentedControl
          value={sortMode}
          onChange={setSortMode}
          style={{ marginBottom: 0 }}
          options={[
            { key: 'az', label: 'A–Z' },
            { key: 'frequent', label: 'Frequently used' },
          ]}
        />
      </SurfaceCard>

      {/* Owner Team & Role Management Entry */}
      {isSuperAdmin && (
        <SurfaceCard style={styles.ownerCard} noPadding>
          <TouchableOpacity
            activeOpacity={0.82}
            style={styles.ownerRow}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/apps/team-management');
            }}
          >
            <View style={styles.ownerIconTile}>
              <MaterialCommunityIcons
                name="shield-account-outline"
                size={22}
                color={COLORS.purple}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.ownerTitle}>Team &amp; Role Management</Text>
              <Text style={styles.ownerSub}>
                Create Admins &amp; Staff, configure Sub-Roles &amp; feature access
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={COLORS.purple}
            />
          </TouchableOpacity>
        </SurfaceCard>
      )}

      {/* Store Branches Entry (Admin & Owner) */}
      {isAdminOrOwner && (
        <SurfaceCard style={styles.branchCard} noPadding>
          <TouchableOpacity
            activeOpacity={0.82}
            style={styles.ownerRow}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/apps/branches');
            }}
          >
            <View style={styles.branchIconTile}>
              <MaterialCommunityIcons
                name="storefront-outline"
                size={22}
                color={COLORS.blue}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.branchTitle}>Store Branches</Text>
              <Text style={styles.ownerSub}>
                Manage branches, street addresses, hours &amp; map pins
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={COLORS.blue}
            />
          </TouchableOpacity>
        </SurfaceCard>
      )}

      {/* 3-Column App Grid */}
      <View style={styles.gridWrap}>
        {rows.map((row, idx) => (
          <View key={`row-${idx}`} style={styles.gridRow}>
            {row.map((tool) => (
              <TouchableOpacity
                key={tool.id}
                activeOpacity={0.8}
                style={styles.appCell}
                onPress={() => handleOpenTool(tool)}
              >
                <View style={styles.appIconTile}>
                  <MaterialCommunityIcons
                    name={tool.iconName as any}
                    size={28}
                    color={tool.iconColor}
                  />
                </View>
                <Text style={styles.appTitle} numberOfLines={2}>
                  {tool.title}
                </Text>
              </TouchableOpacity>
            ))}
            {row.length < 3 &&
              Array.from({ length: 3 - row.length }).map((_, emptyIdx) => (
                <View key={`empty-${emptyIdx}`} style={styles.appCell} />
              ))}
          </View>
        ))}
      </View>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
  scrollContent: {
    gap: SPACING.lg,
  },
  controlCard: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  ownerCard: {
    backgroundColor: COLORS.purpleSoft,
    borderColor: COLORS.purpleBorder,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
  },
  ownerIconTile: {
    width: 42,
    height: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.purple,
  },
  branchCard: {
    backgroundColor: COLORS.blueSoft,
    borderColor: COLORS.blueBorder,
  },
  branchIconTile: {
    width: 42,
    height: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  branchTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.blue,
  },
  ownerSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  gridWrap: {
    gap: SPACING.lg,
  },
  gridRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  appCell: {
    flex: 1,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  appIconTile: {
    width: 72,
    height: 72,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopColor: COLORS.glassRimTop,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  appTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 16,
  },
});
