import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { StatusBadge } from '../../../components/StatusBadge';
import { AppButton } from '../../../components/AppButton';
import { AppInput, AppSelectTrigger } from '../../../components/AppInput';
import { OptionSheet } from '../../../components/OptionSheet';
import { TRANSPORT_STORE_OPTIONS } from '../../../data/mockData';
import { useAppState } from '../../../state/AppContext';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../../../theme/tokens';

type MovementTab = 'private-bus' | 'staff-delivery' | 'courier';

export default function StockMovementScreen() {
  const router = useRouter();
  const {
    busDispatches,
    staffDeliveries,
    courierDispatches,
    addCourierDispatch,
    showToast,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<MovementTab>('private-bus');
  const [previewStore, setPreviewStore] = useState('IQ Store · Kollam');
  const [showStoreModal, setShowStoreModal] = useState(false);

  const [showCourierModal, setShowCourierModal] = useState(false);
  const [courierPartner, setCourierPartner] = useState('DTDC Express');
  const [courierAwb, setCourierAwb] = useState('');
  const [courierDest, setCourierDest] = useState('One Store · Kottarakkara');
  const [courierPackages, setCourierPackages] = useState('2');

  const storeBusDispatches = useMemo(
    () =>
      busDispatches.filter(
        (d) => d.fromStore === previewStore || d.toStore === previewStore
      ),
    [busDispatches, previewStore]
  );

  const storeStaffDeliveries = useMemo(
    () =>
      staffDeliveries.filter(
        (d) => d.fromStore === previewStore || d.toStore === previewStore
      ),
    [staffDeliveries, previewStore]
  );

  const storeCouriers = useMemo(
    () =>
      courierDispatches.filter(
        (d) => d.fromStore === previewStore || d.toStore === previewStore
      ),
    [courierDispatches, previewStore]
  );

  const handlePrimaryCta = () => {
    Haptics.selectionAsync().catch(() => {});
    if (activeTab === 'private-bus') {
      router.push({
        pathname: '/apps/private-bus',
        params: { fromStore: previewStore },
      });
      return;
    }
    if (activeTab === 'staff-delivery') {
      router.push({
        pathname: '/apps/staff-delivery',
        params: { fromStore: previewStore },
      });
      return;
    }
    setCourierAwb(`AWB-${Math.floor(100000 + Math.random() * 900000)}`);
    setShowCourierModal(true);
  };

  const handleSaveCourier = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    addCourierDispatch({
      awbNumber: courierAwb.trim() || `AWB-${Date.now()}`,
      partnerName: courierPartner.trim() || 'DTDC Express',
      fromStore: previewStore,
      toStore: courierDest,
      packagesCount: Math.max(1, parseInt(courierPackages, 10) || 1),
    });
    setShowCourierModal(false);
    showToast('Courier dispatch booked.', 'success');
  };

  const modeTitle =
    activeTab === 'private-bus'
      ? 'Private Bus'
      : activeTab === 'staff-delivery'
        ? 'Staff Delivery'
        : 'Courier';

  const ctaLabel =
    activeTab === 'private-bus'
      ? 'New Private Bus'
      : activeTab === 'staff-delivery'
        ? 'New Staff Delivery'
        : 'New Courier';

  return (
    <AppScreen>
      <PageHeader title="Stock Movement" />

      <View style={styles.tabsRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.tabCard,
            activeTab === 'private-bus' && styles.tabCardBlueActive,
          ]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setActiveTab('private-bus');
          }}
        >
          <Ionicons
            name="cube"
            size={21}
            color={activeTab === 'private-bus' ? COLORS.blue : COLORS.textSecondary}
          />
          <Text
            style={[
              styles.tabLabel,
              activeTab === 'private-bus' && { color: COLORS.blue },
            ]}
          >
            Private Bus
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.tabCard,
            activeTab === 'staff-delivery' && styles.tabCardEmeraldActive,
          ]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setActiveTab('staff-delivery');
          }}
        >
          <Ionicons
            name="people"
            size={21}
            color={activeTab === 'staff-delivery' ? COLORS.emerald : COLORS.teal}
          />
          <Text
            style={[
              styles.tabLabel,
              activeTab === 'staff-delivery' && { color: COLORS.emerald },
            ]}
          >
            Staff Delivery
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.tabCard,
            activeTab === 'courier' && styles.tabCardPurpleActive,
          ]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setActiveTab('courier');
          }}
        >
          <MaterialCommunityIcons name="truck" size={21} color={COLORS.purple} />
          <Text
            style={[
              styles.tabLabel,
              activeTab === 'courier' && { color: COLORS.purple },
            ]}
          >
            Courier
          </Text>
        </TouchableOpacity>
      </View>

      <SurfaceCard style={styles.hubCard}>
        <View style={styles.hubTopRow}>
          <Text style={styles.hubTitle}>{modeTitle}</Text>
          <StatusBadge label="Local demo" tone="purple" />
        </View>

        <AppButton
          title={ctaLabel}
          icon="add-circle-outline"
          onPress={handlePrimaryCta}
          fullWidth
          style={styles.primaryCta}
        />

        {activeTab === 'private-bus' &&
          (storeBusDispatches.length === 0 ? (
            <Text style={styles.emptyLine}>
              No private-bus dispatches for this store.
            </Text>
          ) : (
            storeBusDispatches.map((d) => (
              <View key={d.id} style={styles.recordCard}>
                <View style={styles.recordTop}>
                  <Text style={[styles.recordCode, TYPOGRAPHY.tabular]}>
                    {d.dispatchCode}
                  </Text>
                  <StatusBadge label={d.status} tone="info" />
                </View>
                <Text style={styles.recordRoute}>
                  {d.fromStore} → {d.toStore}
                </Text>
                <Text style={[styles.recordMeta, TYPOGRAPHY.tabular]}>
                  {d.vehicleNumber || 'Vehicle pending'} · Driver {d.driverPhone}{' '}
                  · ETA {d.arrivalTime}
                </Text>
              </View>
            ))
          ))}

        {activeTab === 'staff-delivery' &&
          (storeStaffDeliveries.length === 0 ? (
            <Text style={styles.emptyLine}>
              No staff deliveries for this store.
            </Text>
          ) : (
            storeStaffDeliveries.map((dlv) => (
              <TouchableOpacity
                key={dlv.id}
                activeOpacity={0.8}
                style={styles.recordCard}
                onPress={() =>
                  router.push({
                    pathname: '/apps/delivery-tracking',
                    params: { id: dlv.id },
                  })
                }
              >
                <View style={styles.recordTop}>
                  <Text style={[styles.recordCode, TYPOGRAPHY.tabular]}>
                    {dlv.trackingCode}
                  </Text>
                  <StatusBadge
                    label={dlv.gpsStatus}
                    tone={dlv.gpsStatus.startsWith('Live') ? 'success' : 'info'}
                  />
                </View>
                <Text style={styles.recordRoute}>
                  {dlv.fromStore} → {dlv.toStore}
                </Text>
                <Text style={styles.recordMeta}>
                  {dlv.employeeName} · {dlv.invoiceNumber} · Tap to track
                </Text>
              </TouchableOpacity>
            ))
          ))}

        {activeTab === 'courier' &&
          (storeCouriers.length === 0 ? (
            <Text style={styles.emptyLine}>
              No courier dispatches for this store.
            </Text>
          ) : (
            storeCouriers.map((c) => (
              <View key={c.id} style={styles.recordCard}>
                <View style={styles.recordTop}>
                  <Text style={[styles.recordCode, TYPOGRAPHY.tabular]}>
                    {c.awbNumber}
                  </Text>
                  <StatusBadge label={c.status} tone="purple" />
                </View>
                <Text style={styles.recordRoute}>
                  {c.fromStore} → {c.toStore}
                </Text>
                <Text style={[styles.recordMeta, TYPOGRAPHY.tabular]}>
                  {c.partnerName} · {c.packagesCount} packages · {c.createdAt}
                </Text>
              </View>
            ))
          ))}

        <AppSelectTrigger
          label="Preview store · Demo only"
          value={previewStore}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setShowStoreModal(true);
          }}
          containerStyle={styles.previewSelect}
        />
      </SurfaceCard>

      <OptionSheet
        visible={showStoreModal}
        title="Choose Store"
        subtitle="Preview stock movement records by branch"
        options={TRANSPORT_STORE_OPTIONS.map((store) => ({
          value: store,
          label: store,
        }))}
        selectedValue={previewStore}
        onSelect={(store) => {
          setPreviewStore(store);
          setShowStoreModal(false);
        }}
        onClose={() => setShowStoreModal(false)}
      />

      <OptionSheet
        visible={showCourierModal}
        title="New Courier Dispatch"
        subtitle={`From ${previewStore}`}
        onClose={() => setShowCourierModal(false)}
        footer={
          <View style={styles.modalBtns}>
            <AppButton
              title="Cancel"
              variant="secondary"
              onPress={() => setShowCourierModal(false)}
              style={styles.modalBtnFlex}
            />
            <AppButton
              title="Book Courier"
              variant="primary"
              onPress={handleSaveCourier}
              style={styles.modalBtnFlex}
            />
          </View>
        }
      >
        <AppInput
          label="Courier Partner"
          value={courierPartner}
          onChangeText={setCourierPartner}
          containerStyle={styles.sheetInputGap}
        />
        <AppInput
          label="AWB / Docket Number"
          value={courierAwb}
          onChangeText={setCourierAwb}
          containerStyle={styles.sheetInputGap}
        />
        <AppInput
          label="Destination Store"
          value={courierDest}
          onChangeText={setCourierDest}
          containerStyle={styles.sheetInputGap}
        />
        <AppInput
          label="Number of Cartons"
          value={courierPackages}
          onChangeText={setCourierPackages}
          keyboardType="number-pad"
        />
      </OptionSheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  tabCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.lg,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...SHADOWS.soft,
  },
  tabCardBlueActive: {
    backgroundColor: COLORS.blueSoft,
    borderColor: COLORS.blueBorder,
  },
  tabCardEmeraldActive: {
    backgroundColor: COLORS.emeraldSoft,
    borderColor: COLORS.emeraldBorder,
  },
  tabCardPurpleActive: {
    backgroundColor: COLORS.purpleSoft,
    borderColor: COLORS.purpleBorder,
  },
  tabLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  hubCard: {
    marginBottom: SPACING.lg,
  },
  hubTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  hubTitle: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
  },
  primaryCta: {
    marginBottom: SPACING.lg,
  },
  emptyLine: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  recordCard: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  recordTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  recordCode: {
    ...TYPOGRAPHY.label,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  recordRoute: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  recordMeta: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  previewSelect: {
    marginTop: SPACING.xs,
  },
  sheetInputGap: {
    marginBottom: SPACING.md,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  modalBtnFlex: {
    flex: 1,
  },
});
