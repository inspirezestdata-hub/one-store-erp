import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { AppButton } from '../../../components/AppButton';
import { SALES_MENU_ITEMS } from '../../../data/mockData';
import { isToolPermitted } from '../../../constants/permissions';
import { useAuth } from '../../../context/AuthContext';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

const PIPELINE_STEPS = ['Scan', 'Product', 'Cart', 'Customer', 'Payment'];

export default function SalesScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { hasFeature } = useAuth();
  const { cartTotal, cart, openModal } = useAppState();

  const cartItemCount = cart.reduce((sum, e) => sum + e.quantity, 0);

  const primaryGroup = SALES_MENU_ITEMS.filter(
    (i) =>
      ['cart-billing', 'my-billing-requests', 'quotes-billing', 'sales-returns'].includes(i.id) &&
      isToolPermitted(i.id, hasFeature)
  );
  const catalogGroup = SALES_MENU_ITEMS.filter(
    (i) =>
      ['stock-list', 'emi-calculator', 'brand-offers'].includes(i.id) &&
      isToolPermitted(i.id, hasFeature)
  );

  const handleMenuPress = (id: string, title: string, subtitle: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (id === 'cart-billing') {
      router.push('/sales/assisted-billing');
      return;
    }
    if (id === 'stock-list') {
      router.push('/sales/stock-check');
      return;
    }
    if (id === 'emi-calculator') {
      router.push('/sales/emi-calculator');
      return;
    }
    if (id === 'brand-offers') {
      router.push('/apps/brand-offers');
      return;
    }
    openModal({ type: 'tool', toolId: id, title, subtitle });
  };

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      <PageHeader
        title="Sales"
        subtitle="POS workflow, billing requests, and stock tools."
        showBack={false}
        rightElement={
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.cartBadgePill}
            onPress={() => router.push('/sales/assisted-billing')}
          >
            <Ionicons name="cart" size={15} color={COLORS.emerald} />
            <Text style={styles.cartBadgeText}>
              ₹{cartTotal.toLocaleString('en-IN')}
            </Text>
          </TouchableOpacity>
        }
      />

      {/* Visual Pipeline Stepper */}
      <SurfaceCard style={styles.pipelineCard} noPadding>
        <View style={styles.pipelineRow}>
          {PIPELINE_STEPS.map((stepLabel, idx) => (
            <React.Fragment key={stepLabel}>
              <View style={styles.pipelineStep}>
                <View
                  style={[
                    styles.pipelineDot,
                    idx === 0 && styles.pipelineDotActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.pipelineNum,
                      idx === 0 && styles.pipelineNumActive,
                    ]}
                  >
                    {idx + 1}
                  </Text>
                </View>
                <Text style={styles.pipelineLabel}>{stepLabel}</Text>
              </View>
              {idx < PIPELINE_STEPS.length - 1 && (
                <View style={styles.pipelineLine} />
              )}
            </React.Fragment>
          ))}
        </View>
      </SurfaceCard>

      {/* Hero Ready to Sell Card */}
      <SurfaceCard variant="tintGreen" style={styles.readyCard}>
        <View style={styles.readyHeader}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.readyTitle}>Ready to sell?</Text>
            <Text style={styles.readySub}>
              {cartItemCount > 0
                ? `${cartItemCount} item(s) in active cart · ₹${cartTotal.toLocaleString('en-IN')}`
                : 'Scan a product QR or build an assisted customer bill.'}
            </Text>
          </View>
        </View>

        <View style={styles.readyCtaRow}>
          {hasFeature('smart_scan') && (
            <AppButton
              title="Scan Unit"
              icon="qr-code-outline"
              variant="secondary"
              onPress={() => router.push('/scan')}
              style={styles.readyBtnWrap}
              textStyle={{ color: COLORS.blue }}
            />
          )}
          {hasFeature('assisted_billing') && (
            <AppButton
              title="Assisted Bill"
              icon="receipt-outline"
              variant="success"
              onPress={() => router.push('/sales/assisted-billing')}
              style={styles.readyBtnWrap}
            />
          )}
        </View>
      </SurfaceCard>

      {/* Group 1: Billing & Orders */}
      {primaryGroup.length > 0 && (
        <>
          <Text style={TYPOGRAPHY.sectionTitle}>Billing &amp; Counter</Text>
          <SurfaceCard style={styles.menuCard} noPadding>
            {primaryGroup.map((item, idx) => (
              <View key={item.id}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.menuRow}
                  onPress={() =>
                    handleMenuPress(item.id, item.title, item.subtitle)
                  }
                >
                  <View
                    style={[styles.menuIconBox, { backgroundColor: item.iconBg }]}
                  >
                    <Ionicons
                      name={item.iconName as any}
                      size={20}
                      color={item.iconColor}
                    />
                  </View>
                  <View style={styles.menuTextCol}>
                    <Text style={styles.menuTitle}>{item.title}</Text>
                    <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
                {idx < primaryGroup.length - 1 && (
                  <View style={styles.divider} />
                )}
              </View>
            ))}
          </SurfaceCard>
        </>
      )}

      {/* Group 2: Stock & Schemes */}
      {catalogGroup.length > 0 && (
        <>
          <Text style={TYPOGRAPHY.sectionTitle}>Stock &amp; Offers</Text>
          <SurfaceCard style={styles.menuCard} noPadding>
            {catalogGroup.map((item, idx) => (
              <View key={item.id}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.menuRow}
                  onPress={() =>
                    handleMenuPress(item.id, item.title, item.subtitle)
                  }
                >
                  <View
                    style={[styles.menuIconBox, { backgroundColor: item.iconBg }]}
                  >
                    <Ionicons
                      name={item.iconName as any}
                      size={20}
                      color={item.iconColor}
                    />
                  </View>
                  <View style={styles.menuTextCol}>
                    <Text style={styles.menuTitle}>{item.title}</Text>
                    <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
                {idx < catalogGroup.length - 1 && (
                  <View style={styles.divider} />
                )}
              </View>
            ))}
          </SurfaceCard>
        </>
      )}
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  scrollContent: {
    gap: SPACING.md + 2,
  },
  cartBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cartBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  pipelineCard: {
    borderRadius: RADII.lg,
  },
  pipelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
  },
  pipelineStep: {
    alignItems: 'center',
    gap: 4,
  },
  pipelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pipelineDotActive: {
    backgroundColor: COLORS.blue,
  },
  pipelineNum: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    ...TYPOGRAPHY.tabular,
  },
  pipelineNumActive: {
    color: '#FFFFFF',
  },
  pipelineLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  pipelineLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: COLORS.borderStrong,
    marginHorizontal: 4,
    marginBottom: 14,
  },
  readyCard: {
    gap: SPACING.md,
  },
  readyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  readyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  readySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  readyCtaRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  readyBtnWrap: {
    flex: 1,
  },
  menuCard: {
    borderRadius: RADII.lg,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    gap: SPACING.md,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextCol: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  menuSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginLeft: 68,
  },
});
