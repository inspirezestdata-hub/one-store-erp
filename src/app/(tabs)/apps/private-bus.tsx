import React, { useState } from 'react';
import {
  Image,
  Linking,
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
import { TRANSPORT_TIME_PRESETS } from '../../../data/mockData';
import { useAuth } from '../../../context/AuthContext';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

export default function PrivateBusScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { fromStore: paramFrom } = useLocalSearchParams<{ fromStore?: string }>();
  const { branchNames, staffProfile } = useAuth();
  const { addBusDispatch, showToast } = useAppState();

  const fromStore =
    paramFrom || staffProfile?.branchName || branchNames[1] || 'IQ Store · Kollam';
  const defaultDest =
    branchNames.find((b) => b !== fromStore) ??
    branchNames[0] ??
    'One Store · Kottarakkara';

  const [destStore, setDestStore] = useState(defaultDest);
  const [busFrontUri, setBusFrontUri] = useState<string | null>(null);
  const [plateUri, setPlateUri] = useState<string | null>(null);
  const [demoPhotosFilled, setDemoPhotosFilled] = useState(false);

  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [arrivalTime, setArrivalTime] = useState(TRANSPORT_TIME_PRESETS[0]);

  const [activeModal, setActiveModal] = useState<
    'dest' | 'time' | 'review' | null
  >(null);

  const handlePickImage = async (
    target: 'front' | 'plate',
    mode: 'camera' | 'gallery'
  ) => {
    Haptics.selectionAsync().catch(() => {});
    try {
      if (mode === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          showToast(
            'Allow camera permission or pick an image from Gallery.',
            'warning'
          );
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        });
        if (!res.canceled && res.assets[0]) {
          if (target === 'front') setBusFrontUri(res.assets[0].uri);
          else setPlateUri(res.assets[0].uri);
        }
      } else {
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        });
        if (!res.canceled && res.assets[0]) {
          if (target === 'front') setBusFrontUri(res.assets[0].uri);
          else setPlateUri(res.assets[0].uri);
        }
      }
    } catch {
      showToast('Unable to open camera or gallery on this device.', 'error');
    }
  };

  const handleCallDriver = () => {
    const clean = driverPhone.replace(/\D/g, '');
    if (clean.length < 7) {
      showToast('Enter a valid driver or conductor phone number.', 'warning');
      return;
    }
    Linking.openURL(`tel:${clean}`).catch(() => {});
  };

  const handleTryExample = () => {
    Haptics.selectionAsync().catch(() => {});
    setDemoPhotosFilled(true);
    setVehicleNumber('KL-24-M-4812');
    setDriverPhone('9847011223');
    setArrivalTime(TRANSPORT_TIME_PRESETS[0]);
    showToast('Sample bus dispatch details loaded.', 'info');
  };

  const handleReviewDispatch = () => {
    const cleanPhone = driverPhone.replace(/\D/g, '');
    if (cleanPhone.length < 7) {
      showToast(
        'Enter Driver / Conductor phone number before reviewing.',
        'warning'
      );
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    setActiveModal('review');
  };

  const handleConfirmDispatch = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    addBusDispatch({
      fromStore,
      toStore: destStore,
      busFrontPhotoUri: busFrontUri ?? undefined,
      numberPlatePhotoUri: plateUri ?? undefined,
      vehicleNumber: vehicleNumber.trim() || 'Not entered',
      driverPhone: driverPhone.trim(),
      arrivalTime,
    });
    setActiveModal(null);
    showToast('Private bus dispatch saved.', 'success');
    router.back();
  };

  return (
    <AppScreen>
      <PageHeader
        title="Private Bus"
        subtitle="Two photos, one contact and arrival time."
      />

      <SurfaceCard style={styles.card}>
        <Text style={styles.fromCaption}>FROM</Text>
        <Text style={styles.fromStoreName}>{fromStore}</Text>

        <AppSelectTrigger
          label="Destination store"
          value={destStore}
          onPress={() => setActiveModal('dest')}
          containerStyle={styles.destTrigger}
        />
      </SurfaceCard>

      <View style={styles.photoCardsRow}>
        <SurfaceCard style={styles.photoCard}>
          <Text style={styles.photoCardTitle}>Bus front photo</Text>
          <View style={styles.photoPlaceholder}>
            {busFrontUri ? (
              <Image
                source={{ uri: busFrontUri }}
                style={styles.photoPreviewImg}
              />
            ) : demoPhotosFilled ? (
              <View style={styles.demoAttachedWrap}>
                <Ionicons name="bus" size={26} color={COLORS.blue} />
                <Text style={styles.demoAttachedText}>Sample Bus</Text>
              </View>
            ) : (
              <Ionicons
                name="camera-outline"
                size={28}
                color={COLORS.textMuted}
              />
            )}
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.photoActionBtn}
            onPress={() => handlePickImage('front', 'camera')}
          >
            <Ionicons
              name="camera-outline"
              size={16}
              color={COLORS.textPrimary}
            />
            <Text style={styles.photoActionText}>Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.photoActionBtn}
            onPress={() => handlePickImage('front', 'gallery')}
          >
            <Ionicons name="images-outline" size={16} color={COLORS.purple} />
            <Text style={styles.photoActionText}>Gallery</Text>
          </TouchableOpacity>
        </SurfaceCard>

        <SurfaceCard style={styles.photoCard}>
          <Text style={styles.photoCardTitle}>Number plate photo</Text>
          <View style={styles.photoPlaceholder}>
            {plateUri ? (
              <Image
                source={{ uri: plateUri }}
                style={styles.photoPreviewImg}
              />
            ) : demoPhotosFilled ? (
              <View style={styles.demoAttachedWrap}>
                <Ionicons name="card" size={26} color={COLORS.emerald} />
                <Text style={[styles.demoAttachedText, TYPOGRAPHY.tabular]}>
                  KL-24-M-4812
                </Text>
              </View>
            ) : (
              <Ionicons
                name="camera-outline"
                size={28}
                color={COLORS.textMuted}
              />
            )}
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.photoActionBtn}
            onPress={() => handlePickImage('plate', 'camera')}
          >
            <Ionicons
              name="camera-outline"
              size={16}
              color={COLORS.textPrimary}
            />
            <Text style={styles.photoActionText}>Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.photoActionBtn}
            onPress={() => handlePickImage('plate', 'gallery')}
          >
            <Ionicons name="images-outline" size={16} color={COLORS.purple} />
            <Text style={styles.photoActionText}>Gallery</Text>
          </TouchableOpacity>
        </SurfaceCard>
      </View>

      <SurfaceCard style={styles.card}>
        <AppInput
          label="Vehicle number"
          value={vehicleNumber}
          onChangeText={setVehicleNumber}
          placeholder="e.g. KL-24-M-4812"
          autoCapitalize="characters"
          helper="Demo mode: photo is saved; enter the number manually. OCR needs the Store API."
          containerStyle={styles.fieldGap}
        />

        <Text style={styles.phoneLabel}>Driver / Conductor phone *</Text>
        <View style={styles.phoneRow}>
          <AppInput
            value={driverPhone}
            onChangeText={setDriverPhone}
            keyboardType="phone-pad"
            maxLength={12}
            placeholder="10-digit phone"
            containerStyle={styles.phoneInputWrap}
          />
          <AppButton
            title="Call"
            variant="success"
            icon="call"
            onPress={handleCallDriver}
            style={styles.callBtn}
          />
        </View>

        <AppSelectTrigger
          label="Arrival at destination"
          required
          value={arrivalTime}
          onPress={() => setActiveModal('time')}
          containerStyle={styles.fieldGap}
        />

        <View style={styles.reminderBar}>
          <Ionicons
            name="notifications-outline"
            size={16}
            color={COLORS.blue}
          />
          <Text style={styles.reminderText}>
            Automatic reminder · 5 minutes before arrival
          </Text>
        </View>
      </SurfaceCard>

      <AppButton
        title="Review dispatch"
        icon="checkmark-circle-outline"
        onPress={handleReviewDispatch}
        fullWidth
        style={styles.reviewBtn}
      />

      <AppButton
        title="Try bus example"
        variant="secondary"
        onPress={handleTryExample}
        fullWidth
        style={styles.exampleBtn}
      />

      <OptionSheet
        visible={activeModal === 'dest'}
        title="Destination store"
        options={branchNames.map((store) => ({
          value: store,
          label: store,
        }))}
        selectedValue={destStore}
        onSelect={(store) => {
          setDestStore(store);
          setActiveModal(null);
        }}
        onClose={() => setActiveModal(null)}
      />

      <OptionSheet
        visible={activeModal === 'time'}
        title="Arrival at destination"
        options={TRANSPORT_TIME_PRESETS.map((preset) => ({
          value: preset,
          label: preset,
        }))}
        selectedValue={arrivalTime}
        onSelect={(preset) => {
          setArrivalTime(preset);
          setActiveModal(null);
        }}
        onClose={() => setActiveModal(null)}
      />

      <OptionSheet
        visible={activeModal === 'review'}
        title="Review Bus Dispatch"
        subtitle="Confirm route and contact details"
        onClose={() => setActiveModal(null)}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Edit"
              variant="secondary"
              onPress={() => setActiveModal(null)}
              style={styles.modalFooterBtn}
            />
            <AppButton
              title="Confirm Dispatch"
              variant="primary"
              onPress={handleConfirmDispatch}
              style={styles.modalFooterBtn}
            />
          </View>
        }
      >
        <View style={styles.summaryBox}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>From</Text>
            <Text style={styles.summaryVal}>{fromStore}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>To</Text>
            <Text style={styles.summaryVal}>{destStore}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Vehicle</Text>
            <Text style={[styles.summaryVal, TYPOGRAPHY.tabular]}>
              {vehicleNumber.trim() || 'Manual entry skipped'}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Driver Phone</Text>
            <Text style={[styles.summaryVal, TYPOGRAPHY.tabular]}>
              {driverPhone}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Estimated Arrival</Text>
            <Text style={[styles.summaryVal, TYPOGRAPHY.tabular]}>
              {arrivalTime}
            </Text>
          </View>
        </View>
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  card: {
    marginBottom: SPACING.md,
  },
  fromCaption: {
    ...TYPOGRAPHY.micro,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.6,
  },
  fromStoreName: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  destTrigger: {},
  photoCardsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  photoCard: {
    flex: 1,
    padding: SPACING.md,
  },
  photoCardTitle: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  photoPlaceholder: {
    height: 112,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  photoPreviewImg: {
    width: '100%',
    height: '100%',
  },
  demoAttachedWrap: {
    alignItems: 'center',
    gap: 4,
  },
  demoAttachedText: {
    ...TYPOGRAPHY.micro,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  photoActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    minHeight: 38,
    marginTop: SPACING.xs + 2,
  },
  photoActionText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  fieldGap: {
    marginBottom: SPACING.md,
  },
  phoneLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  phoneInputWrap: {
    flex: 1,
  },
  callBtn: {
    minWidth: 88,
  },
  reminderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  reminderText: {
    flex: 1,
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.blue,
  },
  reviewBtn: {
    marginBottom: SPACING.sm + 2,
  },
  exampleBtn: {
    marginBottom: SPACING.md,
  },
  summaryBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  summaryKey: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  summaryVal: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'right',
    flex: 1,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  modalFooterBtn: {
    flex: 1,
  },
});
