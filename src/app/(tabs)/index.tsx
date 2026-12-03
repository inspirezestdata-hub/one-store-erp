import React, { useMemo, useState } from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../components/AppScreen';
import { SurfaceCard } from '../../components/SurfaceCard';
import { SearchField } from '../../components/SearchField';
import { StatusBadge } from '../../components/StatusBadge';
import {
  HOME_GRID_ACTIONS,
  HOME_STRIP_ACTIONS,
  HomeGridAction,
} from '../../data/mockData';
import { useAppState } from '../../state/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  getPrimaryRoleLabel,
  isToolPermitted,
} from '../../constants/permissions';
import { useTheme, useThemedStyles } from '../../context/ThemeContext';
import { RADII, SHADOWS, SPACING, ThemeColors, ThemeTypography } from '../../theme/tokens';

export default function HomeScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { staffProfile, isSuperAdmin, isAdminOrOwner, hasFeature } = useAuth();
  const {
    punchedIn,
    punchInTime,
    togglePunchIn,
    drafts,
    dismissDraft,
    workItems,
    openModal,
    showToast,
  } = useAppState();

  const [searchQuery, setSearchQuery] = useState('');

  const pendingCount = useMemo(
    () => workItems.filter((w) => w.status !== 'completed').length,
    [workItems]
  );

  const overdueLead = useMemo(
    () => workItems.find((w) => w.status === 'overdue') ?? workItems[0],
    [workItems]
  );

  const featuredAction = useMemo(
    () => HOME_GRID_ACTIONS.find((a) => a.featuredGreen),
    []
  );

  const gridActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const regular = HOME_GRID_ACTIONS.filter(
      (a) => !a.featuredGreen && isToolPermitted(a.id, hasFeature)
    );
    if (!q) return regular;
    return regular.filter(
      (a) =>
        a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)
    );
  }, [searchQuery, hasFeature]);

  const stripActions = useMemo(
    () => HOME_STRIP_ACTIONS.filter((s) => isToolPermitted(s.id, hasFeature)),
    [hasFeature]
  );

  const showFeaturedBanner = useMemo(() => {
    if (!featuredAction || !hasFeature('assisted_billing')) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      featuredAction.title.toLowerCase().includes(q) ||
      featuredAction.subtitle.toLowerCase().includes(q)
    );
  }, [searchQuery, featuredAction, hasFeature]);

  const handleActionPress = (action: HomeGridAction) => {
    Haptics.selectionAsync().catch(() => {});
    if (action.id === 'new-sale') {
      router.push('/sales/assisted-billing');
      return;
    }
    if (action.id === 'brand-offers') {
      router.push('/apps/brand-offers');
      return;
    }
    if (action.id === 'used-phone-intake') {
      router.push('/apps/used-phone-intake');
      return;
    }
    if (action.id === 'imei-check') {
      openModal({ type: 'imei-check' });
      return;
    }
    if (action.id === 'service-job-entry') {
      router.push('/apps/service-job');
      return;
    }
    if (action.id === 'enquiries') {
      router.push('/work/enquiries');
      return;
    }
    if (action.id === 'stock') {
      router.push('/sales/stock-check');
      return;
    }
    if (action.id === 'price-list') {
      router.push('/apps/price-list');
      return;
    }
    if (action.id === 'customers') {
      router.push('/apps/customers');
      return;
    }
    openModal({
      type: 'tool',
      toolId: action.id,
      title: action.title,
      subtitle: action.subtitle,
    });
  };

  const handleStripPress = (id: string, title: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (id === 'transport') {
      router.push('/apps/stock-movement');
      return;
    }
    if (id === 'all-actions') {
      router.push('/apps');
      return;
    }
    if (id === 'settings') {
      openModal({ type: 'settings' });
      return;
    }
    openModal({ type: 'tool', toolId: id, title });
  };

  const actionRows = useMemo(() => {
    const rows: HomeGridAction[][] = [];
    for (let i = 0; i < gridActions.length; i += 2) {
      rows.push(gridActions.slice(i, i + 2));
    }
    return rows;
  }, [gridActions]);

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      {/* Unified Search Bar */}
      <SearchField
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search actions, tools, or settings..."
        style={styles.searchReset}
      />

      {/* Signed-in Role & Owner Control Strip */}
      {staffProfile && (
        <SurfaceCard style={styles.roleStripCard} noPadding>
          <View style={styles.roleStripInner}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.roleStripName}>{staffProfile.name}</Text>
              <Text style={styles.roleStripMeta}>
                {staffProfile.branchName}
              </Text>
            </View>
            <StatusBadge
              label={
                staffProfile.role === 'staff' && staffProfile.subRoleName
                  ? staffProfile.subRoleName
                  : getPrimaryRoleLabel(staffProfile.role)
              }
              tone={
                staffProfile.role === 'super_admin'
                  ? 'purple'
                  : staffProfile.role === 'admin'
                    ? 'info'
                    : 'success'
              }
            />
          </View>
          {isSuperAdmin && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.ownerManageFooter}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                router.push('/apps/team-management');
              }}
            >
              <View style={styles.ownerManageLeft}>
                <Ionicons name="people" size={16} color={COLORS.purple} />
                <Text style={styles.ownerManageText}>
                  Team &amp; Role Management · Admins, Staff, Sub-Roles &amp; Branches
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={15}
                color={COLORS.purple}
              />
            </TouchableOpacity>
          )}
          {!isSuperAdmin && isAdminOrOwner && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.ownerManageFooter, styles.adminManageFooter]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                router.push('/apps/branches');
              }}
            >
              <View style={styles.ownerManageLeft}>
                <Ionicons name="business" size={16} color={COLORS.blue} />
                <Text style={[styles.ownerManageText, styles.adminManageText]}>
                  Manage Store Branches · Address, Map Pin &amp; Rename
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={15}
                color={COLORS.blue}
              />
            </TouchableOpacity>
          )}
        </SurfaceCard>
      )}

      {/* Shift & Attendance Card (hidden for Super Admin / Owner) */}
      {!isSuperAdmin && hasFeature('attendance') && (
        <SurfaceCard style={styles.attendanceCard} noPadding>
          <View style={styles.attendanceInner}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.attendanceLeft}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                router.push('/apps/attendance');
              }}
            >
              <View
                style={[
                  styles.attendanceBadge,
                  {
                    backgroundColor: punchedIn
                      ? COLORS.emeraldSoft
                      : COLORS.amberSoft,
                  },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: punchedIn ? COLORS.emerald : COLORS.amber,
                    },
                  ]}
                />
              </View>
              <View style={styles.attendanceTextCol}>
                <Text style={styles.attendanceTitle}>Attendance</Text>
                <Text style={styles.attendanceSub}>
                  {punchedIn && punchInTime
                    ? `Active shift · Punched in ${punchInTime}`
                    : 'Not punched in · Tap to view shift'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.punchButton,
                { backgroundColor: punchedIn ? COLORS.blue : COLORS.emerald },
              ]}
              onPress={() => {
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                ).catch(() => {});
                togglePunchIn();
                showToast(
                  punchedIn ? 'Punched out for shift' : 'Punched in successfully',
                  'success'
                );
              }}
            >
              <Text style={styles.punchButtonText}>
                {punchedIn ? 'Punched In' : 'Punch In'}
              </Text>
            </TouchableOpacity>
          </View>
        </SurfaceCard>
      )}

        {/* Primary Hero Action: New Sale */}
        {showFeaturedBanner && featuredAction && (
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.heroShadow}
            onPress={() => handleActionPress(featuredAction)}
          >
            <View style={styles.heroCard}>
              <View style={styles.heroIconTile}>
                <Ionicons name="cart" size={24} color="#FFFFFF" />
              </View>
              <View style={styles.heroTextCol}>
                <Text style={styles.heroTitle}>{featuredAction.title}</Text>
                <Text style={styles.heroSub}>{featuredAction.subtitle}</Text>
              </View>
              {hasFeature('smart_scan') && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.heroScanPill}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    router.push('/scan');
                  }}
                >
                  <Ionicons name="qr-code-outline" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              )}
              <Ionicons name="chevron-forward" size={18} color="#D1FAE5" />
            </View>
          </TouchableOpacity>
        )}

        {/* Store Operations Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={TYPOGRAPHY.sectionTitle}>Store Operations</Text>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/apps')}
          >
            <Text style={styles.sectionLink}>All Apps →</Text>
          </TouchableOpacity>
        </View>

        {/* Balanced 2x4 Bento Grid */}
        <View style={styles.gridContainer}>
          {actionRows.map((row, rowIndex) => (
            <View key={`row-${rowIndex}`} style={styles.gridRow}>
              {row.map((action) => (
                <TouchableOpacity
                  key={action.id}
                  activeOpacity={0.82}
                  style={styles.gridCol}
                  onPress={() => handleActionPress(action)}
                >
                  <SurfaceCard style={styles.bentoCard} noPadding>
                    <View style={styles.bentoInner}>
                      <View style={styles.bentoTopRow}>
                        <View
                          style={[
                            styles.bentoIconTile,
                            {
                              backgroundColor:
                                action.iconBg ?? COLORS.blueSoft,
                            },
                          ]}
                        >
                          <Ionicons
                            name={action.iconName as any}
                            size={20}
                            color={action.iconColor}
                          />
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={15}
                          color={COLORS.textMuted}
                        />
                      </View>
                      <View style={styles.bentoTextBlock}>
                        <Text style={styles.bentoTitle} numberOfLines={1}>
                          {action.title}
                        </Text>
                        <Text style={styles.bentoSub} numberOfLines={2}>
                          {action.subtitle}
                        </Text>
                      </View>
                    </View>
                  </SurfaceCard>
                </TouchableOpacity>
              ))}
              {row.length === 1 && <View style={styles.gridCol} />}
            </View>
          ))}
        </View>

        {/* 4-Column Utilities Strip */}
        <View style={styles.stripRow}>
          {stripActions.map((item) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.82}
              style={styles.stripItemWrap}
              onPress={() => handleStripPress(item.id, item.title)}
            >
              <SurfaceCard style={styles.stripCard} noPadding>
                <View style={styles.stripInner}>
                  <View style={styles.stripIconCircle}>
                    <Ionicons
                      name={item.iconName as any}
                      size={19}
                      color={item.iconColor}
                    />
                  </View>
                  <Text style={styles.stripLabel} numberOfLines={1}>
                    {item.title}
                  </Text>
                </View>
              </SurfaceCard>
            </TouchableOpacity>
          ))}
        </View>

        {/* Today's Focus Section */}
        {(hasFeature('my_work') || hasFeature('enquiries')) && (
          <>
            <View style={styles.sectionHeaderRow}>
              <Text style={TYPOGRAPHY.sectionTitle}>Today&apos;s Focus</Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => router.push('/work')}
              >
                <Text style={styles.sectionLink}>My Work →</Text>
              </TouchableOpacity>
            </View>

            {/* Due Today Banner */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push('/work')}
            >
              <SurfaceCard variant="tintBlue" style={styles.dueCard} noPadding>
                <View style={styles.dueInner}>
                  <View style={styles.dueIconBox}>
                    <Ionicons
                      name="notifications"
                      size={20}
                      color={COLORS.amberText}
                    />
                  </View>
                  <View style={styles.dueTextCol}>
                    <View style={styles.dueTitleRow}>
                      <Text style={styles.dueTitle}>Due Today</Text>
                      <View style={styles.dueCountPill}>
                        <Text style={styles.dueCountText}>{pendingCount}</Text>
                      </View>
                    </View>
                    <Text style={styles.dueSub}>
                      {pendingCount} pending actions · Tap to review queue
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={COLORS.textSecondary}
                  />
                </View>
              </SurfaceCard>
            </TouchableOpacity>

            {/* Priority Next Action Card */}
            {overdueLead && (
              <SurfaceCard style={styles.nextActionCard} noPadding>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.nextActionInner}
                  onPress={() => router.push('/work')}
                >
                  <View style={styles.nextActionLeft}>
                    <View style={styles.leadBadgeRow}>
                      <StatusBadge label="Overdue Lead" tone="danger" />
                      <Text style={styles.leadDateText}>30 Nov · 5:30 am</Text>
                    </View>
                    <Text style={styles.nextActionName}>
                      {overdueLead.customerOrTitle}
                    </Text>
                    <Text style={styles.nextActionSub}>
                      {overdueLead.subtitle}
                    </Text>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.quickCallBtn}
                    onPress={() =>
                      overdueLead.phone &&
                      Linking.openURL(`tel:${overdueLead.phone}`)
                    }
                  >
                    <Ionicons name="call" size={16} color="#FFFFFF" />
                    <Text style={styles.quickCallText}>Call</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              </SurfaceCard>
            )}
          </>
        )}

        {/* Saved Drafts Card */}
        {drafts.length > 0 && (
          <SurfaceCard style={styles.draftCard} noPadding>
            <View style={styles.draftInner}>
              <View style={styles.draftHeader}>
                <View style={styles.draftTitleGroup}>
                  <Ionicons name="document-text" size={18} color={COLORS.blue} />
                  <Text style={styles.draftHeading}>Continue Draft</Text>
                </View>
                <StatusBadge label={`${drafts.length} saved`} tone="info" />
              </View>

              {drafts.map((draft) => (
                <View key={draft.id}>
                  <View style={styles.draftDivider} />
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.draftItemRow}
                    onPress={() => {
                      if (draft.type === 'Assisted Billing') {
                        router.push('/sales/assisted-billing');
                        return;
                      }
                      if (draft.type === 'Used Phone Intake') {
                        router.push('/apps/used-phone-intake');
                        return;
                      }
                      if (draft.type === 'Service Entry') {
                        router.push('/apps/service-job');
                        return;
                      }
                      if (draft.type === 'EMI Estimate') {
                        router.push('/sales/emi-calculator');
                        return;
                      }
                      openModal({
                        type: 'tool',
                        toolId: 'service-job-entry',
                        title: `${draft.type} #${draft.referenceCode}`,
                        subtitle: `Saved on ${draft.savedAt}`,
                      });
                    }}
                  >
                    <View style={styles.draftItemLeft}>
                      <Text style={styles.draftItemTitle}>
                        {draft.type} · #{draft.referenceCode}
                      </Text>
                      <Text style={styles.draftItemMeta}>{draft.savedAt}</Text>
                    </View>

                    <View style={styles.draftRightActions}>
                      <View style={styles.resumePill}>
                        <Text style={styles.resumePillText}>Resume</Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => dismissDraft(draft.id)}
                        style={styles.draftCloseBtn}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Ionicons
                          name="close"
                          size={18}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </SurfaceCard>
        )}
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
  },
  searchReset: {
    marginBottom: 0,
  },
  roleStripCard: {
    borderRadius: RADII.lg,
  },
  roleStripInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  roleStripName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  roleStripMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  ownerManageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.purpleSoft,
    borderTopWidth: 1,
    borderTopColor: COLORS.purpleBorder,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: 10,
  },
  ownerManageLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  ownerManageText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.purple,
  },
  adminManageFooter: {
    backgroundColor: COLORS.blueSoft,
    borderTopColor: COLORS.blueBorder,
  },
  adminManageText: {
    color: COLORS.blue,
  },
  attendanceCard: {
    borderRadius: RADII.lg,
  },
  attendanceInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  attendanceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  attendanceBadge: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  attendanceTextCol: {
    flex: 1,
    gap: 2,
  },
  attendanceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  attendanceSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  punchButton: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.md,
    justifyContent: 'center',
  },
  punchButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroShadow: {
    borderRadius: RADII.lg,
    ...SHADOWS.card,
  },
  heroCard: {
    backgroundColor: COLORS.emerald,
    borderRadius: RADII.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  heroIconTile: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.emeraldDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextCol: {
    flex: 1,
    gap: 2,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 12,
    color: '#D1FAE5',
  },
  heroScanPill: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.emeraldDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginTop: SPACING.xs,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
  gridContainer: {
    gap: SPACING.sm + 2,
  },
  gridRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  gridCol: {
    flex: 1,
  },
  bentoCard: {
    borderRadius: RADII.lg,
  },
  bentoInner: {
    padding: SPACING.md + 2,
    minHeight: 102,
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  bentoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bentoIconTile: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoTextBlock: {
    gap: 2,
  },
  bentoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  bentoSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  stripRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  stripItemWrap: {
    flex: 1,
  },
  stripCard: {
    borderRadius: RADII.md,
  },
  stripInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: 4,
    gap: 6,
  },
  stripIconCircle: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  dueCard: {
    borderRadius: RADII.lg,
  },
  dueInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md + 2,
    gap: SPACING.md,
  },
  dueIconBox: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueTextCol: {
    flex: 1,
    gap: 2,
  },
  dueTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dueTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  dueCountPill: {
    backgroundColor: COLORS.amber,
    minWidth: 22,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    ...TYPOGRAPHY.tabular,
  },
  dueSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  nextActionCard: {
    borderRadius: RADII.lg,
  },
  nextActionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md + 2,
    gap: SPACING.md,
  },
  nextActionLeft: {
    flex: 1,
    gap: 3,
  },
  leadBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  leadDateText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  nextActionName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  nextActionSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  quickCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.emerald,
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  quickCallText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  draftCard: {
    borderRadius: RADII.lg,
  },
  draftInner: {
    padding: SPACING.md + 2,
  },
  draftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  draftTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  draftHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  draftDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: SPACING.md,
  },
  draftItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  draftItemLeft: {
    flex: 1,
    gap: 2,
  },
  draftItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  draftItemMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  draftRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resumePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
  },
  resumePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  draftCloseBtn: {
    padding: 4,
  },
});
