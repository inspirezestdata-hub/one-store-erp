import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { AppInput } from '../../../components/AppInput';
import { AppButton } from '../../../components/AppButton';
import { StatusBadge } from '../../../components/StatusBadge';
import { FeatureGuard } from '../../../components/FeatureGuard';
import {
  ConfirmedPinResult,
  LocationPinModal,
} from '../../../components/LocationPinPicker';
import {
  BranchDetailsInput,
  formatFirebaseAuthError,
  useAuth,
} from '../../../context/AuthContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { useAppState } from '../../../state/AppContext';
import {
  formatCoordsLabel,
  openCoordinatesInMaps,
  reverseGeocodeCoordinates,
} from '../../../utils/branchLocation';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

function parseCoordInput(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
    stack: {
      gap: SPACING.md,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.sm,
      marginBottom: SPACING.md,
    },
    cardHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      flex: 1,
    },
    iconTile: {
      width: 36,
      height: 36,
      borderRadius: RADII.md,
      backgroundColor: COLORS.blueSoft,
      borderWidth: 1,
      borderColor: COLORS.blueBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconTileEmerald: {
      backgroundColor: COLORS.emeraldSoft,
      borderColor: COLORS.emeraldBorder,
    },
    cardTitle: {
      ...TYPOGRAPHY.cardTitle,
      color: COLORS.textPrimary,
    },
    cardSub: {
      ...TYPOGRAPHY.caption,
      color: COLORS.textSecondary,
    },
    pinStatusBox: {
      backgroundColor: COLORS.fieldBg,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: RADII.md,
      padding: SPACING.md,
      marginBottom: SPACING.md,
      gap: 6,
    },
    pinStatusTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.sm,
    },
    coordLabel: {
      ...TYPOGRAPHY.caption,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    pinHintText: {
      ...TYPOGRAPHY.caption,
      color: COLORS.textSecondary,
      lineHeight: 18,
    },
    openMapRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      alignSelf: 'flex-start',
      marginTop: 2,
    },
    openMapText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: COLORS.blue,
    },
    pinActionRow: {
      flexDirection: 'row',
      gap: SPACING.sm,
      marginBottom: SPACING.md,
    },
    flexBtn: {
      flex: 1,
    },
    clearPinBtn: {
      alignSelf: 'flex-end',
      marginBottom: SPACING.xs,
    },
    clearPinText: {
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.redText,
    },
    twoColRow: {
      flexDirection: 'row',
      gap: SPACING.sm,
    },
    halfCol: {
      flex: 1,
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
      backgroundColor: COLORS.redSoft,
      borderWidth: 1,
      borderColor: COLORS.redBorder,
      borderRadius: RADII.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
    },
    errorText: {
      flex: 1,
      fontSize: 12.5,
      fontWeight: '600',
      color: COLORS.redText,
    },
    missingCard: {
      alignItems: 'center',
      paddingVertical: SPACING.xxl,
      gap: SPACING.md,
    },
    missingTitle: {
      ...TYPOGRAPHY.sectionTitle,
      color: COLORS.textPrimary,
    },
  });

