import React, { ComponentRef, useMemo, useRef, useState } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { StatusBadge, StatusBadgeTone } from '../../../components/StatusBadge';
import { AppButton } from '../../../components/AppButton';
import { AppInput } from '../../../components/AppInput';
import { OptionSheet } from '../../../components/OptionSheet';
import { CustomerTimelineType } from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SHADOWS, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

type TimelineFilter = 'All' | CustomerTimelineType;

const FILTER_TABS: TimelineFilter[] = [
  'All',
  'Follow-up',
  'Warranty',
  'Device record',
];

function getEntryTone(type: CustomerTimelineType): StatusBadgeTone {
  switch (type) {
    case 'Follow-up':
      return 'info';
    case 'Warranty':
      return 'warning';
    case 'Device record':
      return 'success';
    default:
      return 'neutral';
  }
}

export default function Customer360Screen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { customerProfiles, addCustomerTimelineEntry, showToast } = useAppState();

  const customer = useMemo(
    () => customerProfiles.find((c) => c.id === id) ?? customerProfiles[0],
    [customerProfiles, id]
  );

  const [moreExpanded, setMoreExpanded] = useState(false);
  const [filterType, setFilterType] = useState<TimelineFilter>('All');
  const [upcomingY, setUpcomingY] = useState(0);
  const [refreshMsg, setRefreshMsg] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<
    'add-device' | 'new-followup' | null
  >(null);
  const [deviceModel, setDeviceModel] = useState('');
  const [deviceExpiry, setDeviceExpiry] = useState('14 Dec 2027, 10:00 am');
  const [followUpProduct, setFollowUpProduct] = useState('');
  const [followUpDate, setFollowUpDate] = useState('Tomorrow, 11:00 am');

  const filteredTimeline = useMemo(() => {
    if (!customer) return [];
    if (filterType === 'All') return customer.timeline;
    return customer.timeline.filter((t) => t.type === filterType);
  }, [customer, filterType]);

  const upcomingEntries = useMemo(
    () => filteredTimeline.filter((t) => t.section === 'upcoming'),
    [filteredTimeline]
  );

  const historyEntries = useMemo(
    () => filteredTimeline.filter((t) => t.section === 'history'),
    [filteredTimeline]
  );

  if (!customer) {
    return (
      <AppScreen>
        <PageHeader title="Customer 360" />
        <SurfaceCard>
          <Text style={styles.emptyCardText}>Customer record not found.</Text>
        </SurfaceCard>
      </AppScreen>
    );
  }

  const handleCall = () => {
    Haptics.selectionAsync().catch(() => {});
    Linking.openURL(`tel:${customer.mobile}`).catch(() => {});
  };

  const handleSaveDevice = () => {
    if (!deviceModel.trim()) {
      showToast('Enter a device or model name first.', 'warning');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const serialTag = `DEV-${Math.floor(1000 + Math.random() * 9000)}`;
    addCustomerTimelineEntry(customer.id, {
      section: 'upcoming',
      type: 'Warranty',
      dateLabel: deviceExpiry.trim() || '14 Dec 2027, 10:00 am',
      title: deviceModel.trim(),
      subtitle: 'Warranty expiry reminder',
      reference: `${serialTag}/warranty · Recorded expiry`,
    });
    addCustomerTimelineEntry(customer.id, {
      section: 'history',
      type: 'Device record',
      dateLabel: 'Today',
      title: deviceModel.trim(),
      subtitle: 'Device logged for reminders',
      reference: `${serialTag} · Recorded`,
    });
    setDeviceModel('');
    setActiveModal(null);
    showToast('Device added to warranty reminders.', 'success');
  };

  const handleSaveFollowUp = () => {
    if (!followUpProduct.trim()) {
      showToast('Enter a product or topic for the follow-up.', 'warning');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    addCustomerTimelineEntry(customer.id, {
      section: 'upcoming',
      type: 'Follow-up',
      dateLabel: followUpDate.trim() || 'Tomorrow, 11:00 am',
      title: followUpProduct.trim(),
      subtitle: 'Contact customer',
      reference: 'follow-up/next · Scheduled',
    });
    setFollowUpProduct('');
    setActiveModal(null);
    showToast('Follow-up scheduled.', 'success');
  };

  return (
    <AppScreen scrollRef={scrollRef}>
      <PageHeader title="Customer 360" />

      <SurfaceCard style={styles.profileCard}>
        {customer.isDemo && (
          <StatusBadge
            label="Sample record · Editable"
            tone="purple"
            style={styles.demoBadge}
          />
        )}

        <Text style={styles.profileName}>{customer.name}</Text>
        <Text style={[styles.profileMobile, TYPOGRAPHY.tabular]}>
          {customer.mobile}
        </Text>
        <Text style={styles.profileSummary}>{customer.summary}</Text>

        <View style={styles.quickActionRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.quickActionBtn, styles.callBtn]}
            onPress={handleCall}
          >
            <Ionicons name="call" size={15} color={COLORS.emerald} />
            <Text style={[styles.quickActionText, { color: COLORS.emerald }]}>
              Call
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.quickActionBtn}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setActiveModal('new-followup');
            }}
          >
            <Text style={styles.quickActionText}>New Follow-up</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.quickActionBtn, styles.saleBtn]}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/sales/assisted-billing');
            }}
          >
            <Text style={[styles.quickActionText, { color: COLORS.blue }]}>
              Start Sale
            </Text>
          </TouchableOpacity>
        </View>

        <AppButton
          title="Customer Journey"
          variant="soft"
          icon="arrow-down-circle-outline"
          size="compact"
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            scrollRef.current?.scrollTo({
              y: Math.max(0, upcomingY - 12),
              animated: true,
            });
          }}
          fullWidth
          style={styles.journeyBtn}
        />
      </SurfaceCard>

      <SurfaceCard style={styles.moreCard} noPadding>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.moreHeader}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setMoreExpanded((prev) => !prev);
          }}
        >
          <Ionicons
            name={moreExpanded ? 'chevron-down' : 'chevron-forward'}
            size={16}
            color={COLORS.textSecondary}
          />
          <Text style={styles.moreTitle}>More actions</Text>
        </TouchableOpacity>

        {moreExpanded && (
          <View style={styles.moreBody}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.moreActionBtn}
              onPress={() => setActiveModal('add-device')}
            >
              <Ionicons
                name="phone-portrait-outline"
                size={16}
                color={COLORS.blue}
              />
              <Text style={styles.moreActionText}>
                Add Device for Reminders
              </Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.moreActionBtn}
              onPress={() => router.push('/work/create-lead')}
            >
              <Ionicons
                name="person-add-outline"
                size={16}
                color={COLORS.blue}
              />
              <Text style={styles.moreActionText}>Create Enquiry / Lead</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.moreActionBtn}
              onPress={() => router.push('/sales/assisted-billing')}
            >
              <Ionicons name="receipt-outline" size={16} color={COLORS.emerald} />
              <Text style={styles.moreActionText}>Create Quote</Text>
            </TouchableOpacity>
          </View>
        )}
      </SurfaceCard>

      <View style={styles.metricsRow}>
        <View style={styles.metricTile}>
          <Text style={[styles.metricNumber, TYPOGRAPHY.tabular]}>
            {customer.confirmedSales}
          </Text>
          <Text style={styles.metricLabel}>Confirmed sales</Text>
        </View>
        <View style={styles.metricTile}>
          <Text style={[styles.metricNumber, TYPOGRAPHY.tabular]}>
            {customer.serviceJobs}
          </Text>
          <Text style={styles.metricLabel}>Service jobs</Text>
        </View>
        <View style={styles.metricTile}>
          <Text style={[styles.metricNumber, TYPOGRAPHY.tabular]}>
            {customer.timeline.length}
          </Text>
          <Text style={styles.metricLabel}>Timeline entries</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterChipsRow}
      >
        {FILTER_TABS.map((tab) => {
          const active = filterType === tab;
          return (
            <TouchableOpacity
              key={tab}
              activeOpacity={0.8}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setFilterType(tab);
              }}
            >
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View
        onLayout={(e) => setUpcomingY(e.nativeEvent.layout.y)}
        style={styles.sectionBlock}
      >
        <Text style={styles.sectionHeading}>Upcoming</Text>
        <Text style={styles.sectionSubheading}>
          Pending tasks, next follow-ups and recorded warranty expiry
        </Text>

        {upcomingEntries.length === 0 ? (
          <SurfaceCard style={styles.emptySectionCard}>
            <Text style={styles.emptyCardText}>
              No upcoming reminders in this view.
            </Text>
          </SurfaceCard>
        ) : (
          upcomingEntries.map((entry) => (
            <SurfaceCard key={entry.id} style={styles.timelineCard}>
              <View style={styles.cardTopLine}>
                <StatusBadge label={entry.type} tone={getEntryTone(entry.type)} />
                <Text style={[styles.dateLabel, TYPOGRAPHY.tabular]}>
                  {entry.dateLabel}
                </Text>
                {entry.overdue && <StatusBadge label="Overdue" tone="danger" />}
              </View>
              <Text style={styles.entryTitle}>{entry.title}</Text>
              <Text style={styles.entrySubtitle}>{entry.subtitle}</Text>
              <Text style={styles.entryRef}>{entry.reference}</Text>
            </SurfaceCard>
          ))
        )}
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.historyHeaderRow}>
          <Text style={styles.sectionHeading}>History</Text>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setRefreshMsg(
                `Updated at ${new Date().toLocaleTimeString([], {
                  hour: 'numeric',
                  minute: '2-digit',
                })}`
              );
              showToast('Timeline updated.', 'info');
            }}
          >
            <Text style={styles.refreshActionText}>Refresh</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.sectionSubheading}>
          Newest first · Only records visible to this account
        </Text>
        {refreshMsg && <Text style={styles.refreshStamp}>{refreshMsg}</Text>}

        {historyEntries.length === 0 ? (
          <SurfaceCard style={styles.emptySectionCard}>
            <Text style={styles.emptyCardText}>
              No history entries in this view.
            </Text>
          </SurfaceCard>
        ) : (
          historyEntries.map((entry, idx) => {
            const isLast = idx === historyEntries.length - 1;
            return (
              <View key={entry.id} style={styles.historyRowWrap}>
                <View style={styles.railCol}>
                  <View style={styles.railDot} />
                  {!isLast && <View style={styles.railLine} />}
                </View>
                <View style={styles.historyCardCol}>
                  <SurfaceCard style={styles.historyCard}>
                    <View style={styles.cardTopLine}>
                      <StatusBadge
                        label={entry.type}
                        tone={getEntryTone(entry.type)}
                      />
                      <Text style={[styles.dateLabel, TYPOGRAPHY.tabular]}>
                        {entry.dateLabel}
                      </Text>
                    </View>
                    <Text style={styles.entryTitle}>{entry.title}</Text>
                    <Text style={styles.entrySubtitle}>{entry.subtitle}</Text>
                    <Text style={styles.entryRef}>{entry.reference}</Text>
                  </SurfaceCard>
                </View>
              </View>
            );
          })
        )}
      </View>

      <OptionSheet
        visible={activeModal === 'add-device'}
        title="Add Device for Reminders"
        subtitle={`Link a device warranty reminder to ${customer.name}`}
        onClose={() => setActiveModal(null)}
        footer={
          <View style={styles.modalBtnsRow}>
            <AppButton
              title="Cancel"
              variant="secondary"
              onPress={() => setActiveModal(null)}
              style={styles.modalBtnFlex}
            />
            <AppButton
              title="Save Device"
              variant="primary"
              onPress={handleSaveDevice}
              style={styles.modalBtnFlex}
            />
          </View>
        }
      >
        <AppInput
          label="Device / Model Name"
          required
          value={deviceModel}
          onChangeText={setDeviceModel}
          placeholder="e.g. iPhone 16 Pro"
          containerStyle={styles.sheetFieldGap}
        />
        <AppInput
          label="Warranty Expiry Date"
          value={deviceExpiry}
          onChangeText={setDeviceExpiry}
          placeholder="e.g. 14 Dec 2027, 10:00 am"
        />
      </OptionSheet>

      <OptionSheet
        visible={activeModal === 'new-followup'}
        title="Schedule Follow-up"
        subtitle={`Create an upcoming reminder for ${customer.name}`}
        onClose={() => setActiveModal(null)}
        footer={
          <View style={styles.modalBtnsRow}>
            <AppButton
              title="Cancel"
              variant="secondary"
              onPress={() => setActiveModal(null)}
              style={styles.modalBtnFlex}
            />
            <AppButton
              title="Add Follow-up"
              variant="primary"
              onPress={handleSaveFollowUp}
              style={styles.modalBtnFlex}
            />
          </View>
        }
      >
        <AppInput
          label="Product / Topic"
          required
          value={followUpProduct}
          onChangeText={setFollowUpProduct}
          placeholder="e.g. iPhone 16 (256 GB)"
          containerStyle={styles.sheetFieldGap}
        />
        <AppInput
          label="Scheduled Date & Time"
          value={followUpDate}
          onChangeText={setFollowUpDate}
          placeholder="e.g. Tomorrow, 11:00 am"
        />
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  profileCard: {
    marginBottom: SPACING.md,
  },
  demoBadge: {
    alignSelf: 'flex-start',
    marginBottom: SPACING.sm,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  profileMobile: {
    ...TYPOGRAPHY.label,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  profileSummary: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs + 2,
    lineHeight: 18,
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    minHeight: 42,
    paddingHorizontal: SPACING.sm,
  },
  callBtn: {
    backgroundColor: COLORS.emeraldSoft,
    borderColor: COLORS.emeraldBorder,
  },
  saleBtn: {
    backgroundColor: COLORS.blueSoft,
    borderColor: COLORS.blueBorder,
  },
  quickActionText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  journeyBtn: {
    marginTop: SPACING.sm,
  },
  moreCard: {
    marginBottom: SPACING.md,
  },
  moreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
  },
  moreTitle: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  moreBody: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: SPACING.xs,
  },
  moreActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  moreActionText: {
    ...TYPOGRAPHY.label,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.lg,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  metricTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: SPACING.md,
    ...SHADOWS.soft,
  },
  metricNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  metricLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  filterChipsRow: {
    gap: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  filterChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  filterChipActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  filterChipText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  sectionBlock: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeading: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
  },
  sectionSubheading: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  refreshActionText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.blue,
  },
  refreshStamp: {
    ...TYPOGRAPHY.micro,
    fontWeight: '600',
    color: COLORS.emerald,
    marginTop: -6,
    marginBottom: SPACING.sm,
  },
  emptySectionCard: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  emptyCardText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  timelineCard: {
    marginBottom: SPACING.sm + 2,
  },
  cardTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.xs + 2,
  },
  dateLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  entryTitle: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  entrySubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  entryRef: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  historyRowWrap: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  railCol: {
    width: 22,
    alignItems: 'center',
  },
  railDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.blue,
    borderWidth: 2,
    borderColor: COLORS.blueSoft,
    marginTop: 18,
  },
  railLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.borderStrong,
    marginTop: 4,
  },
  historyCardCol: {
    flex: 1,
    paddingBottom: SPACING.sm + 2,
  },
  historyCard: {},
  sheetFieldGap: {
    marginBottom: SPACING.md,
  },
  modalBtnsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  modalBtnFlex: {
    flex: 1,
  },
});
