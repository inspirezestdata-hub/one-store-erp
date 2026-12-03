import React, { ComponentRef } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, RADII, SPACING } from '../theme/tokens';

interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  inputRef?: React.RefObject<ComponentRef<typeof TextInput> | null>;
  filterLabel?: string;
  filterCount?: number;
  filterActive?: boolean;
  onFilterPress?: () => void;
  onSubmitEditing?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
  inputRef,
  filterLabel,
  filterCount = 0,
  filterActive,
  onFilterPress,
  onSubmitEditing,
  style,
}: SearchFieldProps) {
  const showActiveFilter = filterActive || filterCount > 0;

  return (
    <View style={[styles.row, style]}>
      <View style={styles.inputWrap}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          returnKeyType="search"
          onSubmitEditing={onSubmitEditing}
          style={styles.input}
        />
        {value.length > 0 ? (
          <TouchableOpacity
            onPress={() => onChangeText('')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {onFilterPress ? (
        <TouchableOpacity
          activeOpacity={0.85}
          style={[
            styles.filterBtn,
            showActiveFilter && styles.filterBtnActive,
          ]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onFilterPress();
          }}
        >
          <Ionicons
            name="options-outline"
            size={16}
            color={showActiveFilter ? '#FFFFFF' : COLORS.blue}
          />
          <Text
            style={[
              styles.filterText,
              showActiveFilter && styles.filterTextActive,
            ]}
          >
            {filterLabel ?? 'Filter'}
            {filterCount > 0 ? ` (${filterCount})` : ''}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    height: 46,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
  },
  filterBtnActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
});
