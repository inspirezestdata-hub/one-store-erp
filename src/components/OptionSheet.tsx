import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { GlassChrome } from './GlassChrome';
import { RADII, SHADOWS, SPACING, ThemeColors } from '../theme/tokens';

export interface SheetOption {
  value: string;
  label: string;
  subtitle?: string;
}

interface OptionSheetProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  options?: SheetOption[];
  selectedValue?: string;
  onSelect?: (value: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: COLORS.glassBackdrop,
    },
    scrim: {
      flex: 1,
    },
    sheet: {
      backgroundColor: 'transparent',
      borderTopLeftRadius: RADII.xl,
      borderTopRightRadius: RADII.xl,
      borderTopWidth: 1,
      borderColor: COLORS.border,
      borderTopColor: COLORS.glassRimTop,
      paddingHorizontal: SPACING.xl,
      paddingTop: SPACING.sm,
      maxHeight: '86%',
      overflow: 'hidden',
      ...SHADOWS.card,
    },
    grabberRow: {
      alignItems: 'center',
      paddingVertical: 6,
    },
    grabber: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: COLORS.borderStrong,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.md,
      marginBottom: SPACING.md,
    },
    headerText: {
      flex: 1,
    },
    title: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    subtitle: {
      fontSize: 13,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    closeBtn: {
      width: 34,
      height: 34,
      borderRadius: RADII.pill,
      backgroundColor: COLORS.surfaceMuted,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      backgroundColor: COLORS.fieldBg,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      borderRadius: RADII.md,
      paddingHorizontal: SPACING.md,
      height: 44,
      marginBottom: SPACING.md,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: COLORS.textPrimary,
    },
    scrollBody: {
      paddingBottom: SPACING.sm,
    },
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: 13,
      borderRadius: RADII.md,
      backgroundColor: COLORS.fieldBg,
      borderWidth: 1,
      borderColor: COLORS.border,
      marginBottom: SPACING.sm,
      minHeight: 48,
    },
    optionRowActive: {
      backgroundColor: COLORS.blue,
      borderColor: COLORS.blue,
    },
    optionTextWrap: {
      flex: 1,
    },
    optionLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    optionLabelActive: {
      color: '#FFFFFF',
    },
    optionSub: {
      fontSize: 12,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    optionSubActive: {
      color: '#DBEAFE',
    },
    footer: {
      paddingTop: SPACING.md,
      borderTopWidth: 1,
      borderTopColor: COLORS.divider,
    },
  });

export function OptionSheet({
  visible,
  title,
  subtitle,
  onClose,
  options,
  selectedValue,
  onSelect,
  searchable,
  searchPlaceholder,
  children,
  footer,
}: OptionSheetProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [search, setSearch] = useState('');

  const filteredOptions = useMemo(() => {
    if (!options) return [];
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subtitle && o.subtitle.toLowerCase().includes(q))
    );
  }, [options, search]);

  const handleClose = () => {
    setSearch('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <BlurView intensity={22} tint="dark" style={StyleSheet.absoluteFill} />
        <TouchableOpacity
          style={styles.scrim}
          activeOpacity={1}
          onPress={handleClose}
        />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 16) + 8 },
          ]}
        >
          <GlassChrome intensity={74} tintColor={colors.glassSheetBg} />
          <View style={styles.grabberRow}>
            <View style={styles.grabber} />
          </View>

          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={styles.title}>{title}</Text>
              {subtitle ? (
                <Text style={styles.subtitle}>{subtitle}</Text>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeBtn}
              accessibilityLabel="Close dialog"
            >
              <Ionicons name="close" size={18} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {searchable && options ? (
            <View style={styles.searchWrap}>
              <Ionicons name="search" size={16} color={colors.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={searchPlaceholder ?? 'Search...'}
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
              />
              {search.length > 0 ? (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons
                    name="close-circle"
                    size={16}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}
          >
            {options
              ? filteredOptions.map((opt) => {
                  const active = opt.value === selectedValue;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      activeOpacity={0.84}
                      style={[
                        styles.optionRow,
                        active && styles.optionRowActive,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onSelect?.(opt.value);
                        setSearch('');
                        onClose();
                      }}
                    >
                      <View style={styles.optionTextWrap}>
                        <Text
                          style={[
                            styles.optionLabel,
                            active && styles.optionLabelActive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                        {opt.subtitle ? (
                          <Text
                            style={[
                              styles.optionSub,
                              active && styles.optionSubActive,
                            ]}
                          >
                            {opt.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'chevron-forward'}
                        size={18}
                        color={active ? '#FFFFFF' : colors.textMuted}
                      />
                    </TouchableOpacity>
                  );
                })
              : children}
          </ScrollView>

          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
