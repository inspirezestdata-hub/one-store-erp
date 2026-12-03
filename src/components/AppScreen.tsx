import React, { ComponentRef, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemedStyles } from '../context/ThemeContext';
import { usePullToRefresh } from '../hooks/usePullToRefresh';
import { GlassChrome } from './GlassChrome';
import { ScreenBackground } from './ScreenBackground';
import { TopHeader } from './TopHeader';
import { SPACING, ThemeColors } from '../theme/tokens';

interface AppScreenProps {
  children: React.ReactNode;
  scrollRef?: React.RefObject<ComponentRef<typeof ScrollView> | null>;
  dark?: boolean;
  hideHeader?: boolean;
  hideTabSpacer?: boolean;
  keyboardAware?: boolean;
  refreshable?: boolean;
  onRefresh?: () => Promise<void> | void;
  stickyFooter?: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    scroll: { flex: 1 },
    content: {
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.md,
    },
    stickyFooter: {
      backgroundColor: 'transparent',
      borderTopWidth: 1,
      borderTopColor: COLORS.glassRimTop,
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.md,
      overflow: 'hidden',
    },
  });

export function AppScreen({
  children,
  scrollRef,
  dark,
  hideHeader,
  hideTabSpacer,
  keyboardAware = true,
  refreshable = true,
  onRefresh,
  stickyFooter,
  contentContainerStyle,
}: AppScreenProps) {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);
  const contentBlurTargetRef = useRef<ComponentRef<typeof View> | null>(null);
  const { controlProps } = usePullToRefresh(onRefresh, { dark });
  const bottomPad = hideTabSpacer
    ? Math.max(insets.bottom, 16) + 12
    : 120 + Math.max(insets.bottom, 10);

  const mainContent = (
    <>
      <BlurTargetView ref={contentBlurTargetRef} style={styles.flex}>
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: stickyFooter ? 24 : bottomPad },
            contentContainerStyle,
          ]}
          alwaysBounceVertical={refreshable}
          overScrollMode={refreshable ? 'always' : 'auto'}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            refreshable ? <RefreshControl {...controlProps} /> : undefined
          }
        >
          {children}
        </ScrollView>
      </BlurTargetView>
      {stickyFooter ? (
        <View
          style={[
            styles.stickyFooter,
            {
              paddingBottom: hideTabSpacer
                ? Math.max(insets.bottom, 12)
                : 98 + Math.max(insets.bottom, 10),
            },
          ]}
        >
          <GlassChrome
            blurTarget={contentBlurTargetRef}
            intensity={64}
            tone={dark ? 'dark' : undefined}
          />
          {stickyFooter}
        </View>
      ) : null}
    </>
  );

  return (
    <ScreenBackground dark={dark}>
      {!hideHeader && <TopHeader blurTarget={contentBlurTargetRef} />}
      {keyboardAware ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {mainContent}
        </KeyboardAvoidingView>
      ) : (
        mainContent
      )}
    </ScreenBackground>
  );
}
