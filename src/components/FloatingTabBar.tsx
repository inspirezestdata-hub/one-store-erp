import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../context/AuthContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { GlassChrome } from './GlassChrome';
import { RADII, SHADOWS, ThemeColors } from '../theme/tokens';

export interface FloatingTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  navigateToTab: (routeKey: string) => void;
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      left: 14,
      right: 14,
      borderRadius: RADII.xl + 4,
      ...SHADOWS.card,
    },
    dockGlassShell: {
      borderRadius: RADII.xl + 4,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderTopColor: COLORS.glassRimTop,
      overflow: 'hidden',
    },
    barSurface: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-around',
      paddingTop: 8,
      paddingBottom: 8,
      paddingHorizontal: 8,
      height: 68,
    },
    tabItem: {
      flex: 1,
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
    },
    iconPill: {
      paddingHorizontal: 14,
      paddingVertical: 5,
      borderRadius: RADII.sm,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    tabLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textMuted,
    },
    scanSlot: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingBottom: 2,
    },
    scanFabRing: {
      marginTop: -28,
      marginBottom: 3,
      borderRadius: 30,
      padding: 4,
      backgroundColor: COLORS.surfaceStrong,
      borderWidth: 1,
      borderColor: COLORS.glassRimTop,
      ...SHADOWS.scanFab,
    },
    scanFab: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: COLORS.blue,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scanLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.blue,
    },
  });

export function FloatingTabBar({ state, navigateToTab }: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { hasFeature } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const canSeeSales =
    hasFeature('assisted_billing') ||
    hasFeature('sales_returns') ||
    hasFeature('stock_check') ||
    hasFeature('emi_calculator') ||
    hasFeature('offers_pricing');

  const canSeeWork = hasFeature('my_work') || hasFeature('enquiries');
  const canScan = hasFeature('smart_scan');

  const currentRouteName = state.routes[state.index]?.name ?? 'index';

  const handleSelectTab = (name: string) => {
    Haptics.selectionAsync().catch(() => {});
    const targetRoute = state.routes.find((r) => r.name === name);
    if (!targetRoute) return;

    const nestedState = (
      targetRoute as {
        state?: { index?: number; routes?: { name: string }[] };
      }
    ).state;
    const nestedIndex = nestedState?.index ?? 0;
    const nestedActiveName = nestedState?.routes?.[nestedIndex]?.name;

    if (
      nestedIndex > 0 ||
      (nestedActiveName !== undefined && nestedActiveName !== 'index') ||
      (currentRouteName === name && name !== 'index')
    ) {
      const rootHref =
        name === 'index'
          ? '/'
          : name === 'sales'
            ? '/sales'
            : name === 'work'
              ? '/work'
              : '/apps';
      router.navigate(rootHref);
      return;
    }

    if (currentRouteName !== name) {
      navigateToTab(targetRoute.key);
    }
  };

  const openSmartScan = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    router.push('/scan');
  };

  const renderTabButton = (
    routeName: string,
    label: string,
    iconName: keyof typeof Ionicons.glyphMap,
    activeColor: string
  ) => {
    const isActive = currentRouteName === routeName;
    return (
      <TouchableOpacity
        key={routeName}
        activeOpacity={0.8}
        style={styles.tabItem}
        onPress={() => handleSelectTab(routeName)}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
      >
        <View
          style={[
            styles.iconPill,
            isActive && {
              backgroundColor: colors.tabActivePill,
              borderColor: colors.blueBorder,
              borderWidth: 1,
            },
          ]}
        >
          <Ionicons
            name={iconName}
            size={20}
            color={isActive ? activeColor : colors.textMuted}
          />
        </View>
        <Text
          style={[
            styles.tabLabel,
            isActive && { color: activeColor, fontWeight: '700' },
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.container,
        { bottom: Math.max(insets.bottom, 10) },
      ]}
    >
      <View style={[StyleSheet.absoluteFill, styles.dockGlassShell]}>
        <GlassChrome intensity={64} />
      </View>

      <View style={styles.barSurface}>
        {renderTabButton('index', 'Home', 'home', colors.blue)}
        {canSeeSales &&
          renderTabButton('sales', 'Sales', 'cart', colors.emerald)}

        {canScan && (
          <View style={styles.scanSlot}>
            <TouchableOpacity
              activeOpacity={0.86}
              onPress={openSmartScan}
              style={styles.scanFabRing}
              accessibilityLabel="Smart Scan"
            >
              <View style={styles.scanFab}>
                <Ionicons name="scan-outline" size={23} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
            <Text style={styles.scanLabel}>Scan</Text>
          </View>
        )}

        {canSeeWork &&
          renderTabButton('work', 'My Work', 'checkbox', colors.purple)}
        {renderTabButton('apps', 'Apps', 'grid', colors.blue)}
      </View>
    </View>
  );
}
