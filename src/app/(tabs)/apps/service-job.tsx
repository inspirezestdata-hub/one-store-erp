import React, { useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { AppButton } from '../../../components/AppButton';
import { AppInput } from '../../../components/AppInput';
import { OptionSheet } from '../../../components/OptionSheet';
import {
  PHONE_MODELS_CATALOG,
  SERVICE_TECHNICIANS,
} from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors } from '../../../theme/tokens';

const RECEIVED_ITEMS: { key: string; label: string; icon: string }[] = [
  { key: 'sim1', label: 'SIM 1', icon: 'card-outline' },
  { key: 'sim2', label: 'SIM 2', icon: 'card-outline' },
  { key: 'sim-tray', label: 'SIM tray', icon: 'tablet-landscape-outline' },
  { key: 'pouch', label: 'Pouch / Case', icon: 'phone-portrait-outline' },
  { key: 'charger', label: 'Charger', icon: 'battery-charging-outline' },
  { key: 'usb', label: 'USB cable', icon: 'git-merge-outline' },
  { key: 'box', label: 'Box', icon: 'cube' },
  { key: 'memory', label: 'Memory card', icon: 'albums-outline' },
  { key: 'invoice', label: 'Invoice', icon: 'document-text-outline' },
  { key: 'earphones', label: 'Earphones', icon: 'headset-outline' },
  { key: 'sd-tray', label: 'SD card tray', icon: 'browsers-outline' },
  { key: 'stylus', label: 'Stylus', icon: 'pencil-outline' },
];

const VISIBLE_CONDITIONS = [
  'Clean · Minimal wear',
  'Minor frame / back scratches',
  'Cracked display glass',
  'Back glass cracked / dented',
  'Dead device · No power',
];

type JobModalType =
  | 'brand'
  | 'model'
  | 'request-model'
  | 'brand-requests'
  | 'condition'
  | 'technician'
  | 'history'
  | null;

