import React, { useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { RADII, SPACING, ThemeColors } from '../theme/tokens';

interface AppInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  required?: boolean;
  error?: string | null;
  helper?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightSlot?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      marginBottom: SPACING.md,
    },
    label: {
      fontSize: 13,
      fontWeight: '600',
      color: COLORS.textPrimary,
      marginBottom: 6,
    },
    req: {
      color: COLORS.red,
    },
    fieldRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      backgroundColor: COLORS.fieldBg,
      borderRadius: RADII.md,
      paddingHorizontal: SPACING.md,
      minHeight: 46,
    },
    fieldMultiline: {
      alignItems: 'flex-start',
      paddingVertical: 10,
      minHeight: 84,
    },
    fieldDisabled: {
      backgroundColor: COLORS.surfaceMuted,
      opacity: 0.78,
    },
    input: {
      flex: 1,
      fontSize: 14,
      fontWeight: '500',
      color: COLORS.textPrimary,
      paddingVertical: 0,
    },
    inputMultiline: {
      textAlignVertical: 'top',
      minHeight: 64,
    },
    textDisabled: {
      color: COLORS.textSecondary,
    },
    rightSlot: {
      marginLeft: 4,
    },
    helperText: {
      fontSize: 12,
      color: COLORS.textMuted,
      marginTop: 5,
      lineHeight: 16,
    },
    errorText: {
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.redText,
      marginTop: 5,
    },
    selectBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: COLORS.fieldBg,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      borderTopColor: COLORS.glassRimTop,
      borderRadius: RADII.md,
      paddingHorizontal: SPACING.md,
      minHeight: 46,
      gap: SPACING.sm,
    },
    selectText: {
      flex: 1,
      fontSize: 14,
      fontWeight: '600',
      color: COLORS.textPrimary,
    },
  });

export function AppInput({
  label,
  required,
  error,
  helper,
  leftIcon,
  rightSlot,
  containerStyle,
  inputStyle,
  disabled,
  multiline,
  onFocus,
  onBlur,
  ...rest
}: AppInputProps) {
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const borderColor = error
    ? colors.red
    : focused
      ? colors.blue
      : colors.borderStrong;

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.req}> *</Text> : null}
        </Text>
      ) : null}

      <View
        style={[
          styles.fieldRow,
          multiline && styles.fieldMultiline,
          disabled && styles.fieldDisabled,
          { borderColor, borderWidth: focused || error ? 1.5 : 1 },
          inputStyle,
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={18}
            color={focused ? colors.blue : colors.textMuted}
          />
        ) : null}
        <TextInput
          {...rest}
          editable={!disabled && rest.editable !== false}
          multiline={multiline}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            disabled && styles.textDisabled,
          ]}
        />
        {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
      </View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helper ? (
        <Text style={styles.helperText}>{helper}</Text>
      ) : null}
    </View>
  );
}

interface SelectTriggerProps {
  label?: string;
  required?: boolean;
  value: string;
  placeholder?: string;
  onPress: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}

export function AppSelectTrigger({
  label,
  required,
  value,
  placeholder,
  onPress,
  containerStyle,
}: SelectTriggerProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const hasValue = Boolean(value && value.trim().length > 0);

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.req}> *</Text> : null}
        </Text>
      ) : null}
      <TouchableOpacity
        activeOpacity={0.82}
        style={styles.selectBox}
        onPress={onPress}
      >
        <Text
          style={[
            styles.selectText,
            !hasValue && { color: colors.textMuted, fontWeight: '500' },
          ]}
          numberOfLines={1}
        >
          {hasValue ? value : placeholder ?? 'Choose an option'}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}
