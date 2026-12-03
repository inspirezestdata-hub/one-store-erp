import React, { useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { AppButton } from '../../../components/AppButton';
import { AppInput, AppSelectTrigger } from '../../../components/AppInput';
import { OptionSheet } from '../../../components/OptionSheet';
import {
  DELIVERY_EMPLOYEES,
  TRANSPORT_TIME_PRESETS,
} from '../../../data/mockData';
import { useAuth } from '../../../context/AuthContext';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

export default function StaffDeliveryScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { fromStore: paramFrom } = useLocalSearchParams<{ fromStore?: string }>();
  const { branchNames, staffProfile } = useAuth();
  const { addStaffDelivery, showToast } = useAppState();

  const fromStore =
    paramFrom || staffProfile?.branchName || branchNames[1] || 'IQ Store · Kollam';
  const defaultDest =
    branchNames.find((b) => b !== fromStore) ??
    branchNames[0] ??
    'One Store · Kottarakkara';

  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoicePhotoUri, setInvoicePhotoUri] = useState<string | null>(null);
  const [deliverTo, setDeliverTo] = useState(defaultDest);
  const [employeeName, setEmployeeName] = useState(DELIVERY_EMPLOYEES[0].name);
  const [employeePhone, setEmployeePhone] = useState(DELIVERY_EMPLOYEES[0].phone);
  const [expectedArrival, setExpectedArrival] = useState(
    TRANSPORT_TIME_PRESETS[1]
  );

  const [activeModal, setActiveModal] = useState<
    'dest' | 'employee' | 'time' | null
  >(null);

  const handlePickPhoto = async (mode: 'camera' | 'gallery') => {
    Haptics.selectionAsync().catch(() => {});
    try {
      if (mode === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          showToast(
            'Allow camera access or pick an image from Gallery.',
            'warning'
          );
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        });
        if (!res.canceled && res.assets[0]) {
          setInvoicePhotoUri(res.assets[0].uri);
        }
      } else {
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        });
        if (!res.canceled && res.assets[0]) {
          setInvoicePhotoUri(res.assets[0].uri);
        }
      }
    } catch {
      showToast('Unable to open camera or gallery.', 'error');
    }
  };

  const handleFillExample = () => {
    Haptics.selectionAsync().catch(() => {});
    setInvoiceNumber('DEMO-INV-101');
    setDeliverTo(defaultDest);
    setEmployeeName(DELIVERY_EMPLOYEES[0].name);
    setEmployeePhone(DELIVERY_EMPLOYEES[0].phone);
    setExpectedArrival(TRANSPORT_TIME_PRESETS[1]);
    showToast('Sample delivery details filled.', 'info');
  };

  const handleSaveDelivery = () => {
    if (!invoiceNumber.trim()) {
      showToast('Enter the invoice number before saving delivery.', 'warning');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const created = addStaffDelivery({
      invoiceNumber: invoiceNumber.trim(),
      invoicePhotoUri: invoicePhotoUri ?? undefined,
      fromStore,
      toStore: deliverTo,
      employeeName,
      employeePhone: employeePhone.trim() || DELIVERY_EMPLOYEES[0].phone,
      expectedArrival,
    });
    showToast('Staff delivery created.', 'success');
    router.replace({
      pathname: '/apps/delivery-tracking',
      params: { id: created.id },
    });
  };

  return (
    <AppScreen>
      <PageHeader
        title="Staff Delivery"
        subtitle="Invoice → Destination → Start trip"
      />

      <SurfaceCard style={styles.card}>
        <AppInput
          label="Invoice number"
          required
          value={invoiceNumber}
          onChangeText={setInvoiceNumber}
          placeholder="e.g. DEMO-INV-101"
          helper="One invoice for the whole delivery. No individual product selection."
          containerStyle={styles.fieldGap}
        />

        <View style={styles.photoHeaderRow}>
          <Text style={styles.photoLabel}>Invoice photo</Text>
          <Text style={styles.photoOptional}>Optional · Camera / Gallery</Text>
        </View>

        <View style={styles.photoPreviewBox}>
          {invoicePhotoUri ? (
            <Image
              source={{ uri: invoicePhotoUri }}
              style={styles.previewImg}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.photoEmptyState}>
              <Ionicons
                name="receipt-outline"
                size={28}
                color={COLORS.textMuted}
              />
              <Text style={styles.photoEmptyText}>
                No invoice photo attached
              </Text>
            </View>
          )}
        </View>

        <View style={styles.photoBtnsRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.photoBtn}
            onPress={() => handlePickPhoto('camera')}
          >
            <Ionicons
              name="camera-outline"
              size={16}
              color={COLORS.textPrimary}
            />
            <Text style={styles.photoBtnText}>Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.photoBtn}
            onPress={() => handlePickPhoto('gallery')}
          >
            <Ionicons name="images-outline" size={16} color={COLORS.purple} />
            <Text style={styles.photoBtnText}>Gallery</Text>
          </TouchableOpacity>
        </View>

        {invoicePhotoUri && (
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.removePhotoBtn}
            onPress={() => setInvoicePhotoUri(null)}
          >
            <Text style={styles.removePhotoText}>Remove photo</Text>
          </TouchableOpacity>
        )}
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={styles.fromCaption}>FROM · {fromStore}</Text>

        <AppSelectTrigger
          label="Deliver to"
          value={deliverTo}
          onPress={() => setActiveModal('dest')}
          containerStyle={styles.fieldGap}
        />

        <AppSelectTrigger
          label="Delivery employee"
          value={employeeName}
          onPress={() => setActiveModal('employee')}
          containerStyle={styles.fieldGap}
        />

        <AppInput
          label="Employee phone · Optional"
          value={employeePhone}
          onChangeText={setEmployeePhone}
          keyboardType="phone-pad"
          maxLength={12}
          placeholder="9800007001"
          containerStyle={styles.fieldGap}
        />

        <AppSelectTrigger
          label="Expected arrival · Used until GPS starts"
          value={expectedArrival}
          onPress={() => setActiveModal('time')}
          containerStyle={styles.fieldGap}
        />

        <View style={styles.infoNoteBox}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color={COLORS.blue}
          />
          <Text style={styles.infoNoteText}>
            Store locations are saved by the manager. Live GPS starts on the
            assigned employee&apos;s phone.
          </Text>
        </View>
      </SurfaceCard>

      <AppButton
        title="Save delivery"
        icon="checkmark-circle-outline"
        onPress={handleSaveDelivery}
        fullWidth
        style={styles.saveBtn}
      />

      <AppButton
        title="Fill example"
        variant="secondary"
        onPress={handleFillExample}
        fullWidth
        style={styles.exampleBtn}
      />

      <Text style={styles.footnote}>
        Synced with Cloud Firestore · Dispatch details &amp; invoice photo save to
        your store workspace.
      </Text>

      <OptionSheet
        visible={activeModal === 'dest'}
        title="Deliver to"
        options={branchNames.map((store) => ({
          value: store,
          label: store,
        }))}
        selectedValue={deliverTo}
        onSelect={(store) => {
          setDeliverTo(store);
          setActiveModal(null);
        }}
        onClose={() => setActiveModal(null)}
      />

      <OptionSheet
        visible={activeModal === 'employee'}
        title="Delivery employee"
        options={DELIVERY_EMPLOYEES.map((emp) => ({
          value: emp.name,
          label: emp.name,
          subtitle: emp.phone,
        }))}
        selectedValue={employeeName}
        onSelect={(selectedName) => {
          const matched = DELIVERY_EMPLOYEES.find((e) => e.name === selectedName);
          if (matched) {
            setEmployeeName(matched.name);
            setEmployeePhone(matched.phone);
          }
          setActiveModal(null);
        }}
        onClose={() => setActiveModal(null)}
      />

      <OptionSheet
        visible={activeModal === 'time'}
        title="Expected arrival"
        options={TRANSPORT_TIME_PRESETS.map((preset) => ({
          value: preset,
          label: preset,
        }))}
        selectedValue={expectedArrival}
        onSelect={(preset) => {
          setExpectedArrival(preset);
          setActiveModal(null);
        }}
        onClose={() => setActiveModal(null)}
      />
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  card: {
    marginBottom: SPACING.md,
  },
  fieldGap: {
    marginBottom: SPACING.md,
  },
  photoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  photoLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  photoOptional: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
  },
  photoPreviewBox: {
    height: 118,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  photoEmptyState: {
    alignItems: 'center',
    gap: 6,
  },
  photoEmptyText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  photoBtnsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    minHeight: 42,
  },
  photoBtnText: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  removePhotoBtn: {
    alignSelf: 'flex-end',
    marginTop: SPACING.sm,
  },
  removePhotoText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.redText,
  },
  fromCaption: {
    ...TYPOGRAPHY.micro,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
    marginBottom: SPACING.md,
  },
  infoNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  infoNoteText: {
    flex: 1,
    ...TYPOGRAPHY.caption,
    color: COLORS.blue,
    lineHeight: 18,
  },
  saveBtn: {
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm + 2,
  },
  exampleBtn: {
    marginBottom: SPACING.md,
  },
  footnote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
});
