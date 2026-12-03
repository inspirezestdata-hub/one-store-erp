import React, { useMemo, useState } from 'react';
import {
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { StatusBadge } from '../../../components/StatusBadge';
import { AppButton } from '../../../components/AppButton';
import { OptionSheet } from '../../../components/OptionSheet';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

const SAMPLE_INVOICE_LINES = [
  { line: 'Sample order line 1', qty: 'Qty 1' },
  { line: 'Sample order line 2', qty: 'Qty 2' },
  { line: 'Sample order line 3', qty: 'Qty 3' },
  { line: 'Sample order line 4', qty: 'Qty 4' },
];

export default function DeliveryTrackingScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { staffDeliveries, updateStaffDeliveryGps, showToast } = useAppState();
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  const delivery = useMemo(
    () => staffDeliveries.find((d) => d.id === id) ?? staffDeliveries[0],
    [staffDeliveries, id]
  );

  if (!delivery) {
    return (
      <AppScreen>
        <PageHeader title="Delivery tracking" />
        <SurfaceCard>
          <Text style={styles.emptyTitle}>No delivery selected.</Text>
        </SurfaceCard>
      </AppScreen>
    );
  }

  const etaShort = delivery.expectedArrival.includes(',')
    ? delivery.expectedArrival.split(',')[1].trim()
    : delivery.expectedArrival;

  const isLive = delivery.gpsStatus === 'Live · Sharing GPS';
  const isDelivered = delivery.gpsStatus === 'Delivered';

  const handleCall = () => {
    Haptics.selectionAsync().catch(() => {});
    Linking.openURL(`tel:${delivery.employeePhone}`).catch(() => {});
  };

  const handleWhatsApp = () => {
    Haptics.selectionAsync().catch(() => {});
    const clean = delivery.employeePhone.replace(/\D/g, '');
    const text = encodeURIComponent(
      `Hi ${delivery.employeeName}, checking status on ${delivery.trackingCode} (${delivery.fromStore} -> ${delivery.toStore}).`
    );
    Linking.openURL(`https://wa.me/91${clean}?text=${text}`).catch(() => {});
  };

  return (
    <AppScreen>
      <PageHeader title="Delivery tracking" />

      <View style={styles.codeHeaderRow}>
        <Text style={[styles.trackingCode, TYPOGRAPHY.tabular]}>
          {delivery.trackingCode}
        </Text>
        <StatusBadge
          label={delivery.gpsStatus}
          tone={isLive || isDelivered ? 'success' : 'info'}
          dot={isLive}
        />
      </View>

      <SurfaceCard style={styles.card}>
        <View style={styles.routeVisualRow}>
          <View style={styles.routeIconNode}>
            <Ionicons name="storefront-outline" size={18} color="#FFFFFF" />
          </View>
          <View style={styles.routeTrackWrap}>
            <View style={styles.routeTrackBase} />
            {delivery.gpsProgress > 0 && (
              <View
                style={[
                  styles.routeActiveFill,
                  { width: `${delivery.gpsProgress}%` },
                ]}
              />
            )}
          </View>
          <View style={[styles.routeIconNode, { backgroundColor: COLORS.emerald }]}>
            <Ionicons name="location-outline" size={18} color="#FFFFFF" />
          </View>
        </View>

        <View style={styles.routeNamesRow}>
          <Text style={styles.originName}>{delivery.fromStore}</Text>
          <Text style={styles.destName}>{delivery.toStore}</Text>
        </View>

        <View style={styles.etaRow}>
          <View>
            <Text style={styles.etaLabel}>Estimated arrival</Text>
            <Text style={[styles.etaTime, TYPOGRAPHY.tabular]}>{etaShort}</Text>
          </View>
          <View style={styles.staffBadgeBox}>
            <Ionicons name="people" size={19} color={COLORS.blue} />
          </View>
        </View>

        <Text style={styles.empName}>{delivery.employeeName}</Text>
        <Text style={styles.gpsSub}>{delivery.gpsStatus}</Text>

        <View style={styles.gpsStatusBox}>
          <Text style={[styles.gpsStatusBoxText, TYPOGRAPHY.tabular]}>
            {delivery.lastFixLabel}
          </Text>
        </View>

        <Text style={styles.demoNote}>
          Synced with Cloud Firestore · Status and GPS progress update across
          store devices.
        </Text>
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <StatusBadge
          label="Delivery invoice"
          tone="info"
          style={styles.invoiceBadge}
        />
        <Text style={[styles.invoiceCode, TYPOGRAPHY.tabular]}>
          {delivery.invoiceNumber}
        </Text>

        <View style={styles.sampleInvoicePaper}>
          <Text style={styles.paperHeading}>ONE STORE · SAMPLE INVOICE</Text>
          <Text style={[styles.paperSub, TYPOGRAPHY.tabular]}>
            {delivery.invoiceNumber} · Fictional delivery
          </Text>
          <Text style={styles.paperBulk}>Bulk order · 12 cartons</Text>

          <View style={styles.linesTable}>
            {SAMPLE_INVOICE_LINES.map((row) => (
              <View key={row.line} style={styles.lineRow}>
                <Text style={styles.lineLeft}>{row.line}</Text>
                <Text style={[styles.lineRight, TYPOGRAPHY.tabular]}>
                  {row.qty}
                </Text>
              </View>
            ))}
          </View>

          <Text style={styles.paperDisclaimer}>
            DEMO ONLY · Not a real bill or stock transfer
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.viewPhotoBtn}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setShowPhotoModal(true);
          }}
        >
          <Ionicons name="images-outline" size={18} color={COLORS.purple} />
          <Text style={styles.viewPhotoText}>View invoice photo</Text>
        </TouchableOpacity>

        <Text style={styles.invoiceFootnote}>
          Invoice reference and attachment saved with this delivery.
        </Text>
      </SurfaceCard>

      <View style={styles.contactRow}>
        <AppButton
          title="Call"
          variant="success"
          icon="call"
          onPress={handleCall}
          style={styles.callPill}
        />

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.whatsappBtn}
          onPress={handleWhatsApp}
        >
          <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <SurfaceCard style={styles.card}>
        <Text style={styles.gpsTitle}>Share GPS during delivery</Text>
        <Text style={styles.gpsDesc}>
          Only this trip is tracked. A/B store employees can view it. Tracking
          continues with an Android notification when the phone is locked; Stop
          ends sharing.
        </Text>

        <AppButton
          title="Start / Resume GPS"
          variant="primary"
          icon="navigate-outline"
          onPress={() => {
            Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success
            ).catch(() => {});
            updateStaffDeliveryGps(delivery.id, 'start');
            showToast('Live GPS tracking activated.', 'success');
          }}
          fullWidth
          style={styles.gpsBtnGap}
        />

        <AppButton
          title="Stop GPS sharing"
          variant="secondary"
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            updateStaffDeliveryGps(delivery.id, 'stop');
            showToast('GPS sharing stopped.', 'info');
          }}
          fullWidth
          style={styles.gpsBtnGap}
        />

        <AppButton
          title="Move demo employee"
          variant="soft"
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            updateStaffDeliveryGps(delivery.id, 'move');
            showToast('Simulated GPS fix updated.', 'info');
          }}
          fullWidth
        />
      </SurfaceCard>

      <Text style={styles.bottomTip}>
        A/B store staff: Transport → Staff Delivery → tap this trip. A shared
        tracking link gives read-only access for 24 hours.
      </Text>

      <OptionSheet
        visible={showPhotoModal}
        title="Invoice Attachment"
        subtitle={delivery.invoiceNumber}
        onClose={() => setShowPhotoModal(false)}
      >
        {delivery.invoicePhotoUri ? (
          <Image
            source={{ uri: delivery.invoicePhotoUri }}
            style={styles.fullInvoiceImg}
            resizeMode="contain"
          />
        ) : (
          <View style={styles.noPhotoCard}>
            <Ionicons
              name="document-text-outline"
              size={36}
              color={COLORS.blue}
            />
            <Text style={[styles.noPhotoTitle, TYPOGRAPHY.tabular]}>
              {delivery.invoiceNumber}
            </Text>
            <Text style={styles.noPhotoSub}>
              Sample invoice data is attached (no camera photo uploaded).
            </Text>
          </View>
        )}
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  emptyTitle: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  codeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  trackingCode: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
  },
  card: {
    marginBottom: SPACING.md,
  },
  routeVisualRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  routeIconNode: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeTrackWrap: {
    flex: 1,
    height: 4,
    justifyContent: 'center',
  },
  routeTrackBase: {
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.borderStrong,
  },
  routeActiveFill: {
    position: 'absolute',
    left: 0,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.emerald,
  },
  routeNamesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  originName: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
    flex: 1,
  },
  destName: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'right',
    flex: 1,
  },
  etaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  etaLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  etaTime: {
    ...TYPOGRAPHY.pageTitle,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  staffBadgeBox: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empName: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  gpsSub: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.sm,
  },
  gpsStatusBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginBottom: SPACING.sm,
  },
  gpsStatusBoxText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  demoNote: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
  },
  invoiceBadge: {
    alignSelf: 'flex-start',
    marginBottom: SPACING.xs + 2,
  },
  invoiceCode: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  sampleInvoicePaper: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  paperHeading: {
    ...TYPOGRAPHY.micro,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.6,
  },
  paperSub: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  paperBulk: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.sm,
  },
  linesTable: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.xs + 2,
    gap: 5,
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  lineLeft: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
  },
  lineRight: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  paperDisclaimer: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    marginTop: SPACING.sm + 2,
  },
  viewPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    minHeight: 44,
    marginBottom: SPACING.sm,
  },
  viewPhotoText: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  invoiceFootnote: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  callPill: {
    flex: 1,
  },
  whatsappBtn: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsTitle: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  gpsDesc: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: SPACING.md,
  },
  gpsBtnGap: {
    marginBottom: SPACING.sm,
  },
  bottomTip: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: SPACING.lg,
  },
  fullInvoiceImg: {
    width: '100%',
    height: 300,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
  },
  noPhotoCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  noPhotoTitle: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  noPhotoSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
