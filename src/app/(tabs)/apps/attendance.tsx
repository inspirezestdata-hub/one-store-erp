import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { StatusBadge } from '../../../components/StatusBadge';
import { AppButton } from '../../../components/AppButton';
import { AppInput, AppSelectTrigger } from '../../../components/AppInput';
import { OptionSheet } from '../../../components/OptionSheet';
import { ATTENDANCE_PROFILES, useAppState } from '../../../state/AppContext';
import { useAuth } from '../../../context/AuthContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

type AttendanceModalType =
  | 'late-punch'
  | 'profile-picker'
  | 'fine-report'
  | 'monthly'
  | null;

export default function AttendanceScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { isSuperAdmin, staffProfile } = useAuth();
  const {
    punchedIn,
    punchInTime,
    punchOutTime,
    togglePunchIn,
    attendanceProfile,
    setAttendanceProfile,
    attendanceRequests,
    submitLatePunchRequest,
    showToast,
  } = useAppState();

  const [activeModal, setActiveModal] = useState<AttendanceModalType>(null);
  const [lateReason, setLateReason] = useState('');

  const pendingCount = useMemo(
    () => attendanceRequests.filter((r) => r.status === 'Pending').length,
    [attendanceRequests]
  );

  const handlePunchPress = () => {
    if (isSuperAdmin) return;
    Haptics.selectionAsync().catch(() => {});
    if (!punchedIn) {
      setLateReason('');
      setActiveModal('late-punch');
      return;
    }
    togglePunchIn();
    showToast('Punched out for today.', 'info');
  };

  const handleSendLateRequest = () => {
    if (!lateReason.trim()) {
      showToast('Please enter a reason for being late.', 'warning');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    submitLatePunchRequest(lateReason);
    setLateReason('');
    setActiveModal(null);
    showToast('Punch In request is now Pending in My Requests.', 'success');
  };

  return (
    <AppScreen>
      <PageHeader
        title="Attendance"
        subtitle={
          isSuperAdmin
            ? 'Owner overview · Team requests & reports'
            : `Cloud Sync · ${staffProfile?.name ?? attendanceProfile.name}`
        }
        rightElement={
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/apps/attendance-requests')}
          >
            <StatusBadge
              label={`Requests (${pendingCount})`}
              tone={pendingCount > 0 ? 'warning' : 'info'}
            />
          </TouchableOpacity>
        }
      />

      {isSuperAdmin ? (
        <SurfaceCard style={styles.shiftHeroCard}>
          <View style={styles.shiftTopRow}>
            <View style={styles.shiftStatusGroup}>
              <View
                style={[
                  styles.statusIconBox,
                  { backgroundColor: COLORS.purpleSoft },
                ]}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color={COLORS.purple}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.shiftStatusTitle}>Super Admin (Owner)</Text>
                <Text style={styles.shiftDate}>
                  Punch-in is disabled for Owner accounts · Manage team
                  attendance below
                </Text>
              </View>
            </View>
          </View>

          <AppButton
            title={`Review Team Requests (${pendingCount})`}
            variant="soft"
            icon="clipboard-outline"
            onPress={() => router.push('/apps/attendance-requests')}
            fullWidth
          />
        </SurfaceCard>
      ) : (
        <SurfaceCard style={styles.shiftHeroCard}>
          <View style={styles.shiftTopRow}>
            <View style={styles.shiftStatusGroup}>
              <View
                style={[
                  styles.statusIconBox,
                  {
                    backgroundColor: punchedIn
                      ? COLORS.emeraldSoft
                      : pendingCount > 0
                        ? COLORS.amberSoft
                        : COLORS.blueSoft,
                  },
                ]}
              >
                <Ionicons
                  name="calendar-outline"
                  size={19}
                  color={
                    punchedIn
                      ? COLORS.emerald
                      : pendingCount > 0
                        ? COLORS.amberText
                        : COLORS.blue
                  }
                />
              </View>
              <View>
                <Text style={styles.shiftStatusTitle}>
                  {punchedIn
                    ? 'Punched In'
                    : pendingCount > 0
                      ? 'Punch In Pending'
                      : 'Not Punched In'}
                </Text>
                <Text style={[styles.shiftDate, TYPOGRAPHY.tabular]}>
                  2026-12-01 · Shift 10:00 AM
                </Text>
              </View>
            </View>

            <View style={styles.workingChip}>
              <Text style={styles.workingLabel}>Working</Text>
              <Text style={[styles.workingVal, TYPOGRAPHY.tabular]}>
                {punchedIn ? '1 min' : '0 min'}
              </Text>
            </View>
          </View>

          <View style={styles.twoColRow}>
            <View style={styles.timeBox}>
              <Text style={styles.timeLabel}>Punch In</Text>
              <Text style={[styles.timeVal, TYPOGRAPHY.tabular]}>
                {punchInTime ?? '—'}
              </Text>
            </View>
            <View style={styles.timeBox}>
              <Text style={styles.timeLabel}>Punch Out</Text>
              <Text style={[styles.timeVal, TYPOGRAPHY.tabular]}>
                {punchOutTime ?? '—'}
              </Text>
            </View>
          </View>

          <AppButton
            title={punchedIn ? 'Punch Out' : 'Punch In'}
            variant={punchedIn ? 'primary' : 'success'}
            icon={punchedIn ? 'log-out-outline' : 'log-in-outline'}
            onPress={handlePunchPress}
            fullWidth
          />

          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.activityFooterRow}
            onPress={() =>
              showToast('0 breaks or store errands logged today.', 'info')
            }
          >
            <Text style={styles.activityFooterText}>
              Today&apos;s Activity · 0 breaks / errands
            </Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
          </TouchableOpacity>
        </SurfaceCard>
      )}

      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionHeading}>Fine &amp; Overtime</Text>
        <Text style={styles.sectionMeta}>Manager recorded</Text>
      </View>

      <View style={styles.twoColRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.twoColItem}
          onPress={() => setActiveModal('fine-report')}
        >
          <SurfaceCard variant="tintRose" style={styles.statCard}>
            <View style={styles.statTopRow}>
              <View style={[styles.statIconTile, { backgroundColor: COLORS.red }]}>
                <Ionicons name="alert-circle" size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.statTitle}>Fine</Text>
            </View>
            <Text style={[styles.statAmount, TYPOGRAPHY.tabular, { color: COLORS.redText }]}>
              ₹0.00
            </Text>
            <Text style={styles.statFooter}>Calculated + manual</Text>
          </SurfaceCard>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.twoColItem}
          onPress={() =>
            showToast('No manager-recorded overtime entries for this period.', 'info')
          }
        >
          <SurfaceCard variant="tintGreen" style={styles.statCard}>
            <View style={styles.statTopRow}>
              <View style={[styles.statIconTile, { backgroundColor: COLORS.emerald }]}>
                <Ionicons name="time" size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.statTitle}>Overtime</Text>
            </View>
            <Text style={[styles.statAmount, TYPOGRAPHY.tabular, { color: COLORS.emerald }]}>
              ₹0.00
            </Text>
            <Text style={styles.statFooter}>0 records · Details ›</Text>
          </SurfaceCard>
        </TouchableOpacity>
      </View>

      <SurfaceCard style={styles.groupedMenuCard} noPadding>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.menuRowInner}
          onPress={() => router.push('/apps/attendance-requests')}
        >
          <View style={[styles.menuIconBox, { backgroundColor: COLORS.emeraldSoft }]}>
            <Ionicons name="shield-checkmark" size={18} color={COLORS.emerald} />
          </View>
          <View style={styles.menuRowContent}>
            <Text style={styles.menuRowTitle}>
              {isSuperAdmin ? 'Team Requests' : 'My Requests'}
            </Text>
            <Text style={styles.menuRowSub}>
              {pendingCount} Pending · Cloud Sync
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={COLORS.textMuted} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.menuRowInner}
          onPress={() => setActiveModal('fine-report')}
        >
          <View style={[styles.menuIconBox, { backgroundColor: COLORS.blueSoft }]}>
            <Ionicons name="document-text-outline" size={18} color={COLORS.blue} />
          </View>
          <View style={styles.menuRowContent}>
            <Text style={styles.menuRowTitle}>My Fine Report</Text>
            <Text style={styles.menuRowSub}>
              Monthly history · Calculation details
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={COLORS.textMuted} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.menuRowInner}
          onPress={() => setActiveModal('monthly')}
        >
          <View style={[styles.menuIconBox, { backgroundColor: COLORS.indigoSoft }]}>
            <Ionicons name="calendar-outline" size={18} color={COLORS.indigo} />
          </View>
          <View style={styles.menuRowContent}>
            <Text style={styles.menuRowTitle}>Monthly Attendance</Text>
            <Text style={styles.menuRowSub}>December 2026 summary</Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={COLORS.textMuted} />
        </TouchableOpacity>
      </SurfaceCard>

      {!isSuperAdmin && (
        <SurfaceCard style={styles.breakCard}>
          <Text style={styles.cardHeading}>Today&apos;s Break Usage</Text>
          <View style={styles.breakRow}>
            <View style={styles.breakRing}>
              <Text style={[styles.breakRingText, TYPOGRAPHY.tabular]}>0%</Text>
            </View>
            <View style={styles.breakProgressWrap}>
              <Text style={[styles.breakUsed, TYPOGRAPHY.tabular]}>
                0 / 60 min used
              </Text>
              <View style={styles.progressTrack}>
                <View style={styles.progressFill} />
              </View>
            </View>
            <View style={styles.breakRemainBox}>
              <Text style={[styles.breakRemainVal, TYPOGRAPHY.tabular]}>
                60 min
              </Text>
              <Text style={styles.breakRemainSub}>Left</Text>
            </View>
          </View>
        </SurfaceCard>
      )}

      <SurfaceCard variant="muted" style={styles.demoProfileBox}>
        <AppSelectTrigger
          label="Demo employee / manager"
          value={attendanceProfile.label}
          onPress={() => setActiveModal('profile-picker')}
        />
        <Text style={styles.demoProfileNote}>
          Switch profiles to test manager approvals in My Requests.
        </Text>
      </SurfaceCard>

      {!isSuperAdmin && (
        <OptionSheet
          visible={activeModal === 'late-punch'}
          title="Late Punch In"
          subtitle="Shift starts at 10:00. Your Punch In stays Pending until a manager accepts it."
          onClose={() => setActiveModal(null)}
          footer={
            <AppButton
              title="Send Punch Request"
              variant="primary"
              onPress={handleSendLateRequest}
              fullWidth
            />
          }
        >
          <AppInput
            label="Reason"
            required
            value={lateReason}
            onChangeText={setLateReason}
            placeholder="Why are you late?"
            containerStyle={styles.sheetInputGap}
          />
          <Text style={styles.modalFootnote}>
            Time is recorded when the request reaches the server. Store presence
            is not verified.
          </Text>
        </OptionSheet>
      )}

      <OptionSheet
        visible={activeModal === 'profile-picker'}
        title="Switch Demo Profile"
        subtitle="Test employee vs manager views"
        onClose={() => setActiveModal(null)}
        options={ATTENDANCE_PROFILES.map((prof) => ({
          value: prof.id,
          label: prof.label,
        }))}
        selectedValue={attendanceProfile.id}
        onSelect={(selectedId) => {
          const matched = ATTENDANCE_PROFILES.find((p) => p.id === selectedId);
          if (matched) {
            setAttendanceProfile(matched);
            showToast(`Switched to ${matched.name}.`, 'info');
          }
          setActiveModal(null);
        }}
      />

      <OptionSheet
        visible={activeModal === 'fine-report'}
        title="My Fine Report"
        subtitle="Monthly calculation summary"
        onClose={() => setActiveModal(null)}
      >
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>December 2026 Total Fine</Text>
          <Text style={[styles.summaryVal, TYPOGRAPHY.tabular, { color: COLORS.redText }]}>
            ₹0.00
          </Text>
        </View>
        <Text style={styles.modalFootnote}>
          No late penalties or manager-recorded adjustments this month.
        </Text>
      </OptionSheet>

      <OptionSheet
        visible={activeModal === 'monthly'}
        title="Monthly Attendance · Dec 2026"
        subtitle="Live cycle summary"
        onClose={() => setActiveModal(null)}
      >
        <View style={[styles.summaryRow, styles.summaryRowGap]}>
          <Text style={styles.summaryLabel}>Present Days</Text>
          <Text style={[styles.summaryVal, TYPOGRAPHY.tabular]}>
            {punchedIn ? '1 day' : '0 days'}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Pending Requests</Text>
          <Text style={[styles.summaryVal, TYPOGRAPHY.tabular]}>
            {pendingCount}
          </Text>
        </View>
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  shiftHeroCard: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  shiftTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  shiftStatusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  statusIconBox: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shiftStatusTitle: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  shiftDate: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  workingChip: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    alignItems: 'flex-end',
  },
  workingLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
  },
  workingVal: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  twoColItem: {
    flex: 1,
  },
  timeBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  timeLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  timeVal: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  activityFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  activityFooterText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm + 2,
  },
  sectionHeading: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
  },
  sectionMeta: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  statCard: {
    gap: 6,
  },
  statTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  statIconTile: {
    width: 30,
    height: 30,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statTitle: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statAmount: {
    fontSize: 20,
    fontWeight: '800',
  },
  statFooter: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  groupedMenuCard: {
    marginBottom: SPACING.lg,
  },
  menuRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    gap: SPACING.md,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRowContent: {
    flex: 1,
    gap: 2,
  },
  menuRowTitle: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  menuRowSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: 68,
  },
  breakCard: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  cardHeading: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  breakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  breakRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 4,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakRingText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  breakProgressWrap: {
    flex: 1,
    gap: 6,
  },
  breakUsed: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  progressFill: {
    width: '0%',
    height: '100%',
    backgroundColor: COLORS.emerald,
  },
  breakRemainBox: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADII.md,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    alignItems: 'center',
  },
  breakRemainVal: {
    ...TYPOGRAPHY.label,
    fontWeight: '800',
    color: COLORS.emerald,
  },
  breakRemainSub: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
  },
  demoProfileBox: {
    gap: SPACING.sm,
  },
  demoProfileNote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  sheetInputGap: {
    marginBottom: SPACING.md,
  },
  modalFootnote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md + 2,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  summaryRowGap: {
    marginBottom: SPACING.sm,
  },
  summaryLabel: {
    ...TYPOGRAPHY.label,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  summaryVal: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
});
