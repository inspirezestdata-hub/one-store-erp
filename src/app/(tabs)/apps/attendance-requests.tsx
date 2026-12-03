import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { SegmentedControl } from '../../../components/SegmentedControl';
import { StatusBadge } from '../../../components/StatusBadge';
import { AppButton } from '../../../components/AppButton';
import { useAppState } from '../../../state/AppContext';
import { useAuth } from '../../../context/AuthContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors } from '../../../theme/tokens';

type RequestTab = 'Pending' | 'Ready' | 'History';

export default function AttendanceRequestsScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { staffProfile, isAdminOrOwner } = useAuth();
  const {
    attendanceProfile,
    attendanceRequests,
    decideAttendanceRequest,
    showToast,
  } = useAppState();
  const [activeTab, setActiveTab] = useState<RequestTab>('Pending');

  const visibleRequests = useMemo(
    () => attendanceRequests.filter((r) => r.status === activeTab),
    [attendanceRequests, activeTab]
  );

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      <PageHeader
        title={isAdminOrOwner ? 'Team Requests' : 'My Requests'}
        subtitle={`Cloud Sync · ${staffProfile?.name ?? attendanceProfile.name}`}
      />

      <SegmentedControl
        value={activeTab}
        onChange={setActiveTab}
        style={{ marginBottom: 0 }}
        options={[
          { key: 'Pending', label: 'Pending' },
          { key: 'Ready', label: 'Ready' },
          { key: 'History', label: 'History' },
        ]}
      />

      {visibleRequests.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <Ionicons
              name="checkmark-done-outline"
              size={24}
              color={COLORS.blue}
            />
          </View>
          <Text style={styles.emptyText}>No requests in this view.</Text>
        </SurfaceCard>
      ) : (
        <View style={styles.listWrap}>
          {visibleRequests.map((req) => (
            <SurfaceCard key={req.id} style={styles.reqCard}>
              <View style={styles.reqHeader}>
                <Text style={styles.reqTitle}>
                  {req.type} · {req.employeeName}
                </Text>
                <StatusBadge
                  label={req.decision ?? req.status}
                  tone={
                    req.decision === 'Approved'
                      ? 'success'
                      : req.decision === 'Rejected'
                        ? 'danger'
                        : 'warning'
                  }
                />
              </View>
              <Text style={styles.reqReason}>Reason: {req.reason}</Text>
              <Text style={styles.reqTime}>
                Requested at {req.requestedTime}
              </Text>

              {(isAdminOrOwner || attendanceProfile.role === 'manager') &&
              req.status === 'Pending' ? (
                <View style={styles.managerRow}>
                  <AppButton
                    title="Approve"
                    variant="success"
                    size="compact"
                    onPress={() => {
                      decideAttendanceRequest(req.id, 'Approved');
                      showToast('Request approved', 'success');
                    }}
                    style={{ flex: 1 }}
                  />
                  <AppButton
                    title="Reject"
                    variant="danger"
                    size="compact"
                    onPress={() => {
                      decideAttendanceRequest(req.id, 'Rejected');
                      showToast('Request rejected', 'info');
                    }}
                    style={{ flex: 1 }}
                  />
                </View>
              ) : null}
            </SurfaceCard>
          ))}
        </View>
      )}

      <Text style={styles.footnote}>
        Approvals control the recorded action. GPS/selfie presence verification
        and background push notifications are not connected.
      </Text>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
  },
  emptyCard: {
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  listWrap: {
    gap: SPACING.sm + 2,
  },
  reqCard: {
    gap: 6,
  },
  reqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reqTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  reqReason: {
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  reqTime: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  managerRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
    marginTop: 6,
  },
  footnote: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 17,
    paddingHorizontal: 2,
  },
});
