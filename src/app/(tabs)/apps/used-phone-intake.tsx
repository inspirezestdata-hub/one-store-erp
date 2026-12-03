import React, { useMemo, useState } from 'react';
import {
  Image,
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
import { SearchField } from '../../../components/SearchField';
import { OptionSheet } from '../../../components/OptionSheet';
import {
  PHONE_MODELS_CATALOG,
  PhoneModelCatalogItem,
} from '../../../data/mockData';
import { useAuth } from '../../../context/AuthContext';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors } from '../../../theme/tokens';

const STORAGE_OPTIONS = ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB'];
const CONDITION_OPTIONS = ['Like New', 'Good', 'Fair', 'Needs Repair'];
const ID_DOCUMENT_OPTIONS = ['Aadhaar', 'PAN Card', 'Driving License', 'Voter ID'];
const ACCESSORY_OPTIONS = [
  'Box',
  'Cable',
  'Adapter',
  'Invoice',
  'Case',
  'SIM tray',
  'SIM',
  'Other',
];

type IntakeModalType =
  | 'models'
  | 'storage'
  | 'condition'
  | 'id-doc'
  | 'history'
  | null;

export default function UsedPhoneIntakeScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { staffProfile } = useAuth();
  const { saveDraft, addIntake, intakes, customerProfiles, showToast } =
    useAppState();

  const [mode, setMode] = useState<'Direct Purchase' | 'Exchange'>(
    'Direct Purchase'
  );

  const [customerMobile, setCustomerMobile] = useState('');
  const [customerStatus, setCustomerStatus] = useState(
    'Enter 10-digit mobile number to look up customer'
  );

  const [kycExpanded, setKycExpanded] = useState(false);
  const [kycPermit, setKycPermit] = useState(true);
  const [idDocument, setIdDocument] = useState('Aadhaar');
  const [nameOnId, setNameOnId] = useState('');
  const [idLast4, setIdLast4] = useState('');
  const [kycPhotos, setKycPhotos] = useState<Record<string, string>>({});
  const [staffCompare, setStaffCompare] = useState<
    'none' | 'matched' | 'mismatch'
  >('none');

  const [selectedModel, setSelectedModel] =
    useState<PhoneModelCatalogItem | null>(null);
  const [storage, setStorage] = useState('');
  const [colour, setColour] = useState('');
  const [useSerial, setUseSerial] = useState(false);
  const [imei1, setImei1] = useState('');
  const [imei2, setImei2] = useState('');
  const [showImei2, setShowImei2] = useState(false);
  const [imeiChecked, setImeiChecked] = useState<'none' | 'clean' | 'invalid'>(
    'none'
  );

  const [photosExpanded, setPhotosExpanded] = useState(false);
  const [batteryHealth, setBatteryHealth] = useState('');
  const [condition, setCondition] = useState('Good');
  const [selectedAccessories, setSelectedAccessories] = useState<string[]>([]);
  const [phonePhotos, setPhonePhotos] = useState<Record<string, string>>({});
  const [ownershipConfirmed, setOwnershipConfirmed] = useState(false);
  const [remarks, setRemarks] = useState('');

  const [purchaseAmount, setPurchaseAmount] = useState('');

  const [activeModal, setActiveModal] = useState<IntakeModalType>(null);
  const [modelSearch, setModelSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('All brands');
  const [showBrandDropdown, setShowBrandDropdown] = useState(false);

  const brands = useMemo(() => {
    const unique = Array.from(
      new Set(PHONE_MODELS_CATALOG.map((m) => m.brand))
    );
    return ['All brands', ...unique];
  }, []);

  const filteredModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    return PHONE_MODELS_CATALOG.filter((m) => {
      const brandOk = brandFilter === 'All brands' || m.brand === brandFilter;
      const qOk =
        !q ||
        m.model.toLowerCase().includes(q) ||
        m.brand.toLowerCase().includes(q);
      return brandOk && qOk;
    });
  }, [modelSearch, brandFilter]);

  const handleCheckCustomer = () => {
    Haptics.selectionAsync().catch(() => {});
    const digits = customerMobile.replace(/\D/g, '').slice(-10);
    if (digits.length < 10) {
      setCustomerStatus('Enter a valid 10-digit mobile number');
      return;
    }
    const found = customerProfiles.find(
      (c) => c.mobile.replace(/\D/g, '').slice(-10) === digits
    );
    if (found) {
      setCustomerStatus(`Verified customer: ${found.name} (${found.place || 'Customer'})`);
      setNameOnId(found.name);
    } else {
      setCustomerStatus(`New walk-in customer (${digits})`);
    }
  };

  const handleCheckImei = () => {
    Haptics.selectionAsync().catch(() => {});
    const clean = imei1.trim();
    if (!useSerial && clean.length !== 15) {
      setImeiChecked('invalid');
      showToast('Please enter a 15-digit IMEI to check.', 'warning');
      return;
    }
    if (useSerial && clean.length < 6) {
      setImeiChecked('invalid');
      return;
    }
    setImeiChecked('clean');
  };

  const pickPhotoFor = async (bucket: 'kyc' | 'phone', slotKey: string) => {
    Haptics.selectionAsync().catch(() => {});
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      const uri = res.assets[0].uri;
      if (bucket === 'kyc') {
        setKycPhotos((prev) => ({ ...prev, [slotKey]: uri }));
      } else {
        setPhonePhotos((prev) => ({ ...prev, [slotKey]: uri }));
      }
    }
  };

  const toggleAccessory = (item: string) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedAccessories((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleSaveDraft = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const ref =
      selectedModel?.model ??
      (customerMobile || `Intake-${Math.floor(100 + Math.random() * 899)}`);
    saveDraft('Used Phone Intake', ref);
    showToast('Draft saved to Continue Draft on your Home screen.', 'success');
  };

  const handleSaveIntake = () => {
    if (!selectedModel) {
      showToast('Please choose the old phone brand/model first.', 'warning');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    addIntake({
      mode,
      model: selectedModel.model,
      storage: storage || 'Unspecified',
      imei: imei1 || 'Not entered',
      customerMobile: customerMobile || 'Walk-in',
      amount: Math.max(0, Number(purchaseAmount) || 0),
      kycStatus:
        staffCompare === 'matched'
          ? 'Staff compared · Pending'
          : 'Verification pending',
      kycPhotos,
      phonePhotos,
      remarks: remarks.trim() || undefined,
      accessories: selectedAccessories,
      batteryHealth: batteryHealth.trim() || undefined,
      condition,
      idDocument,
      nameOnId: nameOnId.trim() || undefined,
      idLast4: idLast4.trim() || undefined,
    });
    showToast(`${selectedModel.model} (${mode}) saved to intake history.`, 'success');
  };

  return (
    <AppScreen>
      <PageHeader
        title="Used Phone Intake"
        subtitle={`${staffProfile?.branchName ?? 'One Store'} · Cloud Sync`}
        rightElement={
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.historyPill}
            onPress={() => setActiveModal('history')}
          >
            <Ionicons name="time-outline" size={16} color={COLORS.blue} />
            <Text style={styles.historyPillText}>History</Text>
          </TouchableOpacity>
        }
      />

      {/* Mode Segmented Toggle */}
      <SurfaceCard style={styles.modeSwitchCard} noPadding variant="strong">
          <View style={styles.modeSwitchInner}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.modeBtn,
                mode === 'Direct Purchase' && styles.modeBtnActive,
              ]}
              onPress={() => setMode('Direct Purchase')}
            >
              <Ionicons
                name="cart"
                size={17}
                color={
                  mode === 'Direct Purchase' ? '#FFFFFF' : COLORS.emerald
                }
              />
              <Text
                style={[
                  styles.modeBtnText,
                  mode === 'Direct Purchase' && styles.modeBtnTextActive,
                ]}
              >
                Direct Purchase
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.modeBtn,
                mode === 'Exchange' && styles.modeBtnActive,
              ]}
              onPress={() => setMode('Exchange')}
            >
              <Ionicons
                name="swap-horizontal"
                size={17}
                color={mode === 'Exchange' ? '#FFFFFF' : COLORS.blue}
              />
              <Text
                style={[
                  styles.modeBtnText,
                  mode === 'Exchange' && styles.modeBtnTextActive,
                ]}
              >
                Exchange
              </Text>
            </TouchableOpacity>
          </View>
        </SurfaceCard>

        {/* 1. Customer */}
        <SurfaceCard style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleGroup}>
              <View style={[styles.iconTile, { backgroundColor: COLORS.tealSoft }]}>
                <Ionicons name="people" size={16} color={COLORS.teal} />
              </View>
              <Text style={styles.sectionTitle}>1. Customer</Text>
            </View>
            <TouchableOpacity activeOpacity={0.75} onPress={handleCheckCustomer}>
              <Text style={styles.blueActionLink}>Check / Retry</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <Text style={styles.fieldLabel}>Mobile number</Text>
          <TextInput
            value={customerMobile}
            onChangeText={(t) =>
              setCustomerMobile(t.replace(/\D/g, '').slice(0, 10))
            }
            placeholder="Enter 10-digit mobile"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="phone-pad"
            maxLength={10}
            style={styles.inputBox}
          />
          <Text style={styles.helperLine}>{customerStatus}</Text>
        </SurfaceCard>

        {/* 2. Seller KYC Accordion */}
        <SurfaceCard style={styles.sectionCard}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.accordionHeader}
            onPress={() => setKycExpanded((v) => !v)}
          >
            <View style={styles.sectionTitleGroup}>
              <View
                style={[styles.iconTile, { backgroundColor: COLORS.amberSoft }]}
              >
                <Ionicons
                  name="shield-outline"
                  size={16}
                  color={COLORS.amberText}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>2. Seller KYC</Text>
                <Text style={styles.kycSub}>
                  ID · Customer photo · Staff review
                </Text>
              </View>
            </View>

            <View style={styles.kycRightGroup}>
              <View
                style={[
                  styles.pendingPill,
                  staffCompare === 'mismatch' && styles.mismatchPill,
                ]}
              >
                <Text
                  style={[
                    styles.pendingPillText,
                    staffCompare === 'mismatch' && styles.mismatchPillText,
                  ]}
                >
                  {staffCompare === 'matched'
                    ? 'Compared'
                    : staffCompare === 'mismatch'
                      ? 'Mismatch'
                      : 'Pending'}
                </Text>
              </View>
              <Ionicons
                name={kycExpanded ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={COLORS.textSecondary}
              />
            </View>
          </TouchableOpacity>

          {kycExpanded && (
            <View style={styles.expandedBlock}>
              <View style={styles.divider} />
              <Text style={styles.helperLine}>
                Manual review only · Aadhaar OTP / Face service not connected.
              </Text>

              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.checkboxRow}
                onPress={() => setKycPermit((v) => !v)}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    kycPermit && styles.checkboxChecked,
                  ]}
                >
                  {kycPermit && (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  )}
                </View>
                <Text style={styles.checkboxLabel}>
                  Customer permits this identity check for the purchase /
                  exchange.
                </Text>
              </TouchableOpacity>

              <Text style={styles.fieldLabel}>ID document</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.selectBox}
                onPress={() => setActiveModal('id-doc')}
              >
                <Text style={styles.selectValue}>{idDocument}</Text>
                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              <View style={styles.twoColRow}>
                <View style={styles.twoColItem}>
                  <Text style={styles.fieldLabel}>Name on ID</Text>
                  <TextInput
                    value={nameOnId}
                    onChangeText={setNameOnId}
                    placeholder="Full name"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.inputBox}
                  />
                </View>
                <View style={styles.twoColItem}>
                  <Text style={styles.fieldLabel}>Last 4 digits</Text>
                  <TextInput
                    value={idLast4}
                    onChangeText={(t) =>
                      setIdLast4(t.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="0000"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    maxLength={4}
                    style={styles.inputBox}
                  />
                </View>
              </View>

              <View style={styles.kycPhotoRow}>
                {[
                  { key: 'id-front', label: 'Masked ID front' },
                  { key: 'id-back', label: 'Masked ID back' },
                  { key: 'cust-photo', label: 'Customer photo' },
                ].map((slot) => {
                  const uri = kycPhotos[slot.key];
                  return (
                    <TouchableOpacity
                      key={slot.key}
                      activeOpacity={0.8}
                      style={styles.photoTile}
                      onPress={() => pickPhotoFor('kyc', slot.key)}
                    >
                      {uri ? (
                        <Image source={{ uri }} style={styles.photoThumb} />
                      ) : (
                        <View style={styles.purpleCamIcon}>
                          <Ionicons name="camera" size={18} color="#FFFFFF" />
                        </View>
                      )}
                      <Text style={styles.photoTileLabel}>{slot.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>
                Compare person with ID photo
              </Text>
              <View style={styles.twoColRow}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.compareBtn,
                    staffCompare === 'matched' && styles.compareBtnActive,
                  ]}
                  onPress={() => setStaffCompare('matched')}
                >
                  <Ionicons name="checkmark-circle" size={17} color={COLORS.emerald} />
                  <Text style={styles.compareBtnText}>Matched</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.compareBtn,
                    staffCompare === 'mismatch' && styles.compareBtnActiveRed,
                  ]}
                  onPress={() => setStaffCompare('mismatch')}
                >
                  <Ionicons name="close-circle" size={17} color={COLORS.red} />
                  <Text style={styles.compareBtnText}>Mismatch</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.serviceStatusBox}>
                {[
                  'Aadhaar OTP',
                  'Face authentication',
                  'Digital QR verification',
                ].map((srv) => (
                  <View key={srv} style={styles.serviceStatusRow}>
                    <Text style={styles.serviceLabel}>{srv}</Text>
                    <Text style={styles.serviceValue}>Not connected</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </SurfaceCard>

        {/* 3. Old Phone */}
        <SurfaceCard style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleGroup}>
              <View style={[styles.iconTile, { backgroundColor: COLORS.blueSoft }]}>
                <Ionicons
                  name="phone-portrait"
                  size={16}
                  color={COLORS.blue}
                />
              </View>
              <Text style={styles.sectionTitle}>3. Old Phone &amp; IMEI</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.modelPickerBtn}
            onPress={() => setActiveModal('models')}
          >
            <Ionicons name="search" size={17} color={COLORS.textMuted} />
            <Text
              style={[
                styles.modelPickerText,
                !selectedModel && { color: COLORS.textMuted },
              ]}
            >
              {selectedModel ? selectedModel.model : 'Search brand / model...'}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={17}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>

          <View style={styles.twoColRow}>
            <View style={styles.twoColItem}>
              <Text style={styles.fieldLabel}>Storage</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.selectBox}
                onPress={() => setActiveModal('storage')}
              >
                <Text
                  style={[
                    styles.selectValue,
                    !storage && { color: COLORS.textMuted },
                  ]}
                >
                  {storage || 'Select'}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.twoColItem}>
              <Text style={styles.fieldLabel}>Colour</Text>
              <TextInput
                value={colour}
                onChangeText={setColour}
                placeholder="e.g. Black"
                placeholderTextColor={COLORS.textMuted}
                style={styles.inputBox}
              />
            </View>
          </View>

          <View style={styles.imeiLabelRow}>
            <Text style={styles.fieldLabel}>
              {useSerial ? 'Serial Number' : 'IMEI 1'}
            </Text>
            <TouchableOpacity onPress={() => setUseSerial((v) => !v)}>
              <Text style={styles.blueActionLink}>
                {useSerial ? 'Use IMEI' : 'Use serial'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.imeiInputRow}>
            <TextInput
              value={imei1}
              onChangeText={setImei1}
              placeholder={
                useSerial ? 'Scan or enter serial' : 'Scan or enter 15 digits'
              }
              placeholderTextColor={COLORS.textMuted}
              keyboardType={useSerial ? 'default' : 'numeric'}
              maxLength={useSerial ? 24 : 15}
              style={[styles.inputBox, { flex: 1 }]}
            />
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.qrIconBtn}
              onPress={() => router.push('/scan')}
            >
              <Ionicons
                name="qr-code-outline"
                size={20}
                color={COLORS.blue}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.imeiCheckBox}>
            <View style={styles.imeiCheckLeft}>
              <Ionicons
                name={
                  imeiChecked === 'clean'
                    ? 'shield-checkmark'
                    : 'shield-outline'
                }
                size={18}
                color={
                  imeiChecked === 'clean' ? COLORS.emerald : COLORS.amberText
                }
              />
              <Text style={styles.imeiCheckLabel}>IMEI Check</Text>
              <View
                style={[
                  styles.notCheckedPill,
                  imeiChecked === 'clean' && styles.checkedCleanPill,
                ]}
              >
                <Text
                  style={[
                    styles.notCheckedText,
                    imeiChecked === 'clean' && styles.checkedCleanText,
                  ]}
                >
                  {imeiChecked === 'clean' ? 'Clean' : 'Not checked'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.checkImeiBtn}
              onPress={handleCheckImei}
            >
              <Text style={styles.checkImeiBtnText}>Check</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.addImei2Row}
            onPress={() => setShowImei2((v) => !v)}
          >
            <Text style={styles.addImei2Text}>+ Add IMEI 2</Text>
            <Ionicons
              name={showImei2 ? 'chevron-down' : 'chevron-forward'}
              size={16}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>

          {showImei2 && (
            <TextInput
              value={imei2}
              onChangeText={(t) => setImei2(t.replace(/\D/g, '').slice(0, 15))}
              placeholder="Enter 15-digit IMEI 2 (optional)"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="numeric"
              maxLength={15}
              style={styles.inputBox}
            />
          )}
        </SurfaceCard>

        {/* 4. Photos, Condition & Documents Accordion */}
        <SurfaceCard style={styles.sectionCard}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.accordionHeader}
            onPress={() => setPhotosExpanded((v) => !v)}
          >
            <View style={styles.sectionTitleGroup}>
              <View
                style={[styles.iconTile, { backgroundColor: COLORS.purpleSoft }]}
              >
                <Ionicons name="camera" size={16} color={COLORS.purple} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>
                  4. Photos &amp; Condition
                </Text>
                <Text style={styles.kycSub}>
                  Battery · Accessories · Ownership
                </Text>
              </View>
            </View>
            <Ionicons
              name={photosExpanded ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>

          {photosExpanded && (
            <View style={styles.expandedBlock}>
              <View style={styles.divider} />
              <View style={styles.twoColRow}>
                <View style={styles.twoColItem}>
                  <Text style={styles.fieldLabel}>Battery health %</Text>
                  <TextInput
                    value={batteryHealth}
                    onChangeText={(t) =>
                      setBatteryHealth(t.replace(/\D/g, '').slice(0, 3))
                    }
                    placeholder="e.g. 88"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    maxLength={3}
                    style={styles.inputBox}
                  />
                </View>

                <View style={styles.twoColItem}>
                  <Text style={styles.fieldLabel}>Condition</Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.selectBox}
                    onPress={() => setActiveModal('condition')}
                  >
                    <Text style={styles.selectValue}>{condition}</Text>
                    <Ionicons
                      name="chevron-down"
                      size={16}
                      color={COLORS.textSecondary}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.fieldLabel}>Accessories received</Text>
              <View style={styles.accessoriesWrap}>
                {ACCESSORY_OPTIONS.map((acc) => {
                  const selected = selectedAccessories.includes(acc);
                  return (
                    <TouchableOpacity
                      key={acc}
                      activeOpacity={0.8}
                      style={[
                        styles.accChip,
                        selected && styles.accChipSelected,
                      ]}
                      onPress={() => toggleAccessory(acc)}
                    >
                      <Ionicons
                        name={acc === 'Box' ? 'cube' : 'checkmark'}
                        size={14}
                        color={selected ? '#FFFFFF' : COLORS.blue}
                      />
                      <Text
                        style={[
                          styles.accChipText,
                          selected && styles.accChipTextSelected,
                        ]}
                      >
                        {acc}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Phone &amp; document photos</Text>
              <View style={styles.phonePhotosGrid}>
                {[
                  { key: 'front', label: 'Front' },
                  { key: 'back', label: 'Back' },
                  { key: 'left', label: 'Left' },
                  { key: 'right', label: 'Right' },
                  { key: 'invoice', label: 'Invoice' },
                ].map((slot) => {
                  const uri = phonePhotos[slot.key];
                  return (
                    <TouchableOpacity
                      key={slot.key}
                      activeOpacity={0.8}
                      style={styles.phonePhotoTile}
                      onPress={() => pickPhotoFor('phone', slot.key)}
                    >
                      {uri ? (
                        <Image source={{ uri }} style={styles.photoThumb} />
                      ) : (
                        <View style={styles.purpleCamIcon}>
                          <Ionicons name="camera" size={18} color="#FFFFFF" />
                        </View>
                      )}
                      <Text style={styles.photoTileLabel}>{slot.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.checkboxRow}
                onPress={() => setOwnershipConfirmed((v) => !v)}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    ownershipConfirmed && styles.checkboxChecked,
                  ]}
                >
                  {ownershipConfirmed && (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  )}
                </View>
                <Text style={styles.checkboxLabel}>
                  Customer confirms ownership
                </Text>
              </TouchableOpacity>

              <Text style={styles.fieldLabel}>
                Remarks / parts &amp; repair history
              </Text>
              <TextInput
                value={remarks}
                onChangeText={setRemarks}
                placeholder="Anything the counter should know"
                placeholderTextColor={COLORS.textMuted}
                multiline
                style={styles.remarksArea}
              />
            </View>
          )}
        </SurfaceCard>

        {/* 5. Valuation Card */}
        <SurfaceCard style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>5. Purchase Amount (₹)</Text>
          <TextInput
            value={purchaseAmount}
            onChangeText={(t) => setPurchaseAmount(t.replace(/\D/g, ''))}
            placeholder="Enter agreed purchase or trade-in value"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="numeric"
            style={styles.inputBox}
          />
          <Text style={styles.helperLine}>
            Payment is handled by the billing counter.
          </Text>
        </SurfaceCard>

        {/* Action Bar */}
        <SurfaceCard variant="strong" style={styles.actionBarCard} noPadding>
          <View style={styles.actionBarInner}>
            <AppButton
              title="Save Draft"
              variant="secondary"
              onPress={handleSaveDraft}
              style={styles.saveDraftBtn}
            />
            <AppButton
              title="Save Intake"
              variant="primary"
              icon="checkmark-circle-outline"
              onPress={handleSaveIntake}
              style={styles.saveIntakeBtn}
            />
          </View>
        </SurfaceCard>

      <OptionSheet
        visible={activeModal === 'models'}
        title="Choose Phone Model"
        subtitle="Select device for purchase or trade-in"
        onClose={() => setActiveModal(null)}
      >
        <SearchField
          value={modelSearch}
          onChangeText={setModelSearch}
          placeholder="Search Apple 14 Pro, Samsung..."
          filterLabel={brandFilter === 'All brands' ? 'Brand' : brandFilter}
          filterActive={brandFilter !== 'All brands'}
          onFilterPress={() => setShowBrandDropdown((v) => !v)}
          style={styles.sheetSearchGap}
        />

        {showBrandDropdown && (
          <View style={styles.brandChipsWrap}>
            {brands.map((b) => (
              <TouchableOpacity
                key={b}
                style={[
                  styles.brandChip,
                  brandFilter === b && styles.brandChipActive,
                ]}
                onPress={() => {
                  setBrandFilter(b);
                  setShowBrandDropdown(false);
                }}
              >
                <Text
                  style={[
                    styles.brandChipText,
                    brandFilter === b && { color: '#FFFFFF' },
                  ]}
                >
                  {b}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {filteredModels.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.modelRow}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setSelectedModel(item);
              setActiveModal(null);
            }}
          >
            <View>
              <Text style={styles.modelName}>{item.model}</Text>
              <Text style={styles.modelBrand}>{item.brand}</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={17}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>
        ))}
      </OptionSheet>

      <OptionSheet
        visible={
          activeModal === 'storage' ||
          activeModal === 'condition' ||
          activeModal === 'id-doc'
        }
        title={
          activeModal === 'storage'
            ? 'Choose Storage'
            : activeModal === 'condition'
              ? 'Phone Condition'
              : 'Select ID Document'
        }
        onClose={() => setActiveModal(null)}
        options={(activeModal === 'storage'
          ? STORAGE_OPTIONS
          : activeModal === 'condition'
            ? CONDITION_OPTIONS
            : ID_DOCUMENT_OPTIONS
        ).map((opt) => ({ value: opt, label: opt }))}
        selectedValue={
          activeModal === 'storage'
            ? storage
            : activeModal === 'condition'
              ? condition
              : idDocument
        }
        onSelect={(opt) => {
          if (activeModal === 'storage') setStorage(opt);
          else if (activeModal === 'condition') setCondition(opt);
          else setIdDocument(opt);
          setActiveModal(null);
        }}
      />

      <OptionSheet
        visible={activeModal === 'history'}
        title="Intake History"
        subtitle={`${intakes.length} recorded intake entries`}
        onClose={() => setActiveModal(null)}
      >
        {intakes.map((rec) => (
          <View key={rec.id} style={styles.historyCard}>
            <View style={styles.historyTop}>
              <Text style={styles.modelName}>{rec.model}</Text>
              <Text style={[styles.historyAmount, { fontVariant: ['tabular-nums'] }]}>
                ₹{rec.amount.toLocaleString('en-IN')}
              </Text>
            </View>
            <Text style={styles.modelBrand}>
              {rec.mode} · {rec.storage} · {rec.kycStatus}
            </Text>
            <Text style={styles.modelBrand}>
              Customer: {rec.customerMobile} · {rec.createdAt}
            </Text>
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  historyPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.blue,
  },
  modeSwitchCard: {
    borderRadius: RADII.lg,
    marginBottom: SPACING.md,
  },
  modeSwitchInner: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: RADII.md,
    gap: 8,
  },
  modeBtnActive: {
    backgroundColor: COLORS.blue,
  },
  modeBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  sectionCard: {
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    flex: 1,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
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
  helperLine: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  blueActionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  kycSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  kycRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pendingPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.amberSoft,
  },
  pendingPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.amberText,
  },
  mismatchPill: {
    backgroundColor: COLORS.redSoft,
  },
  mismatchPillText: {
    color: COLORS.redText,
  },
  expandedBlock: {
    gap: SPACING.md,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: RADII.xs,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  selectBox: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  twoColItem: {
    flex: 1,
    gap: 6,
  },
  kycPhotoRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  photoTile: {
    flex: 1,
    minHeight: 92,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    gap: 8,
  },
  purpleCamIcon: {
    width: 34,
    height: 30,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoThumb: {
    width: 44,
    height: 44,
    borderRadius: RADII.sm,
  },
  photoTileLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
  compareBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  compareBtnActive: {
    borderColor: COLORS.emerald,
    backgroundColor: COLORS.emeraldSoft,
  },
  compareBtnActiveRed: {
    borderColor: COLORS.red,
    backgroundColor: COLORS.redSoft,
  },
  compareBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  serviceStatusBox: {
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 8,
  },
  serviceStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  serviceLabel: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  serviceValue: {
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  modelPickerBtn: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modelPickerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  imeiLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  imeiInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  qrIconBtn: {
    width: 46,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imeiCheckBox: {
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  imeiCheckLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  imeiCheckLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  notCheckedPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.amberSoft,
  },
  notCheckedText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.amberText,
  },
  checkedCleanPill: {
    backgroundColor: COLORS.emeraldSoft,
  },
  checkedCleanText: {
    color: COLORS.emerald,
  },
  checkImeiBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blue,
  },
  checkImeiBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addImei2Row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addImei2Text: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.blue,
  },
  accessoriesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  accChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  accChipSelected: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  accChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  accChipTextSelected: {
    color: '#FFFFFF',
  },
  phonePhotosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  phonePhotoTile: {
    width: '31%',
    minHeight: 86,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    gap: 6,
  },
  remarksArea: {
    minHeight: 74,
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
  actionBarCard: {
    borderRadius: RADII.lg,
    marginBottom: SPACING.lg,
  },
  actionBarInner: {
    flexDirection: 'row',
    padding: SPACING.sm + 2,
    gap: SPACING.sm + 2,
  },
  saveDraftBtn: {
    flex: 0.75,
  },
  saveIntakeBtn: {
    flex: 1.25,
  },
  sheetSearchGap: {
    marginBottom: SPACING.md,
  },
  brandChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.md,
  },
  brandChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  brandChipActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  brandChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modelName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modelBrand: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  historyCard: {
    padding: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
    gap: 3,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.blue,
  },
});
