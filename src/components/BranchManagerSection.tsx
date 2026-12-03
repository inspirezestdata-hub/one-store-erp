import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppButton } from './AppButton';
import { AppInput } from './AppInput';
import { OptionSheet } from './OptionSheet';
import { StatusBadge } from './StatusBadge';
import { SurfaceCard } from './SurfaceCard';
import {
  formatFirebaseAuthError,
  StoreBranch,
  useAuth,
} from '../context/AuthContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { useAppState } from '../state/AppContext';
import {
  formatBranchAddress,
  formatCoordsLabel,
  getBranchCoordinates,
  openCoordinatesInMaps,
} from '../utils/branchLocation';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../theme/tokens';

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
    container: {
      gap: SPACING.md,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginBottom: SPACING.md,
    },
    iconBox: {
      width: 38,
      height: 38,
      borderRadius: RADII.md,
      backgroundColor: COLORS.blueSoft,
      borderWidth: 1,
      borderColor: COLORS.blueBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerText: {
      flex: 1,
      gap: 2,
    },
    cardTitle: {
      ...TYPOGRAPHY.cardTitle,
      color: COLORS.textPrimary,
    },
    cardSubtitle: {
      ...TYPOGRAPHY.caption,
      color: COLORS.textSecondary,
    },
    createActions: {
      gap: SPACING.sm,
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
      backgroundColor: COLORS.redSoft,
      borderWidth: 1,
      borderColor: COLORS.redBorder,
      borderRadius: RADII.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      marginBottom: SPACING.md,
    },
    errorText: {
      flex: 1,
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.redText,
    },
    listHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: SPACING.xs,
    },
    listHeading: {
      ...TYPOGRAPHY.sectionTitle,
      color: COLORS.textPrimary,
    },
    branchCard: {
      gap: SPACING.sm,
    },
    branchTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.sm,
    },
    branchTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    branchDotIcon: {
      width: 32,
      height: 32,
      borderRadius: RADII.sm,
      backgroundColor: COLORS.emeraldSoft,
      borderWidth: 1,
      borderColor: COLORS.emeraldBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    branchName: {
      flex: 1,
      fontSize: 15,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    badgeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 6,
    },
    metaText: {
      ...TYPOGRAPHY.caption,
      color: COLORS.textSecondary,
    },
    detailsBox: {
      backgroundColor: COLORS.fieldBg,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: RADII.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      gap: 4,
    },
    detailLineRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 6,
    },
    detailLineText: {
      flex: 1,
      fontSize: 12.5,
      color: COLORS.textPrimary,
      lineHeight: 17,
    },
    detailMutedText: {
      fontSize: 12,
      color: COLORS.textSecondary,
    },
    actionBar: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: SPACING.xs + 2,
      marginTop: 2,
    },
    actionBtn: {
      flex: 1,
      minWidth: 110,
    },
    sheetNote: {
      ...TYPOGRAPHY.caption,
      color: COLORS.textSecondary,
      lineHeight: 18,
      marginTop: 2,
    },
    sheetFooter: {
      flexDirection: 'row',
      gap: SPACING.sm,
    },
    footerHalf: {
      flex: 1,
    },
  });

