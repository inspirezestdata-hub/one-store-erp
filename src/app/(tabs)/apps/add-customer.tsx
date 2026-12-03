import React, { useState } from 'react';
import {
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
import { AppInput, AppSelectTrigger } from '../../../components/AppInput';
import { AppButton } from '../../../components/AppButton';
import { OptionSheet } from '../../../components/OptionSheet';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

const DOB_PRESETS = [
  '14 May 1995',
  '22 Aug 1992',
  '05 Nov 1998',
  '19 Jan 1990',
];

export default function AddCustomerScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { prefillPhone } = useLocalSearchParams<{ prefillPhone?: string }>();
  const { addCustomerProfile, showToast } = useAppState();

  const [phone, setPhone] = useState(prefillPhone ?? '');
  const [name, setName] = useState('');
  const [place, setPlace] = useState('');
  const [address, setAddress] = useState('');
  const [whatsappSame, setWhatsappSame] = useState(true);
  const [whatsapp, setWhatsapp] = useState('');
  const [dob, setDob] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDobModal, setShowDobModal] = useState(false);

  const handleSave = () => {
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('Please enter the customer name.');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const created = addCustomerProfile({
      name: name.trim(),
      mobile: cleanPhone,
      whatsapp: whatsappSame ? cleanPhone : whatsapp.trim() || undefined,
      place: place.trim() || undefined,
      address: address.trim() || undefined,
      dob: dob.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    showToast(`${created.name} added to Customer 360.`, 'success');
    router.replace({
      pathname: '/apps/customer-360',
      params: { id: created.id },
    });
  };

  return (
    <AppScreen>
      <PageHeader title="Add Customer" />

      <SurfaceCard style={styles.formCard}>
        {errorMsg && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={COLORS.red} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        <AppInput
          label="Phone Number"
          required
          value={phone}
          onChangeText={(t) => {
            setPhone(t);
            if (errorMsg) setErrorMsg(null);
          }}
          keyboardType="phone-pad"
          maxLength={10}
          placeholder="10-digit mobile number"
          containerStyle={styles.fieldGap}
        />

        <AppInput
          label="Customer Name"
          required
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="Full name"
          containerStyle={styles.fieldGap}
        />

        <AppInput
          label="Place (Optional)"
          value={place}
          onChangeText={setPlace}
          placeholder="Town or locality"
          containerStyle={[styles.fieldGap, styles.halfField]}
        />

        <AppInput
          label="Address (Optional)"
          value={address}
          onChangeText={setAddress}
          placeholder="House / street address"
          containerStyle={styles.fieldGap}
        />

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.checkboxCard}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setWhatsappSame((prev) => !prev);
          }}
        >
          <View
            style={[
              styles.checkboxBox,
              whatsappSame && styles.checkboxBoxChecked,
            ]}
          >
            {whatsappSame && (
              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
            )}
          </View>
          <Text style={styles.checkboxLabel}>
            WhatsApp same as phone number
          </Text>
        </TouchableOpacity>

        <AppInput
          label="WhatsApp Number (Optional)"
          value={whatsappSame ? phone : whatsapp}
          onChangeText={setWhatsapp}
          disabled={whatsappSame}
          keyboardType="phone-pad"
          maxLength={10}
          placeholder={whatsappSame ? 'Mirrors phone number' : 'WhatsApp mobile'}
          containerStyle={styles.fieldGap}
        />

        <AppSelectTrigger
          label="Date of Birth (Optional)"
          value={dob}
          placeholder="Select date of birth"
          onPress={() => setShowDobModal(true)}
          containerStyle={styles.fieldGapSm}
        />

        <Text style={styles.helperCaption}>
          Address, WhatsApp and date of birth can be left blank.
        </Text>

        <AppInput
          label="Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Preferences, model interest, or staff notes"
          inputStyle={styles.textAreaInput}
          containerStyle={styles.fieldGap}
        />

        <AppButton
          title="Save Customer"
          icon="checkmark-circle"
          onPress={handleSave}
          fullWidth
          style={styles.saveBtn}
        />
      </SurfaceCard>

      <OptionSheet
        visible={showDobModal}
        title="Date of Birth"
        subtitle="Enter a date or pick a quick preset"
        onClose={() => setShowDobModal(false)}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Clear"
              variant="secondary"
              onPress={() => {
                setDob('');
                setShowDobModal(false);
              }}
              style={styles.footerBtn}
            />
            <AppButton
              title="Done"
              variant="primary"
              onPress={() => setShowDobModal(false)}
              style={styles.footerBtn}
            />
          </View>
        }
      >
        <AppInput
          label="Birth Date"
          value={dob}
          onChangeText={setDob}
          placeholder="e.g. 14 May 1995"
        />

        <Text style={styles.presetHeading}>Quick presets</Text>
        <View style={styles.presetsWrap}>
          {DOB_PRESETS.map((preset) => (
            <TouchableOpacity
              key={preset}
              activeOpacity={0.8}
              style={styles.presetChip}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setDob(preset);
                setShowDobModal(false);
              }}
            >
              <Text style={styles.presetChipText}>{preset}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  formCard: {
    marginBottom: SPACING.lg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.redSoft,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  errorText: {
    flex: 1,
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.redText,
  },
  fieldGap: {
    marginTop: SPACING.md,
  },
  fieldGapSm: {
    marginTop: SPACING.md,
  },
  halfField: {
    width: '60%',
  },
  checkboxCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 13,
    marginTop: SPACING.md,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: RADII.xs,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  checkboxLabel: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  helperCaption: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs + 2,
  },
  textAreaInput: {
    height: 84,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  saveBtn: {
    marginTop: SPACING.xl,
  },
  presetHeading: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  presetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  presetChip: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
  },
  presetChipText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  footerBtn: {
    flex: 1,
  },
});