export default function ServiceJobScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const {
    openModal,
    saveDraft,
    serviceJobs,
    addServiceJob,
    customerProfiles,
    showToast,
  } = useAppState();

  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [mobile, setMobile] = useState('');
  const [customerBadge, setCustomerBadge] = useState<
    'New customer' | 'Existing customer'
  >('New customer');
  const [customerHint, setCustomerHint] = useState(
    'New customer · Add the details below.'
  );
  const [customerName, setCustomerName] = useState('');
  const [altNumber, setAltNumber] = useState('');
  const [whatsappSame, setWhatsappSame] = useState(true);
  const [extraExpanded, setExtraExpanded] = useState(false);
  const [place, setPlace] = useState('');
  const [address, setAddress] = useState('');
  const [dob, setDob] = useState('');

  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [complaint, setComplaint] = useState('');
  const [imei1, setImei1] = useState('');
  const [imei2, setImei2] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [receivedItems, setReceivedItems] = useState<string[]>([]);
  const [phoneOnly, setPhoneOnly] = useState(false);
  const [otherItemNote, setOtherItemNote] = useState('');
  const [showOtherNote, setShowOtherNote] = useState(false);
  const [devicePhotos, setDevicePhotos] = useState<Record<string, string>>({});
  const [visibleCondition, setVisibleCondition] = useState('');

  const [techIndex, setTechIndex] = useState(0);
  const [assignedTech, setAssignedTech] = useState('Assign later');
  const [whatsappReceiptConsent, setWhatsappReceiptConsent] = useState(false);

  const [activeModal, setActiveModal] = useState<JobModalType>(null);
  const [missingModelInput, setMissingModelInput] = useState('');
  const [requestedModels, setRequestedModels] = useState<string[]>([
    'Nothing Phone (3) · Requested 29 Nov',
  ]);

  const allBrands = useMemo(
    () => Array.from(new Set(PHONE_MODELS_CATALOG.map((m) => m.brand))),
    []
  );

  const brandModels = useMemo(
    () =>
      PHONE_MODELS_CATALOG.filter(
        (m) => !selectedBrand || m.brand === selectedBrand
      ),
    [selectedBrand]
  );

  const currentRecommendedTech = SERVICE_TECHNICIANS[techIndex];

  const handleCheckCustomer = () => {
    Haptics.selectionAsync().catch(() => {});
    const digits = mobile.replace(/\D/g, '').slice(-10);
    const match = customerProfiles.find(
      (c) => c.mobile.replace(/\D/g, '').slice(-10) === digits
    );
    if (match) {
      setCustomerName(match.name);
      setCustomerBadge('Existing customer');
      setCustomerHint(`Matched ${match.name} (${match.place || 'Customer 360'})`);
    } else {
      setCustomerBadge('New customer');
      setCustomerHint('New customer · Add the details below.');
    }
  };

  const handleStep1Continue = () => {
    if (!mobile.trim() || !customerName.trim()) {
      showToast(
        'Enter both Mobile Number and Customer Name to continue.',
        'warning'
      );
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    setStep(2);
  };

  const handleStep2Continue = () => {
    if (!selectedModel.trim() || !complaint.trim()) {
      showToast(
        'Choose a Brand / Model and enter the Customer Complaint.',
        'warning'
      );
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    setStep(3);
  };

  const toggleReceivedItem = (label: string) => {
    Haptics.selectionAsync().catch(() => {});
    setPhoneOnly(false);
    setReceivedItems((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handlePhoneOnly = () => {
    Haptics.selectionAsync().catch(() => {});
    setPhoneOnly((prev) => {
      const next = !prev;
      if (next) setReceivedItems([]);
      return next;
    });
  };

  const pickDevicePhoto = async (side: string) => {
    Haptics.selectionAsync().catch(() => {});
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (!res.canceled && res.assets[0]) {
      setDevicePhotos((prev) => ({ ...prev, [side]: res.assets[0].uri }));
    }
  };

  const triggerSmsCheck = (imei: string, slotLabel: string) => {
    Haptics.selectionAsync().catch(() => {});
    const body = imei.trim() ? `KYM ${imei.trim()}` : 'KYM ';
    const sep = Platform.OS === 'ios' ? '&' : '?';
    Linking.openURL(`sms:14422${sep}body=${encodeURIComponent(body)}`).catch(
      () => {
        showToast(
          `SMS ${slotLabel}: send "${body}" to 14422 from Messages.`,
          'info'
        );
      }
    );
  };

  const handleSaveDraft = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const ref =
      selectedModel ||
      customerName ||
      mobile ||
      `${Math.floor(4660 + Math.random() * 200)}`;
    saveDraft('Service Entry', ref);
    showToast('Draft saved to Continue Draft on Home.', 'success');
  };

  const handleSubmitJob = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const created = addServiceJob({
      customerName: customerName.trim() || 'Walk-in Customer',
      mobile: mobile.trim() || 'Not provided',
      device: selectedModel || `${selectedBrand} Device`.trim(),
      complaint: complaint.trim() || 'General checkup',
      technician: assignedTech,
      brand: selectedBrand || undefined,
      imei1: imei1.trim() || undefined,
      imei2: imei2.trim() || undefined,
      serialNumber: serialNumber.trim() || undefined,
      receivedItems: phoneOnly ? ['Phone only'] : receivedItems,
      visibleCondition: visibleCondition || undefined,
      devicePhotos,
    });
    showToast(`${created.jobNumber} · ${created.device} logged.`, 'success');
    router.back();
  };

  const accessoriesSummary = phoneOnly
    ? 'Phone only · No accessories'
    : receivedItems.length > 0
      ? receivedItems.join(', ')
      : 'Not recorded';

  const photoUris = Object.values(devicePhotos);

  return (
    <AppScreen>
        <PageHeader
          title="New Service Job"
          subtitle="3-step service job intake"
          onBack={() => {
            if (step > 1) setStep((s) => (s - 1) as 1 | 2 | 3);
            else router.back();
          }}
          rightElement={
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.historyPill}
              onPress={() => setActiveModal('history')}
            >
              <Ionicons name="time-outline" size={16} color={COLORS.emerald} />
              <Text style={styles.historyPillText}>History</Text>
            </TouchableOpacity>
          }
        />

        {/* Connected Progress Stepper */}
        <SurfaceCard style={styles.stepperCard} noPadding>
          <View style={styles.stepperRow}>
            {(
              [
                { num: 1, label: 'Customer' },
                { num: 2, label: 'Device' },
                { num: 3, label: 'Submit' },
              ] as const
            ).map((s, idx) => {
              const isActive = step === s.num;
              const isDone = step > s.num;
              return (
                <React.Fragment key={s.num}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.stepItem}
                    onPress={() => {
                      if (s.num <= step) setStep(s.num);
                    }}
                  >
                    <View
                      style={[
                        styles.stepCircle,
                        isActive && styles.stepCircleActive,
                        isDone && styles.stepCircleDone,
                      ]}
                    >
                      {isDone ? (
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      ) : (
                        <Text
                          style={[
                            styles.stepNum,
                            isActive && styles.stepNumActive,
                          ]}
                        >
                          {s.num}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        isActive && styles.stepLabelActive,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                  {idx < 2 && <View style={styles.stepConnector} />}
                </React.Fragment>
              );
            })}
          </View>
        </SurfaceCard>

        {/* STEP 1: CUSTOMER */}
        {step === 1 && (
          <>
            <SurfaceCard style={styles.mainCard}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleGroup}>
                  <View
                    style={[styles.iconTile, { backgroundColor: COLORS.tealSoft }]}
                  >
                    <Ionicons name="people" size={16} color={COLORS.teal} />
                  </View>
                  <Text style={styles.cardHeaderTitle}>Customer</Text>
                </View>
                <View style={styles.customerBadgePill}>
                  <Text style={styles.customerBadgeText}>{customerBadge}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.fieldRowBetween}>
                <Text style={styles.fieldLabel}>Mobile Number *</Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleCheckCustomer}
                >
                  <Text style={styles.greenAction}>Check / Retry</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                value={mobile}
                onChangeText={(t) =>
                  setMobile(t.replace(/\D/g, '').slice(0, 10))
                }
                placeholder="Enter 10-digit mobile"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="phone-pad"
                maxLength={10}
                style={styles.inputBox}
              />
              <Text style={styles.greenStatus}>{customerHint}</Text>

              <Text style={styles.fieldLabel}>Customer Name *</Text>
              <TextInput
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Full name"
                placeholderTextColor={COLORS.textMuted}
                style={styles.inputBox}
              />

              <Text style={styles.fieldLabel}>Alternate Number (Optional)</Text>
              <TextInput
                value={altNumber}
                onChangeText={(t) =>
                  setAltNumber(t.replace(/\D/g, '').slice(0, 10))
                }
                placeholder="Optional alternate phone"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="phone-pad"
                maxLength={10}
                style={styles.inputBox}
              />

              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.checkboxCard}
                onPress={() => setWhatsappSame((v) => !v)}
              >
                <View
                  style={[
                    styles.checkboxSquare,
                    whatsappSame && styles.checkboxChecked,
                  ]}
                >
                  {whatsappSame && (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  )}
                </View>
                <Text style={styles.checkboxText}>
                  WhatsApp same as mobile
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.accordionTrigger}
                onPress={() => setExtraExpanded((v) => !v)}
              >
                <Text style={styles.accordionLabel}>
                  Place, address &amp; birthday (Optional)
                </Text>
                <Ionicons
                  name={extraExpanded ? 'chevron-up' : 'chevron-down'}
                  size={17}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              {extraExpanded && (
                <View style={styles.extraFieldsWrap}>
                  <Text style={styles.fieldLabel}>Place</Text>
                  <TextInput
                    value={place}
                    onChangeText={setPlace}
                    placeholder="City / town"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.inputBox}
                  />

                  <Text style={styles.fieldLabel}>Address</Text>
                  <TextInput
                    value={address}
                    onChangeText={setAddress}
                    placeholder="Street / landmark"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.inputBox}
                  />

                  <Text style={styles.fieldLabel}>Date of Birth</Text>
                  <TextInput
                    value={dob}
                    onChangeText={setDob}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.inputBox}
                  />
                </View>
              )}
            </SurfaceCard>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.primaryBlueBtn}
              onPress={handleStep1Continue}
            >
              <Text style={styles.primaryBlueText}>Continue to Device →</Text>
            </TouchableOpacity>
          </>
        )}

        {/* STEP 2: DEVICE */}
        {step === 2 && (
          <>
            <SurfaceCard style={styles.mainCard}>
              <View style={styles.cardTitleGroup}>
                <View style={[styles.iconTile, { backgroundColor: COLORS.blueSoft }]}>
                  <Ionicons
                    name="phone-portrait"
                    size={16}
                    color={COLORS.blue}
                  />
                </View>
                <Text style={styles.cardHeaderTitle}>Device Details</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.twoColRow}>
                <View style={styles.twoColItem}>
                  <Text style={styles.fieldLabel}>Brand *</Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.pickerRow}
                    onPress={() => {
                      setActiveModal('brand');
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerText,
                        !selectedBrand && { color: COLORS.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {selectedBrand || 'Choose brand'}
                    </Text>
                    <Ionicons
                      name="chevron-down"
                      size={16}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.twoColItem}>
                  <Text style={styles.fieldLabel}>Model *</Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.pickerRow}
                    onPress={() => {
                      setActiveModal('model');
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerText,
                        !selectedModel && { color: COLORS.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {selectedModel || 'Choose model'}
                    </Text>
                    <Ionicons
                      name="chevron-down"
                      size={16}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.modelLinksRow}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.inlineIconAction}
                  onPress={() => setActiveModal('request-model')}
                >
                  <Ionicons name="add-circle-outline" size={16} color={COLORS.blue} />
                  <Text style={styles.blueLink}>Request Model</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.inlineIconAction}
                  onPress={() => setActiveModal('brand-requests')}
                >
                  <Ionicons
                    name="time-outline"
                    size={16}
                    color={COLORS.emerald}
                  />
                  <Text style={styles.greenAction}>View Requests</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Customer Complaint *</Text>
              <TextInput
                value={complaint}
                onChangeText={setComplaint}
                placeholder="What needs to be repaired?"
                placeholderTextColor={COLORS.textMuted}
                multiline
                style={styles.complaintArea}
              />

              <Text style={styles.fieldLabel}>IMEI 1</Text>
              <View style={styles.scanRow}>
                <TextInput
                  value={imei1}
                  onChangeText={(t) =>
                    setImei1(t.replace(/\D/g, '').slice(0, 15))
                  }
                  placeholder="15 digits"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="numeric"
                  maxLength={15}
                  style={[styles.inputBox, { flex: 1 }]}
                />
                <TouchableOpacity
                  style={styles.qrBtn}
                  onPress={() => router.push('/scan')}
                >
                  <Ionicons
                    name="qr-code-outline"
                    size={20}
                    color={COLORS.blue}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>IMEI 2 (Optional)</Text>
              <View style={styles.scanRow}>
                <TextInput
                  value={imei2}
                  onChangeText={(t) =>
                    setImei2(t.replace(/\D/g, '').slice(0, 15))
                  }
                  placeholder="Optional"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="numeric"
                  maxLength={15}
                  style={[styles.inputBox, { flex: 1 }]}
                />
                <TouchableOpacity
                  style={styles.qrBtn}
                  onPress={() => router.push('/scan')}
                >
                  <Ionicons
                    name="qr-code-outline"
                    size={20}
                    color={COLORS.blue}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Serial Number (Optional)</Text>
              <View style={styles.scanRow}>
                <TextInput
                  value={serialNumber}
                  onChangeText={setSerialNumber}
                  placeholder="Optional"
                  placeholderTextColor={COLORS.textMuted}
                  style={[styles.inputBox, { flex: 1 }]}
                />
                <TouchableOpacity
                  style={styles.qrBtn}
                  onPress={() => router.push('/scan')}
                >
                  <Ionicons
                    name="qr-code-outline"
                    size={20}
                    color={COLORS.blue}
                  />
                </TouchableOpacity>
              </View>

              {/* Government IMEI Check */}
              <View style={styles.govImeiBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardTitleGroup}>
                    <Ionicons
                      name="shield-checkmark"
                      size={18}
                      color={COLORS.emerald}
                    />
                    <Text style={styles.govTitle}>Government IMEI Check</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      openModal({ type: 'imei-check', initialImei: imei1 })
                    }
                  >
                    <Text style={styles.blueLink}>Online &gt;</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.twoColRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.smsBtn}
                    onPress={() => triggerSmsCheck(imei1, 'IMEI 1')}
                  >
                    <Text style={styles.smsBtnText}>SMS IMEI 1</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.smsBtn}
                    onPress={() => triggerSmsCheck(imei2, 'IMEI 2')}
                  >
                    <Text style={styles.smsBtnText}>SMS IMEI 2</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </SurfaceCard>

            {/* Received with Phone */}
            <SurfaceCard style={styles.mainCard}>
              <View style={styles.cardTitleGroup}>
                <View style={[styles.iconTile, { backgroundColor: COLORS.blueSoft }]}>
                  <Ionicons name="cube" size={16} color={COLORS.blue} />
                </View>
                <Text style={styles.cardHeaderTitle}>Received with Phone</Text>
              </View>

              <View style={styles.accessoriesGrid}>
                {RECEIVED_ITEMS.map((item) => {
                  const selected = receivedItems.includes(item.label);
                  return (
                    <TouchableOpacity
                      key={item.key}
                      activeOpacity={0.8}
                      style={[
                        styles.accTile,
                        selected && styles.accTileSelected,
                      ]}
                      onPress={() => toggleReceivedItem(item.label)}
                    >
                      <Ionicons
                        name={item.icon as any}
                        size={20}
                        color={selected ? '#FFFFFF' : COLORS.textPrimary}
                      />
                      <Text
                        style={[
                          styles.accTileLabel,
                          selected && { color: '#FFFFFF' },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.phoneOnlyBtn,
                  phoneOnly && styles.phoneOnlyBtnActive,
                ]}
                onPress={handlePhoneOnly}
              >
                <Ionicons
                  name="phone-portrait"
                  size={16}
                  color={phoneOnly ? '#FFFFFF' : COLORS.blue}
                />
                <Text
                  style={[
                    styles.phoneOnlyText,
                    phoneOnly && { color: '#FFFFFF' },
                  ]}
                >
                  Phone only · No accessories
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.otherNoteRow}
                onPress={() => setShowOtherNote((v) => !v)}
              >
                <Text style={styles.otherNoteLabel}>
                  + Other item / note (optional)
                </Text>
                <Ionicons
                  name={showOtherNote ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>

              {showOtherNote && (
                <TextInput
                  value={otherItemNote}
                  onChangeText={setOtherItemNote}
                  placeholder="Describe any other item handed over..."
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.inputBox}
                />
              )}
            </SurfaceCard>

            {/* Device Photos */}
            <SurfaceCard style={styles.mainCard}>
              <View style={styles.cardTitleGroup}>
                <View
                  style={[styles.iconTile, { backgroundColor: COLORS.purpleSoft }]}
                >
                  <Ionicons name="camera" size={16} color={COLORS.purple} />
                </View>
                <Text style={styles.cardHeaderTitle}>Device Photos</Text>
              </View>

              <View style={styles.photosGrid2x2}>
                {(
                  [
                    { key: 'front', label: 'Front' },
                    { key: 'back', label: 'Back' },
                    { key: 'left', label: 'Left' },
                    { key: 'right', label: 'Right' },
                  ] as const
                ).map((slot) => {
                  const uri = devicePhotos[slot.key];
                  return (
                    <TouchableOpacity
                      key={slot.key}
                      activeOpacity={0.82}
                      style={styles.photoBoxLarge}
                      onPress={() => pickDevicePhoto(slot.key)}
                    >
                      {uri ? (
                        <Image source={{ uri }} style={styles.photoPreview} />
                      ) : (
                        <View style={styles.purpleCamLarge}>
                          <Ionicons name="camera" size={18} color="#FFFFFF" />
                        </View>
                      )}
                      <Text style={styles.photoBoxLabel}>
                        {slot.label} + Photo
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </SurfaceCard>

            {/* Visible Condition */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setActiveModal('condition')}
            >
              <SurfaceCard style={styles.conditionCard}>
                <View style={styles.conditionRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.conditionTitle}>Visible condition</Text>
                    <Text style={styles.helperCaption}>
                      {visibleCondition || 'Tap to record scratches or damage'}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.textMuted}
                  />
                </View>
              </SurfaceCard>
            </TouchableOpacity>

            <View style={styles.twoColRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.backStepBtn}
                onPress={() => setStep(1)}
              >
                <Text style={styles.backStepText}>Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.primaryBlueBtn, { flex: 1.5 }]}
                onPress={handleStep2Continue}
              >
                <Text style={styles.primaryBlueText}>Review &amp; Submit →</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* STEP 3: SUBMIT */}
        {step === 3 && (
          <>
            <SurfaceCard style={styles.mainCard}>
              <View style={styles.reviewPill}>
                <Text style={styles.reviewPillText}>Review Job Entry</Text>
              </View>

              <Text style={styles.reviewCustomerName}>
                {customerName || 'Customer'}
              </Text>
              <Text style={styles.reviewMobileLine}>
                {mobile || '—'}
                {altNumber ? ` · Alt: ${altNumber}` : ''}
              </Text>

              <View style={styles.reviewTable}>
                {[
                  {
                    k: 'WhatsApp',
                    v: whatsappSame ? mobile || 'Same' : altNumber || '—',
                  },
                  { k: 'Place', v: place || '—' },
                  { k: 'Address', v: address || '—' },
                  { k: 'Birth date', v: dob || '—' },
                ].map((row) => (
                  <View key={row.k} style={styles.reviewRow}>
                    <Text style={styles.reviewKey}>{row.k}</Text>
                    <Text style={styles.reviewVal}>{row.v}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.divider} />

              <Text style={styles.reviewDeviceTitle}>
                {selectedModel || 'Device'}
              </Text>
              <Text style={styles.reviewComplaint}>
                {complaint || 'No complaint entered'}
              </Text>

              <View style={styles.reviewTable}>
                {[
                  { k: 'IMEI 1', v: imei1 || '—' },
                  { k: 'IMEI 2', v: imei2 || '—' },
                  { k: 'Serial', v: serialNumber || '—' },
                  { k: 'Accessories', v: accessoriesSummary },
                ].map((row) => (
                  <View key={row.k} style={styles.reviewRow}>
                    <Text style={styles.reviewKey}>{row.k}</Text>
                    <Text
                      style={[styles.reviewVal, { flex: 1, textAlign: 'right' }]}
                    >
                      {row.v}
                    </Text>
                  </View>
                ))}
              </View>

              {photoUris.length > 0 && (
                <View style={styles.reviewThumbRow}>
                  {photoUris.map((uri, i) => (
                    <Image
                      key={`thumb-${i}`}
                      source={{ uri }}
                      style={styles.reviewThumb}
                    />
                  ))}
                </View>
              )}
            </SurfaceCard>

            {/* Assign Technician */}
            <SurfaceCard style={styles.mainCard}>
              <View style={styles.cardTitleGroup}>
                <View style={[styles.iconTile, { backgroundColor: COLORS.tealSoft }]}>
                  <Ionicons name="people" size={16} color={COLORS.teal} />
                </View>
                <Text style={styles.cardHeaderTitle}>Assign Technician</Text>
              </View>

              <SurfaceCard variant="tintBlue" style={styles.smartMatchCard}>
                <View style={styles.smartMatchHeader}>
                  <Text style={styles.smartMatchTitle}>
                    Smart Technician Match
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setTechIndex((i) => (i + 1) % SERVICE_TECHNICIANS.length);
                    }}
                  >
                    <Text style={styles.greenAction}>Refresh</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.techName}>
                  {currentRecommendedTech.name}
                </Text>

                <View style={styles.techQuoteRow}>
                  <View style={styles.techVerticalBar} />
                  <Text style={styles.techQuoteText}>
                    {currentRecommendedTech.note}
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.chooseTechBtn}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setAssignedTech(currentRecommendedTech.name);
                  }}
                >
                  <Text style={styles.chooseTechText}>
                    Choose {currentRecommendedTech.name}
                  </Text>
                </TouchableOpacity>
              </SurfaceCard>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.assignLaterBox}
                onPress={() => setActiveModal('technician')}
              >
                <Text style={styles.assignLaterText}>{assignedTech}</Text>
                <Ionicons
                  name="chevron-down"
                  size={17}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.checkboxCard}
                onPress={() => setWhatsappReceiptConsent((v) => !v)}
              >
                <View
                  style={[
                    styles.checkboxSquare,
                    whatsappReceiptConsent && styles.checkboxChecked,
                  ]}
                >
                  {whatsappReceiptConsent && (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  )}
                </View>
                <Text style={styles.checkboxText}>
                  Customer agrees to receive job receipt on WhatsApp
                </Text>
              </TouchableOpacity>
            </SurfaceCard>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.primaryBlueBtn}
              onPress={handleSubmitJob}
            >
              <Text style={styles.primaryBlueText}>Submit Job</Text>
            </TouchableOpacity>

            <View style={styles.twoColRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.backStepBtn}
                onPress={() => setStep(2)}
              >
                <Text style={styles.backStepText}>Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.backStepBtn}
                onPress={handleSaveDraft}
              >
                <Text style={styles.backStepText}>Save Draft</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

      <OptionSheet
        visible={activeModal === 'brand'}
        title="Choose Brand"
        searchable
        searchPlaceholder="Search brand..."
        options={allBrands.map((brand) => ({ value: brand, label: brand }))}
        selectedValue={selectedBrand}
        onSelect={(brand) => {
          setSelectedBrand(brand);
          setSelectedModel('');
          setActiveModal(null);
        }}
        onClose={() => setActiveModal(null)}
      />

      <OptionSheet
        visible={activeModal === 'model'}
        title="Choose Model"
        searchable
        searchPlaceholder="Search model..."
        options={brandModels.map((item) => ({
          value: item.model,
          label: item.model,
          subtitle: item.brand,
        }))}
        selectedValue={selectedModel}
        onSelect={(modelName) => {
          const found = PHONE_MODELS_CATALOG.find((m) => m.model === modelName);
          if (found) {
            setSelectedBrand(found.brand);
            setSelectedModel(found.model);
          } else {
            setSelectedModel(modelName);
          }
          setActiveModal(null);
        }}
        onClose={() => setActiveModal(null)}
      />

      <OptionSheet
        visible={activeModal === 'request-model'}
        title="Request Missing Model"
        onClose={() => setActiveModal(null)}
        footer={
          <AppButton
            title="Submit Request"
            variant="primary"
            onPress={() => {
              if (!missingModelInput.trim()) {
                showToast('Enter a model name first.', 'warning');
                return;
              }
              setRequestedModels((prev) => [
                `${missingModelInput.trim()} · Requested today`,
                ...prev,
              ]);
              setSelectedModel(missingModelInput.trim());
              setMissingModelInput('');
              setActiveModal(null);
              showToast('Model request submitted.', 'success');
            }}
            fullWidth
          />
        }
      >
        <AppInput
          label="Brand & Model Name"
          required
          value={missingModelInput}
          onChangeText={setMissingModelInput}
          placeholder="e.g. Vivo V40 Pro"
        />
      </OptionSheet>

      <OptionSheet
        visible={activeModal === 'brand-requests'}
        title="Brand / Model Requests"
        onClose={() => setActiveModal(null)}
      >
        {requestedModels.map((req, i) => (
          <View key={`req-${i}`} style={styles.compactOption}>
            <Text style={styles.modalListTitle}>{req}</Text>
          </View>
        ))}
      </OptionSheet>

      <OptionSheet
        visible={activeModal === 'condition'}
        title="Visible Condition"
        options={VISIBLE_CONDITIONS.map((cond) => ({ value: cond, label: cond }))}
        selectedValue={visibleCondition}
        onSelect={(cond) => {
          setVisibleCondition(cond);
          setActiveModal(null);
        }}
        onClose={() => setActiveModal(null)}
      />

      <OptionSheet
        visible={activeModal === 'technician'}
        title="Assign Technician"
        options={['Assign later', ...SERVICE_TECHNICIANS.map((t) => t.name)].map(
          (opt) => ({ value: opt, label: opt })
        )}
        selectedValue={assignedTech}
        onSelect={(opt) => {
          setAssignedTech(opt);
          setActiveModal(null);
        }}
        onClose={() => setActiveModal(null)}
      />

      <OptionSheet
        visible={activeModal === 'history'}
        title="Job History"
        subtitle={`${serviceJobs.length} recorded service jobs`}
        onClose={() => setActiveModal(null)}
      >
        {serviceJobs.map((job) => (
          <View key={job.id} style={styles.compactOption}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.modalListTitle}>
                {job.jobNumber} · {job.device}
              </Text>
              <Text style={styles.helperCaption}>
                {job.customerName} ({job.mobile}) · {job.status}
              </Text>
              <Text style={styles.helperCaption}>
                {job.complaint} · {job.createdAt}
              </Text>
            </View>
          </View>
        ))}
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
  historyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADII.md,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
  },
  historyPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  stepperCard: {
    borderRadius: RADII.lg,
    marginBottom: SPACING.md,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: COLORS.blue,
  },
  stepCircleDone: {
    backgroundColor: COLORS.emerald,
  },
  stepNum: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  stepNumActive: {
    color: '#FFFFFF',
  },
  stepLabel: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  stepConnector: {
    flex: 1,
    height: 1.5,
    backgroundColor: COLORS.borderStrong,
    marginHorizontal: 8,
  },
  mainCard: {
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitleGroup: {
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
  cardHeaderTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  fieldRowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  inputBox: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  greenStatus: {
    fontSize: 12,
    color: COLORS.emerald,
    fontWeight: '500',
  },
  greenAction: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  blueLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
  customerBadgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.blueSoft,
  },
  customerBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.blue,
  },
  checkboxCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  checkboxSquare: {
    width: 20,
    height: 20,
    borderRadius: RADII.xs,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  checkboxText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  accordionTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  accordionLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  extraFieldsWrap: {
    gap: SPACING.sm + 2,
  },
  primaryBlueBtn: {
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  primaryBlueText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
    marginBottom: SPACING.md,
  },
  twoColItem: {
    flex: 1,
    gap: 6,
  },
  pickerRow: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  pickerText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modelLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineIconAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  helperCaption: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  complaintArea: {
    minHeight: 84,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    textAlignVertical: 'top',
  },
  scanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  qrBtn: {
    width: 46,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  govImeiBox: {
    padding: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    gap: 10,
  },
  govTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  smsBtn: {
    flex: 1,
    height: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  accessoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  accTile: {
    width: '31.3%',
    minHeight: 72,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    gap: 6,
  },
  accTileSelected: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  accTileLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  phoneOnlyBtn: {
    height: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  phoneOnlyBtnActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  phoneOnlyText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
  otherNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  otherNoteLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  photosGrid2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm + 2,
  },
  photoBoxLarge: {
    width: '48.2%',
    height: 112,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  purpleCamLarge: {
    width: 34,
    height: 30,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPreview: {
    width: 60,
    height: 60,
    borderRadius: RADII.sm,
  },
  photoBoxLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  conditionCard: {
    paddingVertical: 14,
    marginBottom: SPACING.md,
  },
  conditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  conditionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  backStepBtn: {
    flex: 1,
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backStepText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  reviewPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.blueSoft,
  },
  reviewPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.blue,
  },
  reviewCustomerName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  reviewMobileLine: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  reviewTable: {
    gap: 8,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reviewKey: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  reviewVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  reviewDeviceTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  reviewComplaint: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  reviewThumbRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  reviewThumb: {
    width: 64,
    height: 64,
    borderRadius: RADII.sm,
  },
  smartMatchCard: {
    gap: 10,
  },
  smartMatchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  smartMatchTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.blue,
  },
  techName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  techQuoteRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  techVerticalBar: {
    width: 3,
    borderRadius: 2,
    backgroundColor: COLORS.blue,
  },
  techQuoteText: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  chooseTechBtn: {
    height: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chooseTechText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.blue,
  },
  assignLaterBox: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.blue,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  assignLaterText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalListTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  compactOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
});
