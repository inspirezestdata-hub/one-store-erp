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
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { SearchField } from '../../../components/SearchField';
import { StatusBadge } from '../../../components/StatusBadge';
import { OptionSheet } from '../../../components/OptionSheet';
import { AppButton } from '../../../components/AppButton';
import { ENQUIRY_SOURCES, EnquirySource } from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors } from '../../../theme/tokens';

export default function EnquiriesScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { enquiries } = useAppState();

  const [searchQuery, setSearchQuery] = useState('');
  const [showDemoOnly, setShowDemoOnly] = useState(false);
  const [showTeamEnquiries, setShowTeamEnquiries] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<'All sources' | EnquirySource>(
    'All sources'
  );
  const [selectedSourceForCreate, setSelectedSourceForCreate] =
    useState<EnquirySource>('Walk-in');
  const [activeModal, setActiveModal] = useState<'source' | 'filters' | null>(
    null
  );

  const filteredEnquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter((enq) => {
      if (showDemoOnly && !enq.isDemo) return false;
      if (!showTeamEnquiries && enq.isTeam) return false;
      if (sourceFilter !== 'All sources' && enq.source !== sourceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        enq.customerName.toLowerCase().includes(q) ||
        enq.mobile.toLowerCase().includes(q) ||
        enq.productNeed.toLowerCase().includes(q) ||
        (enq.note && enq.note.toLowerCase().includes(q))
      );
    });
  }, [enquiries, searchQuery, showDemoOnly, showTeamEnquiries, sourceFilter]);

  const handleSelectNewSource = (source: EnquirySource) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedSourceForCreate(source);
    setActiveModal(null);
    router.push({
      pathname: '/work/create-lead',
      params: { source },
    });
  };

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      <PageHeader
        title="Enquiries"
        subtitle="Store enquiries, sources and next steps"
        rightElement={
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.toolsBtn}
            onPress={() => router.push('/apps')}
          >
            <Ionicons name="grid" size={16} color={COLORS.blue} />
            <Text style={styles.toolsBtnText}>All tools</Text>
          </TouchableOpacity>
        }
      />

      <SearchField
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Customer, mobile, product or reason..."
        style={{ marginBottom: 0 }}
      />

      {/* Primary Action Row */}
      <View style={styles.twoColRow}>
        <AppButton
          title={sourceFilter === 'All sources' ? 'Filters' : sourceFilter}
          icon="funnel-outline"
          variant="secondary"
          onPress={() => setActiveModal('filters')}
          style={{ flex: 1 }}
        />
        <AppButton
          title="New enquiry"
          icon="add"
          onPress={() => setActiveModal('source')}
          style={{ flex: 1.2 }}
        />
      </View>

      {/* Demo & Shared Team Toggle Row */}
      <View style={styles.twoColRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.togglePill, showDemoOnly && styles.togglePillActive]}
          onPress={() => setShowDemoOnly((v) => !v)}
        >
          <Text
            style={[
              styles.togglePillText,
              showDemoOnly && styles.togglePillTextActive,
            ]}
          >
            Demo examples
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.togglePill,
            showTeamEnquiries && styles.togglePillActive,
          ]}
          onPress={() => setShowTeamEnquiries((v) => !v)}
        >
          <Text
            style={[
              styles.togglePillText,
              showTeamEnquiries && styles.togglePillTextActive,
            ]}
          >
            Shared team enquiries
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.countSummary}>
        {sourceFilter} · Open · {filteredEnquiries.length} enquiries
      </Text>

      {/* Enquiry Cards */}
      {filteredEnquiries.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <Ionicons name="people-outline" size={30} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No enquiries found</Text>
          <Text style={styles.emptySub}>
            Adjust your search or tap + New enquiry to log a lead.
          </Text>
        </SurfaceCard>
      ) : (
        <View style={styles.listWrap}>
          {filteredEnquiries.map((enq) => (
            <SurfaceCard key={enq.id} style={styles.enquiryCard}>
              <View style={styles.cardTopRow}>
                <View style={styles.cardLeftGroup}>
                  <View style={styles.avatarTile}>
                    <Ionicons name="people" size={18} color={COLORS.teal} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.customerName}>{enq.customerName}</Text>
                    <Text style={styles.customerSub}>
                      {enq.note && enq.customerName.startsWith('Demo')
                        ? enq.note
                        : enq.mobile}
                    </Text>
                    {enq.isDemo ? (
                      <Text style={styles.demoTag}>Demo example</Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.statusCol}>
                  <StatusBadge
                    label={enq.statusLabel}
                    tone={enq.statusLabel === 'Overdue' ? 'danger' : 'success'}
                  />
                  <Text style={styles.timeText}>{enq.timeLabel}</Text>
                </View>
              </View>

              <Text style={styles.productNeed}>{enq.productNeed}</Text>

              <View style={styles.cardFooterRow}>
                <View style={styles.tagsRow}>
                  <StatusBadge label={enq.source} tone="neutral" />
                  <StatusBadge label={enq.stage} tone="purple" />
                </View>

                <AppButton
                  title="Call"
                  icon="call"
                  variant="soft"
                  size="compact"
                  onPress={() => Linking.openURL(`tel:${enq.mobile}`)}
                  textStyle={{ color: COLORS.emerald }}
                  style={{
                    backgroundColor: COLORS.emeraldSoft,
                    borderColor: COLORS.emeraldBorder,
                  }}
                />
              </View>
            </SurfaceCard>
          ))}
        </View>
      )}

      {/* Source Picker Sheet */}
      <OptionSheet
        visible={activeModal === 'source'}
        title="Where did the enquiry come from?"
        onClose={() => setActiveModal(null)}
        selectedValue={selectedSourceForCreate}
        options={ENQUIRY_SOURCES.map((src) => ({ value: src, label: src }))}
        onSelect={(src) => handleSelectNewSource(src as EnquirySource)}
      />

      {/* Filter by Source Sheet */}
      <OptionSheet
        visible={activeModal === 'filters'}
        title="Filter by Source"
        onClose={() => setActiveModal(null)}
        selectedValue={sourceFilter}
        options={(['All sources', ...ENQUIRY_SOURCES] as const).map((item) => ({
          value: item,
          label: item,
        }))}
        onSelect={(item) => {
          setSourceFilter(item as 'All sources' | EnquirySource);
          setActiveModal(null);
        }}
      />
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
  },
  toolsBtn: {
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
  toolsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  togglePill: {
    flex: 1,
    height: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  togglePillActive: {
    backgroundColor: COLORS.blueSoft,
    borderColor: COLORS.blueBorder,
  },
  togglePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  togglePillTextActive: {
    color: COLORS.blue,
    fontWeight: '700',
  },
  countSummary: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    paddingHorizontal: 2,
  },
  emptyCard: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  listWrap: {
    gap: SPACING.md,
  },
  enquiryCard: {
    gap: SPACING.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardLeftGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    flex: 1,
  },
  avatarTile: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  customerSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  demoTag: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
    marginTop: 2,
  },
  statusCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  productNeed: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
