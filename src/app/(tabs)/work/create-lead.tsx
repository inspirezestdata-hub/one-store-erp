import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { OptionSheet } from '../../../components/OptionSheet';
import { AppButton } from '../../../components/AppButton';
import {
  ENQUIRY_SOURCES,
  EnquirySource,
} from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors } from '../../../theme/tokens';

const QUICK_NEEDS = ['iPhone 16', '20W USB-C Charger', 'Smartwatch', 'Galaxy S24 Ultra'];
const PRIORITIES: ('Low' | 'Normal' | 'High' | 'Urgent')[] = [
  'Low',
  'Normal',
  'High',
  'Urgent',
];

export default function CreateLeadScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const params = useLocalSearchParams<{ source?: string }>();
  const { addEnquiry, addWorkItem, customerProfiles, showToast } = useAppState();

  const initialSource: EnquirySource = ENQUIRY_SOURCES.includes(
    params.source as EnquirySource
  )
    ? (params.source as EnquirySource)
    : 'Walk-in';

  const [mobile, setMobile] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerHint, setCustomerHint] = useState(
    'New customer · Enter name and product / need.'
  );

  const [productNeed, setProductNeed] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [storage, setStorage] = useState('');
  const [colour, setColour] = useState('');
  const [otherReq, setOtherReq] = useState('');

  const [source, setSource] = useState<EnquirySource>(initialSource);
  const [moreExpanded, setMoreExpanded] = useState(false);

  const [budget, setBudget] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Normal' | 'High' | 'Urgent'>(
    'Normal'
  );
  const [followUpDate, setFollowUpDate] = useState('02/12/2026');
  const [followUpTime, setFollowUpTime] = useState('11:00');
  const [nextAction, setNextAction] = useState(
    'Call and understand the requirement'
  );
  const [notes, setNotes] = useState('');

  const [pickerModal, setPickerModal] = useState<'source' | 'priority' | null>(
    null
  );

  const handleMobileChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 10);
    setMobile(digits);
    const match = customerProfiles.find(
      (c) => c.mobile.replace(/\D/g, '').slice(-10) === digits
    );
    if (match) {
      setCustomerName(match.name);
      setCustomerHint(`Saved customer: ${match.name} (${match.place || 'Customer 360'})`);
    } else {
      setCustomerHint('New customer · Enter name and product / need.');
    }
  };

  const handleSaveLead = () => {
    if (!mobile.trim() || !customerName.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
        () => {}
      );
      showToast('Enter both Mobile Number and Customer Name', 'warning');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const needLabel =
      productNeed.trim() || model.trim() || category.trim() || 'Product enquiry';

    addEnquiry({
      customerName: customerName.trim(),
      mobile: mobile.trim(),
      productNeed: needLabel,
      source,
      stage: 'New',
      timeLabel: followUpTime || '11:00 AM',
      note: otherReq.trim() || notes.trim() || nextAction,
      budget: budget.trim(),
      priority,
      followUpDate,
      followUpTime,
      nextAction,
    });

    addWorkItem({
      category: 'follow-up',
      status: 'today',
      badgeText: 'Follow-up',
      customerOrTitle: customerName.trim(),
      subtitle: `${needLabel} · ${source}`,
      phone: mobile.trim(),
      dateLabel: `${followUpDate} · ${followUpTime}`,
    });

    showToast(`${customerName.trim()} added to Enquiries & My Work`, 'success');
    router.back();
  };

  return (
    <AppScreen contentContainerStyle={styles.scrollContent}>
      <PageHeader
        title="Create Lead"
        subtitle="Enter mobile first. Saved customer details will appear automatically."
      />

      {/* Card 1: Customer */}
      <SurfaceCard style={styles.sectionCard}>
          <Text style={styles.fieldLabel}>Mobile Number *</Text>
          <TextInput
            value={mobile}
            onChangeText={handleMobileChange}
            placeholder="Enter 10-digit mobile"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="phone-pad"
            maxLength={10}
            style={styles.inputBox}
          />
          <Text style={styles.helperCaption}>{customerHint}</Text>

          <View style={styles.divider} />

          <Text style={styles.fieldLabel}>Customer Name *</Text>
          <TextInput
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Customer full name"
            placeholderTextColor={COLORS.textMuted}
            style={styles.inputBox}
          />
        </SurfaceCard>

        {/* Card 2: Product Need & Preferences */}
        <SurfaceCard style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.iconTile, { backgroundColor: COLORS.blueSoft }]}>
              <Ionicons name="cube" size={16} color={COLORS.blue} />
            </View>
            <Text style={styles.cardTitle}>What does the customer need?</Text>
          </View>

          <Text style={styles.fieldLabel}>Product / general need</Text>
          <TextInput
            value={productNeed}
            onChangeText={setProductNeed}
            placeholder="e.g. 20W USB-C Charger, iPhone 16..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.inputBox}
          />

          <View style={styles.suggestionsWrap}>
            {QUICK_NEEDS.map((chip) => (
              <TouchableOpacity
                key={chip}
                style={styles.suggestionChip}
                onPress={() => setProductNeed(chip)}
              >
                <Text style={styles.suggestionText}>{chip}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.divider} />

          <View style={styles.prefHeader}>
            <Text style={styles.cardTitle}>Product preferences</Text>
            <Text style={styles.optionalTag}>Optional</Text>
          </View>
          <Text style={styles.helperCaption}>
            We will look for stock matching the preferences you enter.
          </Text>

          <View style={styles.twoColRow}>
            <View style={styles.twoColItem}>
              <Text style={styles.fieldLabel}>Category</Text>
              <TextInput
                value={category}
                onChangeText={setCategory}
                placeholder="e.g. Smartwatch"
                placeholderTextColor={COLORS.textMuted}
                style={styles.inputBox}
              />
            </View>
            <View style={styles.twoColItem}>
              <Text style={styles.fieldLabel}>Brand</Text>
              <TextInput
                value={brand}
                onChangeText={setBrand}
                placeholder="e.g. Apple"
                placeholderTextColor={COLORS.textMuted}
                style={styles.inputBox}
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Model</Text>
          <TextInput
            value={model}
            onChangeText={setModel}
            placeholder="Model name"
            placeholderTextColor={COLORS.textMuted}
            style={styles.inputBox}
          />

          <View style={styles.twoColRow}>
            <View style={styles.twoColItem}>
              <Text style={styles.fieldLabel}>Storage</Text>
              <TextInput
                value={storage}
                onChangeText={setStorage}
                placeholder="e.g. 64GB"
                placeholderTextColor={COLORS.textMuted}
                style={styles.inputBox}
              />
            </View>
            <View style={styles.twoColItem}>
              <Text style={styles.fieldLabel}>Colour</Text>
              <TextInput
                value={colour}
                onChangeText={setColour}
                placeholder="e.g. Black · 44mm"
                placeholderTextColor={COLORS.textMuted}
                style={styles.inputBox}
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Other requirements (optional)</Text>
          <TextInput
            value={otherReq}
            onChangeText={setOtherReq}
            placeholder="Condition, battery preference or anything to confirm with the customer"
            placeholderTextColor={COLORS.textMuted}
            multiline
            style={styles.textArea}
          />

          <Text style={styles.helperCaption}>
            Unspecified colour/storage means any. Other requirements are notes
            for staff to verify.
          </Text>
        </SurfaceCard>

        {/* Source Picker Row */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setPickerModal('source')}
        >
          <SurfaceCard style={styles.rowCard}>
            <View style={styles.rowCardInner}>
              <View
                style={[styles.iconTile, { backgroundColor: COLORS.roseSoft }]}
              >
                <Ionicons
                  name="person-add"
                  size={16}
                  color={COLORS.pinkTile}
                />
              </View>
              <Text style={styles.rowCardTitle}>{source}</Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textMuted}
              />
            </View>
          </SurfaceCard>
        </TouchableOpacity>

        {/* More details · Optional */}
        <SurfaceCard style={styles.sectionCard}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.moreHeader}
            onPress={() => setMoreExpanded((v) => !v)}
          >
            <Text style={styles.cardTitle}>More details · Optional</Text>
            <Ionicons
              name={moreExpanded ? 'chevron-up' : 'chevron-forward'}
              size={18}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>

          {moreExpanded && (
            <View style={styles.expandedBlock}>
              <View style={styles.divider} />
              <Text style={styles.fieldLabel}>Expected Deal Value / Budget</Text>
              <TextInput
                value={budget}
                onChangeText={(t) => setBudget(t.replace(/\D/g, ''))}
                placeholder="₹ Amount"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="numeric"
                style={styles.inputBox}
              />

              <Text style={styles.fieldLabel}>Priority</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.selectBox}
                onPress={() => setPickerModal('priority')}
              >
                <Text style={styles.selectValue}>{priority}</Text>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              <View style={styles.twoColRow}>
                <View style={styles.twoColItem}>
                  <Text style={styles.fieldLabel}>Next Follow-up Date</Text>
                  <TextInput
                    value={followUpDate}
                    onChangeText={setFollowUpDate}
                    placeholder="DD/MM/YYYY"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.inputBox}
                  />
                </View>
                <View style={styles.twoColItem}>
                  <Text style={styles.fieldLabel}>Follow-up Time</Text>
                  <TextInput
                    value={followUpTime}
                    onChangeText={setFollowUpTime}
                    placeholder="11:00"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.inputBox}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Next Action</Text>
              <TextInput
                value={nextAction}
                onChangeText={setNextAction}
                style={styles.inputBox}
              />

              <Text style={styles.fieldLabel}>Notes</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Additional notes..."
                placeholderTextColor={COLORS.textMuted}
                style={styles.inputBox}
              />
            </View>
          )}
        </SurfaceCard>

        <AppButton title="Save Lead" onPress={handleSaveLead} />

        <Text style={styles.footnote}>
          Lead tracking is saved on this phone.
        </Text>

      {/* Source / Priority Bottom Sheet */}
      <OptionSheet
        visible={pickerModal !== null}
        title={pickerModal === 'source' ? 'Lead Source' : 'Select Priority'}
        onClose={() => setPickerModal(null)}
        selectedValue={pickerModal === 'source' ? source : priority}
        options={(pickerModal === 'source' ? ENQUIRY_SOURCES : PRIORITIES).map(
          (opt) => ({ value: opt, label: opt })
        )}
        onSelect={(opt) => {
          if (pickerModal === 'source') {
            setSource(opt as EnquirySource);
          } else {
            setPriority(opt as 'Low' | 'Normal' | 'High' | 'Urgent');
          }
          setPickerModal(null);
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
  sectionCard: {
    gap: SPACING.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  inputBox: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  helperCaption: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  suggestionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.blueSoft,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
  },
  prefHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionalTag: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  twoColItem: {
    flex: 1,
    gap: 6,
  },
  textArea: {
    minHeight: 82,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1.5,
    borderColor: COLORS.blue,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    textAlignVertical: 'top',
  },
  rowCard: {
    paddingVertical: 14,
  },
  rowCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  rowCardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  moreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  expandedBlock: {
    gap: SPACING.md,
  },
  selectBox: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  footnote: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