export function BranchManagerSection() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const styles = useThemedStyles(createStyles);
  const {
    branches,
    allUsers,
    staffProfile,
    createBranch,
    renameBranch,
  } = useAuth();
  const { showToast } = useAppState();

  const [newBranchName, setNewBranchName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [renamingBranch, setRenamingBranch] = useState<StoreBranch | null>(
    null
  );
  const [renameInput, setRenameInput] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [savingRename, setSavingRename] = useState(false);

  const memberCountByBranchId = useMemo(() => {
    const counts: Record<string, number> = {};
    branches.forEach((branch) => {
      counts[branch.id] = allUsers.filter(
        (u) => u.branchId === branch.id || u.branchName === branch.name
      ).length;
    });
    return counts;
  }, [branches, allUsers]);

  const handleCreateBranch = async () => {
    if (creating) return;
    setCreateError(null);
    setCreating(true);
    try {
      const created = await createBranch(newBranchName);
      setNewBranchName('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      showToast(`Branch "${created.name}" created`, 'success');
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setCreateError(msg);
      showToast(msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  const openBranchDetails = (branchId?: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (branchId) {
      router.push({
        pathname: '/apps/branch-detail',
        params: { branchId },
      });
      return;
    }
    router.push({
      pathname: '/apps/branch-detail',
      params: { mode: 'create' },
    });
  };

  const openRenameSheet = (branch: StoreBranch) => {
    setRenamingBranch(branch);
    setRenameInput(branch.name);
    setRenameError(null);
  };

  const closeRenameSheet = () => {
    if (savingRename) return;
    setRenamingBranch(null);
    setRenameInput('');
    setRenameError(null);
  };

  const handleSaveRename = async () => {
    if (!renamingBranch || savingRename) return;
    setRenameError(null);
    setSavingRename(true);
    try {
      const nextName = renameInput.trim();
      await renameBranch(renamingBranch.id, nextName);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      showToast(`Branch renamed to "${nextName}"`, 'success');
      setRenamingBranch(null);
      setRenameInput('');
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setRenameError(msg);
      showToast(msg, 'error');
    } finally {
      setSavingRename(false);
    }
  };

  return (
    <View style={styles.container}>
      <SurfaceCard strong>
        <View style={styles.sectionHeader}>
          <View style={styles.iconBox}>
            <Ionicons name="business-outline" size={20} color={colors.blue} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.cardTitle}>Create New Branch</Text>
            <Text style={styles.cardSubtitle}>
              Quick-create a branch by name or add its full address and map pin.
            </Text>
          </View>
        </View>

        {createError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
            <Text style={styles.errorText}>{createError}</Text>
          </View>
        ) : null}

        <AppInput
          label="Branch Name"
          required
          value={newBranchName}
          onChangeText={(text) => {
            setNewBranchName(text);
            if (createError) setCreateError(null);
          }}
          placeholder="e.g. One Store · Trivandrum"
          autoCapitalize="words"
          leftIcon="storefront-outline"
          returnKeyType="done"
          onSubmitEditing={handleCreateBranch}
        />

        <View style={styles.createActions}>
          <AppButton
            title={creating ? 'Creating Branch...' : 'Quick Create Branch'}
            icon="add-circle-outline"
            onPress={handleCreateBranch}
            disabled={creating || !newBranchName.trim()}
            fullWidth
          />
          <AppButton
            title="Create with Address & Map Pin"
            icon="map-outline"
            variant="soft"
            onPress={() => openBranchDetails()}
            fullWidth
          />
        </View>
      </SurfaceCard>

      <View style={styles.listHeaderRow}>
        <Text style={styles.listHeading}>Store Branches</Text>
        <StatusBadge label={`${branches.length} active`} tone="info" />
      </View>

      {branches.map((branch) => {
        const isCurrent =
          staffProfile?.branchId === branch.id ||
          staffProfile?.branchName === branch.name;
        const memberCount = memberCountByBranchId[branch.id] ?? 0;
        const formattedAddress = formatBranchAddress(branch);
        const pinnedCoords = getBranchCoordinates(branch);
        const opsLine = [
          branch.managerName,
          branch.phone,
          branch.openingHours,
        ]
          .filter(Boolean)
          .join(' · ');

        return (
          <SurfaceCard key={branch.id} style={styles.branchCard}>
            <View style={styles.branchTopRow}>
              <View style={styles.branchTitleRow}>
                <View style={styles.branchDotIcon}>
                  <Ionicons
                    name="storefront-outline"
                    size={16}
                    color={colors.emerald}
                  />
                </View>
                <Text style={styles.branchName} numberOfLines={2}>
                  {branch.name}
                </Text>
              </View>
              {branch.code ? (
                <StatusBadge label={branch.code} tone="neutral" />
              ) : null}
            </View>

            <View style={styles.badgeRow}>
              {isCurrent ? (
                <StatusBadge label="Your Branch" tone="success" dot />
              ) : null}
              <StatusBadge
                label={pinnedCoords ? 'Location Pinned' : 'No Map Pin'}
                tone={pinnedCoords ? 'success' : 'neutral'}
                dot={Boolean(pinnedCoords)}
              />
              <StatusBadge
                label={branch.isDefault ? 'Default' : 'Custom'}
                tone={branch.isDefault ? 'info' : 'neutral'}
              />
              {allUsers.length > 0 ? (
                <Text style={styles.metaText}>
                  · {memberCount} {memberCount === 1 ? 'member' : 'members'}
                </Text>
              ) : null}
            </View>

            <View style={styles.detailsBox}>
              {formattedAddress ? (
                <View style={styles.detailLineRow}>
                  <Ionicons
                    name="location-outline"
                    size={14}
                    color={colors.blue}
                    style={{ marginTop: 2 }}
                  />
                  <Text style={styles.detailLineText}>{formattedAddress}</Text>
                </View>
              ) : (
                <Text style={styles.detailMutedText}>
                  Address not added yet — tap Details &amp; Pin to configure.
                </Text>
              )}

              {opsLine ? (
                <View style={styles.detailLineRow}>
                  <Ionicons
                    name="call-outline"
                    size={13}
                    color={colors.textSecondary}
                    style={{ marginTop: 2 }}
                  />
                  <Text style={styles.detailMutedText}>{opsLine}</Text>
                </View>
              ) : null}

              {pinnedCoords ? (
                <View style={styles.detailLineRow}>
                  <Ionicons
                    name="pin"
                    size={13}
                    color={colors.emerald}
                    style={{ marginTop: 2 }}
                  />
                  <Text style={[styles.detailMutedText, typography.tabular]}>
                    Pin: {formatCoordsLabel(pinnedCoords.latitude, pinnedCoords.longitude)}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.actionBar}>
              <AppButton
                title="Details & Pin"
                icon="location-outline"
                variant="soft"
                size="compact"
                onPress={() => openBranchDetails(branch.id)}
                style={styles.actionBtn}
              />
              <AppButton
                title="Rename"
                icon="create-outline"
                variant="secondary"
                size="compact"
                onPress={() => openRenameSheet(branch)}
                style={styles.actionBtn}
              />
              {pinnedCoords ? (
                <AppButton
                  title="Open Map"
                  icon="open-outline"
                  variant="secondary"
                  size="compact"
                  onPress={() =>
                    openCoordinatesInMaps(
                      pinnedCoords.latitude,
                      pinnedCoords.longitude,
                      branch.name
                    )
                  }
                />
              ) : null}
            </View>
          </SurfaceCard>
        );
      })}

      <OptionSheet
        visible={Boolean(renamingBranch)}
        title="Rename Branch"
        subtitle={
          renamingBranch ? `Current name: ${renamingBranch.name}` : undefined
        }
        onClose={closeRenameSheet}
        footer={
          <View style={styles.sheetFooter}>
            <View style={styles.footerHalf}>
              <AppButton
                title="Cancel"
                variant="secondary"
                onPress={closeRenameSheet}
                disabled={savingRename}
                fullWidth
              />
            </View>
            <View style={styles.footerHalf}>
              <AppButton
                title={savingRename ? 'Saving...' : 'Save Name'}
                icon="checkmark-circle-outline"
                onPress={handleSaveRename}
                disabled={savingRename || !renameInput.trim()}
                fullWidth
              />
            </View>
          </View>
        }
      >
        {renameError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
            <Text style={styles.errorText}>{renameError}</Text>
          </View>
        ) : null}

        <AppInput
          label="New Branch Name"
          required
          value={renameInput}
          onChangeText={(text) => {
            setRenameInput(text);
            if (renameError) setRenameError(null);
          }}
          placeholder="Enter updated branch name"
          autoCapitalize="words"
          leftIcon="storefront-outline"
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleSaveRename}
        />

        <Text style={styles.sheetNote}>
          Renaming syncs in real time across assigned users, store headers, and all
          transfer dropdowns.
        </Text>
      </OptionSheet>
    </View>
  );
}
