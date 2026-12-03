import { useCallback, useState } from 'react';
import { RefreshControlProps } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useAppState } from '../state/AppContext';

/**
 * Shared pull-to-refresh hook that syncs live auth/role session state,
 * runs an optional screen-specific refresh handler, and provides unified
 * native RefreshControl props across iOS and Android.
 */
export function usePullToRefresh(
  onRefresh?: () => Promise<void> | void,
  options?: { dark?: boolean; showFeedback?: boolean }
) {
  const { refreshSession } = useAuth();
  const { showToast, refreshData } = useAppState();
  const { colors, isDark } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const useDarkSpinner = Boolean(options?.dark) || isDark;
  const showFeedback = Boolean(options?.showFeedback);

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    Haptics.selectionAsync().catch(() => {});
    try {
      const minSpin = new Promise((resolve) => setTimeout(resolve, 420));
      await Promise.all([
        refreshSession(),
        refreshData(),
        Promise.resolve(onRefresh?.()),
        minSpin,
      ]);
      if (showFeedback) {
        showToast('Screen refreshed.', 'info');
      }
    } catch {
      showToast('Could not refresh data. Please try again.', 'error');
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, refreshSession, refreshData, onRefresh, showFeedback, showToast]);

  const controlProps: RefreshControlProps = {
    refreshing,
    onRefresh: handleRefresh,
    tintColor: useDarkSpinner ? colors.scanBracket : colors.blue,
    colors: [colors.blue, colors.emerald],
    progressBackgroundColor: useDarkSpinner
      ? colors.scanSurfaceElevated
      : colors.spinnerBg,
  };

  return { refreshing, onRefresh: handleRefresh, controlProps };
}