export default function BranchDetailScreen() {
  const router = useRouter();
  const { branchId, mode } = useLocalSearchParams<{
    branchId?: string;
    mode?: string;
  }>();
  const { colors, typography } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { branches, createBranch, updateBranch } = useAuth();
  const { showToast } = useAppState();

  const isCreateMode = mode === 'create' || !branchId;
  const branch = useMemo(
    () => (branchId ? branches.find((b) => b.id === branchId) : undefined),
    [branches, branchId]
  );

  const seededIdRef = useRef<string | null>(null);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [managerName, setManagerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [openingHours, setOpeningHours] = useState('');

  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');

  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');

  const [showMapPicker, setShowMapPicker] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isCreateMode || !branch) return;
    if (seededIdRef.current === branch.id) return;
    seededIdRef.current = branch.id;

    setName(branch.name);
    setCode(branch.code ?? '');
    setManagerName(branch.managerName ?? '');
    setPhone(branch.phone ?? '');
    setEmail(branch.email ?? '');
    setOpeningHours(branch.openingHours ?? '');
    setAddressLine1(branch.addressLine1 ?? '');
    setAddressLine2(branch.addressLine2 ?? '');
    setCity(branch.city ?? '');
    setStateName(branch.state ?? '');
    setPostalCode(branch.postalCode ?? '');
    setNotes(branch.notes ?? '');
    setLatInput(
      typeof branch.latitude === 'number' ? branch.latitude.toFixed(6) : ''
    );
    setLngInput(
      typeof branch.longitude === 'number' ? branch.longitude.toFixed(6) : ''
    );
  }, [isCreateMode, branch]);

  const parsedLat = parseCoordInput(latInput);
  const parsedLng = parseCoordInput(lngInput);
  const validPinCoords =
    parsedLat !== null &&
    parsedLng !== null &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180
      ? { latitude: parsedLat, longitude: parsedLng }
      : null;

  const addressSearchSeed = useMemo(
    () =>
      [addressLine1, addressLine2, city, stateName, postalCode]
        .map((s) => s.trim())
        .filter(Boolean)
        .join(', '),
    [addressLine1, addressLine2, city, stateName, postalCode]
  );

  const handleConfirmPin = (result: ConfirmedPinResult) => {
    setLatInput(result.latitude.toFixed(6));
    setLngInput(result.longitude.toFixed(6));
    if (result.address) {
      if (result.address.addressLine1) {
        setAddressLine1(result.address.addressLine1);
      }
      if (result.address.addressLine2) {
        setAddressLine2(result.address.addressLine2);
      }
      if (result.address.city) {
        setCity(result.address.city);
      }
      if (result.address.state) {
        setStateName(result.address.state);
      }
      if (result.address.postalCode) {
        setPostalCode(result.address.postalCode);
      }
    }
    setShowMapPicker(false);
    showToast('Branch map pin updated', 'success');
  };

  const handleCaptureCurrentGps = async () => {
    if (locatingGps) return;
    setLocatingGps(true);
    setErrorMsg(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showToast(
          'Location permission denied. Enable Location access to capture GPS.',
          'warning'
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      setLatInput(String(lat));
      setLngInput(String(lng));

      const addr = await reverseGeocodeCoordinates(lat, lng);
      if (addr) {
        if (!addressLine1.trim() && addr.addressLine1) {
          setAddressLine1(addr.addressLine1);
        }
        if (!addressLine2.trim() && addr.addressLine2) {
          setAddressLine2(addr.addressLine2);
        }
        if (!city.trim() && addr.city) {
          setCity(addr.city);
        }
        if (!stateName.trim() && addr.state) {
          setStateName(addr.state);
        }
        if (!postalCode.trim() && addr.postalCode) {
          setPostalCode(addr.postalCode);
        }
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      showToast('Current GPS coordinates captured', 'success');
    } catch {
      showToast('Could not read GPS location. Try opening the map pin picker.', 'error');
    } finally {
      setLocatingGps(false);
    }
  };

  const handleClearPin = () => {
    setLatInput('');
    setLngInput('');
    Haptics.selectionAsync().catch(() => {});
  };

  const handleSave = async () => {
    if (saving) return;
    setErrorMsg(null);

    const cleanName = name.trim();
    if (!cleanName) {
      setErrorMsg('Please enter the branch name.');
      return;
    }

    const latRaw = latInput.trim();
    const lngRaw = lngInput.trim();
    if ((latRaw && !lngRaw) || (!latRaw && lngRaw)) {
      setErrorMsg(
        'Enter both Latitude and Longitude, or use the interactive Map Pin.'
      );
      return;
    }

    let finalLat: number | null = null;
    let finalLng: number | null = null;
    if (latRaw && lngRaw) {
      const latVal = parseCoordInput(latRaw);
      const lngVal = parseCoordInput(lngRaw);
      if (
        latVal === null ||
        lngVal === null ||
        !Number.isFinite(latVal) ||
        !Number.isFinite(lngVal) ||
        latVal < -90 ||
        latVal > 90 ||
        lngVal < -180 ||
        lngVal > 180
      ) {
        setErrorMsg(
          'Coordinates must be valid Latitude (-90 to 90) and Longitude (-180 to 180).'
        );
        return;
      }
      finalLat = Number(latVal.toFixed(6));
      finalLng = Number(lngVal.toFixed(6));
    }

    const payload: BranchDetailsInput = {
      name: cleanName,
      code,
      managerName,
      phone,
      email,
      openingHours,
      addressLine1,
      addressLine2,
      city,
      state: stateName,
      postalCode,
      latitude: finalLat,
      longitude: finalLng,
      notes,
    };

    setSaving(true);
    try {
      if (isCreateMode) {
        const created = await createBranch(payload);
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
        showToast(`Branch "${created.name}" created`, 'success');
      } else if (branch) {
        await updateBranch(branch.id, payload);
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
        showToast('Branch details & location saved', 'success');
      }
      router.back();
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!isCreateMode && !branch) {
    return (
      <FeatureGuard requireAdminOrOwner title="Branch Details">
        <AppScreen>
          <PageHeader title="Branch Details" />
          <SurfaceCard style={styles.missingCard}>
            <Ionicons
              name="business-outline"
              size={38}
              color={colors.textMuted}
            />
            <Text style={styles.missingTitle}>Branch not found</Text>
            <AppButton
              title="Back to Branches"
              variant="secondary"
              onPress={() => router.back()}
              fullWidth
            />
          </SurfaceCard>
        </AppScreen>
      </FeatureGuard>
    );
  }

  return (
    <FeatureGuard requireAdminOrOwner title="Branch Details">
      <AppScreen>
        <PageHeader
          title={isCreateMode ? 'New Branch' : branch?.name ?? 'Branch Details'}
          subtitle={
            isCreateMode
              ? 'Add address, contact info & exact map pin'
              : 'Manage branch address, hours & exact map pin'
          }
        />

        <View style={styles.stack}>
          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={colors.red}
              />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Map Pin & Exact GPS Location */}
          <SurfaceCard strong>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <View style={[styles.iconTile, styles.iconTileEmerald]}>
                  <Ionicons
                    name="location"
                    size={19}
                    color={colors.emerald}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Exact Location Pin</Text>
                  <Text style={styles.cardSub}>
                    Drop a pin on the map or capture current GPS
                  </Text>
                </View>
              </View>
              <StatusBadge
                label={validPinCoords ? 'Pinned' : 'Unpinned'}
                tone={validPinCoords ? 'success' : 'neutral'}
                dot={Boolean(validPinCoords)}
              />
            </View>

            <View style={styles.pinStatusBox}>
              <View style={styles.pinStatusTop}>
                <Text style={[styles.coordLabel, typography.tabular]}>
                  {validPinCoords
                    ? `GPS: ${formatCoordsLabel(
                        validPinCoords.latitude,
                        validPinCoords.longitude
                      )}`
                    : 'No GPS coordinates saved yet'}
                </Text>
              </View>
              <Text style={styles.pinHintText}>
                {validPinCoords
                  ? 'Tap "Pin on Map" to drag the marker or fine-tune entrance accuracy.'
                  : 'Use "Pin on Map" to search and drop a pin directly on your storefront.'}
              </Text>
              {validPinCoords ? (
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.openMapRow}
                  onPress={() =>
                    openCoordinatesInMaps(
                      validPinCoords.latitude,
                      validPinCoords.longitude,
                      name.trim() || branch?.name
                    )
                  }
                >
                  <Ionicons
                    name="navigate-outline"
                    size={14}
                    color={colors.blue}
                  />
                  <Text style={styles.openMapText}>Open in Google / Apple Maps</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.pinActionRow}>
              <View style={styles.flexBtn}>
                <AppButton
                  title={validPinCoords ? 'Adjust Map Pin' : 'Pin on Map'}
                  icon="map-outline"
                  onPress={() => setShowMapPicker(true)}
                  fullWidth
                />
              </View>
              <View style={styles.flexBtn}>
                <AppButton
                  title={locatingGps ? 'Locating...' : 'Current GPS'}
                  icon="locate-outline"
                  variant="secondary"
                  onPress={handleCaptureCurrentGps}
                  disabled={locatingGps}
                  fullWidth
                />
              </View>
            </View>

            {latInput || lngInput ? (
              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.clearPinBtn}
                onPress={handleClearPin}
              >
                <Text style={styles.clearPinText}>Clear pinned coordinates</Text>
              </TouchableOpacity>
            ) : null}

            <View style={styles.twoColRow}>
              <View style={styles.halfCol}>
                <AppInput
                  label="Latitude"
                  value={latInput}
                  onChangeText={setLatInput}
                  placeholder="9.005600"
                  keyboardType="numbers-and-punctuation"
                  containerStyle={{ marginBottom: 0 }}
                />
              </View>
              <View style={styles.halfCol}>
                <AppInput
                  label="Longitude"
                  value={lngInput}
                  onChangeText={setLngInput}
                  placeholder="76.783100"
                  keyboardType="numbers-and-punctuation"
                  containerStyle={{ marginBottom: 0 }}
                />
              </View>
            </View>
          </SurfaceCard>

          {/* Address & Landmark Details */}
          <SurfaceCard>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <View style={styles.iconTile}>
                  <Ionicons
                    name="navigate-circle-outline"
                    size={19}
                    color={colors.blue}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Branch Address</Text>
                  <Text style={styles.cardSub}>
                    Street address, landmark, city, and postal code
                  </Text>
                </View>
              </View>
            </View>

            <AppInput
              label="Street / Building / Shop No."
              value={addressLine1}
              onChangeText={setAddressLine1}
              placeholder="e.g. Ground Floor, Pulamon Junction"
              leftIcon="home-outline"
              autoCapitalize="words"
            />

            <AppInput
              label="Area / Landmark"
              value={addressLine2}
              onChangeText={setAddressLine2}
              placeholder="e.g. Opposite Private Bus Stand"
              leftIcon="compass-outline"
              autoCapitalize="words"
            />

            <View style={styles.twoColRow}>
              <View style={styles.halfCol}>
                <AppInput
                  label="City / Town"
                  value={city}
                  onChangeText={setCity}
                  placeholder="e.g. Kottarakkara"
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.halfCol}>
                <AppInput
                  label="PIN / Postal Code"
                  value={postalCode}
                  onChangeText={setPostalCode}
                  placeholder="691506"
                  keyboardType="number-pad"
                />
              </View>
            </View>

            <AppInput
              label="State / Emirate"
              value={stateName}
              onChangeText={setStateName}
              placeholder="e.g. Kerala"
              autoCapitalize="words"
            />

            <AppButton
              title="Find Typed Address on Map"
              icon="search-outline"
              variant="soft"
              size="compact"
              onPress={() => setShowMapPicker(true)}
              fullWidth
            />
          </SurfaceCard>

          {/* Store Identity & Operations */}
          <SurfaceCard>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <View style={styles.iconTile}>
                  <Ionicons
                    name="storefront-outline"
                    size={19}
                    color={colors.blue}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Branch Info &amp; Contact</Text>
                  <Text style={styles.cardSub}>
                    Display name, code, manager, phone &amp; store hours
                  </Text>
                </View>
              </View>
            </View>

            <AppInput
              label="Branch Name"
              required
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="e.g. One Store · Kottarakkara"
              leftIcon="business-outline"
              autoCapitalize="words"
            />

            <View style={styles.twoColRow}>
              <View style={styles.halfCol}>
                <AppInput
                  label="Branch Code"
                  value={code}
                  onChangeText={setCode}
                  placeholder="#OS-01"
                  autoCapitalize="characters"
                />
              </View>
              <View style={styles.halfCol}>
                <AppInput
                  label="Opening Hours"
                  value={openingHours}
                  onChangeText={setOpeningHours}
                  placeholder="9:30 AM – 9:30 PM"
                />
              </View>
            </View>

            <AppInput
              label="Branch Manager / Contact Person"
              value={managerName}
              onChangeText={setManagerName}
              placeholder="Manager full name"
              leftIcon="person-outline"
              autoCapitalize="words"
            />

            <AppInput
              label="Store Phone"
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98765 43210"
              leftIcon="call-outline"
              keyboardType="phone-pad"
            />

            <AppInput
              label="Store Email"
              value={email}
              onChangeText={setEmail}
              placeholder="branch@onestore.in"
              leftIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <AppInput
              label="Dispatch / Pickup Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Delivery gate, parking, or landmark instructions..."
              multiline
              numberOfLines={3}
              containerStyle={{ marginBottom: 0 }}
            />
          </SurfaceCard>

          <AppButton
            title={
              saving
                ? 'Saving...'
                : isCreateMode
                  ? 'Create Branch & Save Details'
                  : 'Save Branch Details'
            }
            icon="checkmark-circle-outline"
            variant="success"
            onPress={handleSave}
            disabled={saving || !name.trim()}
            fullWidth
          />
        </View>

        <LocationPinModal
          visible={showMapPicker}
          branchName={name.trim() || branch?.name}
          initialLatitude={validPinCoords ? validPinCoords.latitude : null}
          initialLongitude={validPinCoords ? validPinCoords.longitude : null}
          initialSearchQuery={addressSearchSeed || name.trim()}
          onClose={() => setShowMapPicker(false)}
          onConfirm={handleConfirmPin}
        />
      </AppScreen>
    </FeatureGuard>
  );
}
