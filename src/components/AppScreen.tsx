import React, { ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenBackground } from './ScreenBackground';
import { TopHeader } from './TopHeader';
import { COLORS, SPACING } from '../theme/tokens';

interface AppScreenProps {
  children: React.ReactNode;
  scrollRef?: React.RefObject<ComponentRef<typeof ScrollView> | null>;
  dark?: boolean;
  hideHeader?: boolean;
  hideTabSpacer?: boolean;
  keyboardAware?: boolean;
  stickyFooter?: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function AppScreen({
  children,
  scrollRef,
  dark,
  hideHeader,
  hideTabSpacer,
  keyboardAware = true,
  stickyFooter,
  contentContainerStyle,
}: AppScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = hideTabSpacer
    ? Math.max(insets.bottom, 16) + 12
    : 108 + Math.max(insets.bottom, 8);

  const scrollBody = (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: stickyFooter ? 24 : bottomPad },
        contentContainerStyle,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );

  return (
    <ScreenBackground dark={dark}>
      {!hideHeader && <TopHeader />}
      {keyboardAware ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {scrollBody}
          {stickyFooter ? (
            <View
              style={[
                styles.stickyFooter,
                {
                  paddingBottom: hideTabSpacer
                    ? Math.max(insets.bottom, 12)
                    : 88 + Math.max(insets.bottom, 8),
                },
              ]}
            >
              {stickyFooter}
            </View>
          ) : null}
        </KeyboardAvoidingView>
      ) : (
        <>
          {scrollBody}
          {stickyFooter ? (
            <View
              style={[
                styles.stickyFooter,
                {
                  paddingBottom: hideTabSpacer
                    ? Math.max(insets.bottom, 12)
                    : 88 + Math.max(insets.bottom, 8),
                },
              ]}
            >
              {stickyFooter}
            </View>
          ) : null}
        </>
      )}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  stickyFooter: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
});
