import React, { useMemo, useState } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { WorkItem } from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SHADOWS, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

type CategoryTab = 'all' | 'task' | 'follow-up' | 'reminder';
type StatusFilter = 'today' | 'overdue' | 'upcoming' | 'completed';

export default function MyWorkScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { workItems, markWorkDone, openModal } = useAppState();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [categoryTab, setCategoryTab] = useState<CategoryTab>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('today');
  const [searchQuery, setSearchQuery] = useState('');

  const categoryCounts = useMemo(() => {
    const active = workItems.filter((w) => w.status !== 'completed');
    return {
      all: active.length,
      task: active.filter((w) => w.category === 'task').length,
      'follow-up': active.filter((w) => w.category === 'follow-up').length,
      reminder: active.filter((w) => w.category === 'reminder').length,
    };
  }, [workItems]);

  const statusCounts = useMemo(() => {
    const matchesCat = (w: WorkItem) =>
      categoryTab === 'all' ? true : w.category === categoryTab;
    return {
      today: workItems.filter(
        (w) => matchesCat(w) && (w.status === 'today' || w.status === 'overdue')
      ).length,
      overdue: workItems.filter((w) => matchesCat(w) && w.status === 'overdue')
        .length,
      upcoming: workItems.filter((w) => matchesCat(w) && w.status === 'upcoming')
        .length,
      completed: workItems.filter(
        (w) => matchesCat(w) && w.status === 'completed'
      ).length,
    };
  }, [workItems, categoryTab]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workItems.filter((item) => {
      const catOk = categoryTab === 'all' || item.category === categoryTab;
      const statusOk =
        statusFilter === 'today'
          ? item.status === 'today' || item.status === 'overdue'
          : item.status === statusFilter;
      const queryOk =
        !q ||
        item.customerOrTitle.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        (item.phone && item.phone.toLowerCase().includes(q));
      return catOk && statusOk && queryOk;
    });
  }, [workItems, categoryTab, statusFilter, searchQuery]);

  const categoryLabelMap: Record<CategoryTab, string> = {
    all: 'All work',
    task: 'Tasks',
    'follow-up': 'Follow-ups',
    reminder: 'Reminders',
  };

  const statusLabelMap: Record<StatusFilter, string> = {
    today: 'Today',
    overdue: 'Overdue',
    upcoming: 'Upcoming',
    completed: 'Completed',
  };

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      <PageHeader
          title="My Work"
          subtitle="Tasks, customer calls, and reminders"
          showBack={false}
          rightElement={
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.workToolsPill}
                onPress={() => router.push('/work/enquiries')}
              >
                <Ionicons name="person-add" size={15} color={COLORS.emerald} />
                <Text
                  style={[styles.workToolsText, { color: COLORS.emerald }]}
                >
                  Enquiries
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.workToolsPill}
                onPress={() =>
                  openModal({
                    type: 'tool',
                    toolId: 'work-tools',
                    title: 'Work tools',
                    subtitle: 'Bulk reassign, call scripts & daily SLA summary',
                  })
                }
              >
                <Ionicons name="grid" size={15} color={COLORS.blue} />
                <Text style={styles.workToolsText}>Tools</Text>
              </TouchableOpacity>
            </View>
          }
        />

        {/* 4-Column Status KPI Strip */}
        <View style={styles.kpiRow}>
          {(
            [
              {
                key: 'today',
                label: 'Today',
                count: statusCounts.today,
                accent: COLORS.blue,
              },
              {
                key: 'overdue',
                label: 'Overdue',
                count: statusCounts.overdue,
                accent: COLORS.red,
              },
              {
                key: 'upcoming',
                label: 'Upcoming',
                count: statusCounts.upcoming,
                accent: COLORS.indigo,
              },
              {
                key: 'completed',
                label: 'Done',
                count: statusCounts.completed,
                accent: COLORS.emerald,
              },
            ] as const
          ).map((kpi) => {
            const active = statusFilter === kpi.key;
            return (
              <TouchableOpacity
                key={kpi.key}
                activeOpacity={0.82}
                style={styles.kpiCol}
                onPress={() => setStatusFilter(kpi.key)}
              >
                <SurfaceCard
                  strong={active}
                  style={[styles.kpiCard, active && { borderColor: kpi.accent }]}
                  noPadding
                >
                  <View style={styles.kpiInner}>
                    <Text
                      style={[
                        styles.kpiCount,
                        { color: active ? kpi.accent : COLORS.textPrimary },
                      ]}
                    >
                      {kpi.count}
                    </Text>
                    <Text
                      style={[
                        styles.kpiLabel,
                        active && { color: kpi.accent, fontWeight: '700' },
                      ]}
                      numberOfLines={1}
                    >
                      {kpi.label}
                    </Text>
                  </View>
                </SurfaceCard>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* View Toggle + New Task Row */}
        <View style={styles.modeRow}>
          <SurfaceCard style={styles.modeSwitchCard} noPadding strong>
            <View style={styles.modeSwitchInner}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.modePill,
                  viewMode === 'list' && styles.modePillActive,
                ]}
                onPress={() => setViewMode('list')}
              >
                <Ionicons
                  name="list"
                  size={16}
                  color={viewMode === 'list' ? '#FFFFFF' : COLORS.textPrimary}
                />
                <Text
                  style={[
                    styles.modeText,
                    viewMode === 'list' && styles.modeTextActive,
                  ]}
                >
                  List
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.modePill,
                  viewMode === 'calendar' && styles.modePillActive,
                ]}
                onPress={() => setViewMode('calendar')}
              >
                <Ionicons
                  name="calendar-outline"
                  size={15}
                  color={
                    viewMode === 'calendar' ? '#FFFFFF' : COLORS.textPrimary
                  }
                />
                <Text
                  style={[
                    styles.modeText,
                    viewMode === 'calendar' && styles.modeTextActive,
                  ]}
                >
                  Calendar
                </Text>
              </TouchableOpacity>
            </View>
          </SurfaceCard>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.newTaskBtn}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              openModal({ type: 'new-task' });
            }}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.newTaskText}>New task</Text>
          </TouchableOpacity>
        </View>

        {/* Search + Category Filter Bar */}
        <SurfaceCard style={styles.filterCard}>
          <View style={styles.searchFilterRow}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={COLORS.textMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search name, task or mobile..."
                placeholderTextColor={COLORS.textMuted}
                style={styles.searchInput}
              />
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.filterBtn}
              onPress={() =>
                openModal({
                  type: 'tool',
                  toolId: 'work-filter',
                  title: 'Filter Work Items',
                  subtitle: 'Filter by store rep, brand, or priority level',
                })
              }
            >
              <Ionicons name="funnel-outline" size={16} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {(
              [
                { key: 'all', label: 'All work', count: categoryCounts.all },
                { key: 'task', label: 'Tasks', count: categoryCounts.task },
                {
                  key: 'follow-up',
                  label: 'Follow-ups',
                  count: categoryCounts['follow-up'],
                },
                {
                  key: 'reminder',
                  label: 'Reminders',
                  count: categoryCounts.reminder,
                },
              ] as const
            ).map((tab) => {
              const active = categoryTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  activeOpacity={0.8}
                  style={[
                    styles.categoryChip,
                    active && styles.categoryChipActive,
                  ]}
                  onPress={() => setCategoryTab(tab.key)}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      active && styles.categoryChipTextActive,
                    ]}
                  >
                    {tab.label} ({tab.count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </SurfaceCard>

        {viewMode === 'calendar' && (
          <SurfaceCard style={styles.calendarBanner}>
            <View style={styles.calendarRow}>
              <Ionicons name="calendar" size={18} color={COLORS.blue} />
              <Text style={styles.calendarTitle}>December 2026 · Week 1</Text>
            </View>
            <View style={styles.calendarDaysRow}>
              {['30\nNov', '1\nDec', '2\nDec', '3\nDec', '4\nDec'].map(
                (d, i) => (
                  <View
                    key={d}
                    style={[
                      styles.calendarDayChip,
                      i === 1 && styles.calendarDayChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.calendarDayText,
                        i === 1 && styles.calendarDayTextActive,
                      ]}
                    >
                      {d}
                    </Text>
                  </View>
                )
              )}
            </View>
          </SurfaceCard>
        )}

        <View style={styles.sectionHeaderRow}>
          <Text style={TYPOGRAPHY.sectionTitle}>
            {categoryLabelMap[categoryTab]} · {statusLabelMap[statusFilter]}
          </Text>
          <Text style={styles.sectionCount}>
            {filteredItems.length} item(s)
          </Text>
        </View>

        {filteredItems.length === 0 ? (
          <SurfaceCard style={styles.emptyCard}>
            <Ionicons
              name="checkmark-done-circle-outline"
              size={34}
              color={COLORS.blue}
            />
            <Text style={styles.emptyTitle}>Nothing pending here</Text>
            <Text style={styles.emptySub}>
              Switch filters or tap + New task to schedule a follow-up.
            </Text>
          </SurfaceCard>
        ) : (
          filteredItems.map((item) => (
            <SurfaceCard key={item.id} style={styles.workCard}>
              {item.isTopPriority && (
                <View style={styles.priorityStrip}>
                  <View style={styles.top1Badge}>
                    <Text style={styles.top1Text}>Top Priority</Text>
                  </View>
                  <Text style={styles.priorityNote}>{item.priorityNote}</Text>
                </View>
              )}

              <View style={styles.badgesRow}>
                <View style={styles.typePill}>
                  <Text style={styles.typePillText}>
                    {item.badgeText ?? item.category}
                  </Text>
                </View>
                {item.overdueLabel && (
                  <View style={styles.overduePill}>
                    <Text style={styles.overduePillText}>
                      {item.overdueLabel}
                    </Text>
                  </View>
                )}
              </View>

              <View style={{ gap: 2 }}>
                <Text style={styles.itemTitle}>{item.customerOrTitle}</Text>
                <Text style={styles.itemSubtitle}>{item.subtitle}</Text>
                <Text style={styles.itemDate}>{item.dateLabel}</Text>
              </View>

              {item.status !== 'completed' && (
                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[styles.actionBtn, styles.callActionBtn]}
                    onPress={() => {
                      if (item.phone) {
                        Linking.openURL(`tel:${item.phone}`);
                      } else {
                        openModal({ type: 'call-outcome', workItemId: item.id });
                      }
                    }}
                  >
                    <Ionicons name="call" size={14} color={COLORS.emerald} />
                    <Text
                      style={[styles.actionBtnText, { color: COLORS.emerald }]}
                    >
                      Call
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.actionBtn}
                    onPress={() => {
                      Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success
                      ).catch(() => {});
                      markWorkDone(item.id);
                    }}
                  >
                    <Ionicons name="checkmark" size={15} color={COLORS.blue} />
                    <Text style={styles.actionBtnText}>Mark done</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.actionBtn}
                    onPress={() =>
                      openModal({ type: 'remind-later', workItemId: item.id })
                    }
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color={COLORS.blue}
                    />
                    <Text style={styles.actionBtnText}>Reschedule</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.callOutcomeRow}
                onPress={() =>
                  openModal({ type: 'call-outcome', workItemId: item.id })
                }
              >
                <Ionicons
                  name="chatbubble-outline"
                  size={14}
                  color={COLORS.blue}
                />
                <Text style={styles.callOutcomeText}>
                  {item.callOutcome &&
                  item.callOutcome !== 'No outcome logged yet'
                    ? `Outcome: ${item.callOutcome}`
                    : 'Log call outcome'}
                </Text>
              </TouchableOpacity>
            </SurfaceCard>
          ))
        )}
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
  },
  workToolsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  workToolsText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  kpiCol: {
    flex: 1,
  },
  kpiCard: {
    borderRadius: RADII.md,
  },
  kpiInner: {
    paddingVertical: SPACING.md,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  kpiCount: {
    fontSize: 19,
    fontWeight: '800',
    ...TYPOGRAPHY.tabular,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  modeSwitchCard: {
    flex: 1,
    borderRadius: RADII.md,
  },
  modeSwitchInner: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: RADII.sm,
    gap: 6,
  },
  modePillActive: {
    backgroundColor: COLORS.blue,
  },
  modeText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modeTextActive: {
    color: '#FFFFFF',
  },
  newTaskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.blue,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: RADII.md,
    gap: 6,
    ...SHADOWS.soft,
  },
  newTaskText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  filterCard: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  searchBox: {
    flex: 1,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryScroll: {
    gap: SPACING.sm,
  },
  categoryChip: {
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryChipActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  categoryChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  calendarBanner: {
    gap: SPACING.sm + 2,
  },
  calendarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calendarTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  calendarDaysRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  calendarDayChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.fieldBg,
    alignItems: 'center',
  },
  calendarDayChipActive: {
    backgroundColor: COLORS.blue,
  },
  calendarDayText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  calendarDayTextActive: {
    color: '#FFFFFF',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionCount: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  workCard: {
    gap: SPACING.md,
  },
  priorityStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  top1Badge: {
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  top1Text: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.blue,
  },
  priorityNote: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.indigoSoft,
  },
  typePillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.indigo,
  },
  overduePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.redSoft,
  },
  overduePillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.redText,
  },
  itemTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  itemSubtitle: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  itemDate: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    gap: 6,
  },
  callActionBtn: {
    backgroundColor: COLORS.emeraldSoft,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
  callOutcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
  },
  callOutcomeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
  },
});

