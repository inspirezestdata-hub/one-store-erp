import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppScreen } from './AppScreen';
import { PageHeader } from './PageHeader';
import { SurfaceCard } from './SurfaceCard';
import { AppButton } from './AppButton';
import { FeatureKey } from '../constants/permissions';
import { useAuth } from '../context/AuthContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../theme/tokens';

interface FeatureGuardProps {
  feature?: FeatureKey;
  requireSuperAdmin?: boolean;
  requireAdminOrOwner?: boolean;
  title?: string;
  children: React.ReactNode;
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
    card: {
      alignItems: 'center',
      paddingVertical: SPACING.xxl,
      gap: SPACING.md,
    },
    iconBox: {
      width: 54,
      height: 54,
      borderRadius: RADII.lg,
      backgroundColor: COLORS.redSoft,
      borderWidth: 1,
      borderColor: COLORS.redBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heading: {
      ...TYPOGRAPHY.sectionTitle,
      color: COLORS.textPrimary,
    },
    body: {
      ...TYPOGRAPHY.caption,
      color: COLORS.textSecondary,
      textAlign: 'center',
      lineHeight: 19,
    },
  });

export function FeatureGuard({
  feature,
  requireSuperAdmin,
  requireAdminOrOwner,
  title = 'Access Restricted',
  children,
}: FeatureGuardProps) {
  const router = useRouter();
  const { isSuperAdmin, isAdminOrOwner, hasFeature } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const allowed = requireSuperAdmin
    ? isSuperAdmin
    : requireAdminOrOwner
      ? isAdminOrOwner
      : feature
        ? hasFeature(feature)
        : true;

  if (allowed) {
    return <>{children}</>;
  }

  return (
    <AppScreen>
      <PageHeader title={title} />
      <SurfaceCard style={styles.card}>
        <View style={styles.iconBox}>
          <Ionicons name="lock-closed" size={26} color={colors.red} />
        </View>
        <Text style={styles.heading}>Permission Required</Text>
        <Text style={styles.body}>
          This module is not enabled for your assigned role. Contact your Super
          Admin (Owner) to request access.
        </Text>
        <AppButton
          title="Back to Home"
          variant="secondary"
          onPress={() => router.replace('/')}
          fullWidth
        />
      </SurfaceCard>
    </AppScreen>
  );
}
