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
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../theme/tokens';

interface FeatureGuardProps {
  feature?: FeatureKey;
  requireSuperAdmin?: boolean;
  title?: string;
  children: React.ReactNode;
}

export function FeatureGuard({
  feature,
  requireSuperAdmin,
  title = 'Access Restricted',
  children,
}: FeatureGuardProps) {
  const router = useRouter();
  const { isSuperAdmin, hasFeature } = useAuth();

  const allowed = requireSuperAdmin
    ? isSuperAdmin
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
          <Ionicons name="lock-closed" size={26} color={COLORS.red} />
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

const styles = StyleSheet.create({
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
