import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { RADII, SHADOWS, ThemeColors } from '../theme/tokens';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightElement?: React.ReactNode;
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    container: {
      gap: 4,
      marginBottom: 12,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    leftGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    backBtn: {
      width: 42,
      height: 42,
      borderRadius: RADII.md,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderTopColor: COLORS.glassRimTop,
      alignItems: 'center',
      justifyContent: 'center',
      ...SHADOWS.soft,
    },
    titleBlock: {
      flex: 1,
      gap: 2,
    },
    subtitle: {
      fontSize: 13,
      color: COLORS.textSecondary,
      lineHeight: 18,
    },
    rightSlot: {
      flexShrink: 0,
    },
  });

export function PageHeader({
  title,
  subtitle,
  showBack = true,
  onBack,
  rightElement,
}: PageHeaderProps) {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const styles = useThemedStyles(createStyles);

  const handleBack = () => {
    Haptics.selectionAsync().catch(() => {});
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.leftGroup}>
          {showBack && (
            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.backBtn}
              onPress={handleBack}
              accessibilityLabel="Go back"
            >
              <Ionicons
                name="chevron-back"
                size={20}
                color={colors.textPrimary}
              />
            </TouchableOpacity>
          )}
          <View style={styles.titleBlock}>
            <Text style={typography.pageTitle} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={2}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {rightElement ? <View style={styles.rightSlot}>{rightElement}</View> : null}
      </View>
    </View>
  );
}
