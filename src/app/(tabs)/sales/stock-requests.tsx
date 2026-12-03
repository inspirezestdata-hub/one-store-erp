import React, { useMemo, useState } from 'react';
import {
  ScrollView,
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
import { AppButton } from '../../../components/AppButton';
import { AppInput } from '../../../components/AppInput';
import { SegmentedControl } from '../../../components/SegmentedControl';
import { StatusBadge } from '../../../components/StatusBadge';
import { OptionSheet } from '../../../components/OptionSheet';
import { useAuth } from '../../../context/AuthContext';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

type RequestTab = 'Open' | 'History' | 'All';

export default function StockRequestsScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const { staffProfile } = useAuth();
  const {
    stockItems,
    stockRequests,
    addStockRequest,
    markStockRequestReceived,
    refreshData,
    showToast,
  } = useAppState();

  const initialHasProductParam = Boolean(
    productId && stockItems.some((i) => i.id === productId)
  );
  const [tab, setTab] = useState<RequestTab>('Open');
  const [showCreateModal, setShowCreateModal] = useState(
    initialHasProductParam
  );
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialHasProductParam && productId
      ? productId
      : stockItems[0]?.id ?? ''
  );
  const [qtyInput, setQtyInput] = useState('2');
  const [noteInput, setNoteInput] = useState('');

  const selectedProduct = useMemo(
    () =>
      stockItems.find((i) => i.id === selectedProductId) ?? stockItems[0],
    [stockItems, selectedProductId]
  );

  const visibleRequests = useMemo(() => {
    if (tab === 'Open') {
      return stockRequests.filter((r) => r.status === 'Open');
    }
    if (tab === 'History') {
      return stockRequests.filter((r) => r.status === 'History');
    }
    return stockRequests;
  }, [stockRequests, tab]);

  const handleCreateRequest = () => {
    if (!selectedProduct) return;
    const qty = Math.max(1, parseInt(qtyInput, 10) || 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const created = addStockRequest({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      variant: selectedProduct.variant,
      branch: staffProfile?.branchName ?? 'One Store · Kottarakkara',
      requestedQty: qty,
      notes: noteInput || 'Store restock needed',
    });
    setShowCreateModal(false);
    setQtyInput('2');
    setNoteInput('');
    setTab('Open');
    showToast(`Submitted ${created.requestNumber} (${qty} units)`, 'success');
  };

  return (
    <AppScreen>
      <PageHeader
        title="Stock Requests"
        subtitle={`${staffProfile?.branchName ?? 'One Store'} · Open & received requests`}
      />

      <AppButton
        title="Request Stock"
        icon="add-circle-outline"
        onPress={() => setShowCreateModal(true)}
        style={styles.ctaGap}
      />

      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { key: 'Open', label: 'Open' },
          { key: 'History', label: 'History' },
          { key: 'All', label: 'All' },
        ]}
      />

      {visibleRequests.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <Text style={styles.emptyText}>No requests in this view.</Text>
        </SurfaceCard>
      ) : (
        visibleRequests.map((req) => {
          const isOpen = req.status === 'Open';
          return (
            <SurfaceCard key={req.id} style={styles.reqCard}>
              <View style={styles.reqTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reqNumber}>{req.requestNumber}</Text>
                  <Text style={styles.reqTitle}>{req.productName}</Text>
                  <Text style={styles.reqVariant}>{req.variant}</Text>
                </View>
                <StatusBadge
                  label={isOpen ? 'Open' : req.resolution ?? 'Received'}
                  tone={isOpen ? 'info' : 'success'}
                />
              </View>

              <View style={styles.reqMetaRow}>
                <Text style={styles.reqMetaText}>
                  Qty: <Text style={styles.reqMetaBold}>{req.requestedQty}</Text>
                </Text>
                <Text style={styles.reqMetaDot}>·</Text>
                <Text style={styles.reqMetaText}>{req.branch}</Text>
                <Text style={styles.reqMetaDot}>·</Text>
                <Text style={styles.reqMetaText}>{req.createdAt}</Text>
              </View>

              {req.notes.length > 0 ? (
                <Text style={styles.reqNotes}>{req.notes}</Text>
              ) : null}

              {isOpen ? (
                <View style={styles.reqActionRow}>
                  <AppButton
                    title="Mark Received"
                    icon="checkmark-circle-outline"
                    variant="soft"
                    size="compact"
                    onPress={() => {
                      markStockRequestReceived(req.id);
                      showToast(
                        `Received ${req.requestedQty}x ${req.productName}`,
                        'success'
                      );
                    }}
                    textStyle={{ color: COLORS.emerald }}
                    style={{
                      backgroundColor: COLORS.emeraldSoft,
                      borderColor: COLORS.emeraldBorder,
                    }}
                  />
                </View>
              ) : null}
            </SurfaceCard>
          );
        })
      )}

      <AppButton
        title="Refresh Requests"
        icon="refresh"
        variant="secondary"
        onPress={async () => {
          await refreshData();
          showToast('Stock requests synced from Cloud Firestore', 'info');
        }}
        style={styles.refreshBtn}
      />

      <Text style={styles.footnote}>
        Synced with Cloud Firestore · Requests and inventory updates share live
        across devices.
      </Text>

      <OptionSheet
        visible={showCreateModal}
        title="New Stock Request"
        subtitle="Select item, quantity, and store restock note"
        onClose={() => setShowCreateModal(false)}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="secondary"
              onPress={() => setShowCreateModal(false)}
              style={{ flex: 1 }}
            />
            <AppButton
              title="Submit Request"
              onPress={handleCreateRequest}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <Text style={styles.fieldLabel}>Select Product</Text>
        <ScrollView
          style={styles.productPickerList}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          {stockItems
            .filter((i) => i.isMyStore)
            .map((item) => {
              const active = item.id === selectedProduct?.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.pickerRow,
                    active && styles.pickerRowActive,
                  ]}
                  onPress={() => setSelectedProductId(item.id)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerName}>{item.name}</Text>
                    <Text style={styles.pickerSub}>
                      {item.variant} · {item.quantity} in stock
                    </Text>
                  </View>
                  {active ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={COLORS.blue}
                    />
                  ) : null}
                </TouchableOpacity>
              );
            })}
        </ScrollView>

        <AppInput
          label="Quantity"
          required
          value={qtyInput}
          onChangeText={setQtyInput}
          keyboardType="number-pad"
          placeholder="e.g. 2"
          containerStyle={{ marginTop: SPACING.md }}
        />

        <AppInput
          label="Note / Reason"
          value={noteInput}
          onChangeText={setNoteInput}
          multiline
          placeholder="Customer demand or minimum stock threshold"
        />
      </OptionSheet>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  ctaGap: {
    marginBottom: SPACING.md,
  },
  emptyCard: {
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  reqCard: {
    marginBottom: SPACING.md,
  },
  reqTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  reqNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
  },
  reqTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  reqVariant: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  reqMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.sm,
  },
  reqMetaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  reqMetaBold: {
    fontWeight: '800',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  reqMetaDot: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  reqNotes: {
    fontSize: 13,
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
    backgroundColor: COLORS.fieldBg,
    borderRadius: RADII.sm,
    padding: SPACING.sm,
  },
  reqActionRow: {
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderColor: COLORS.divider,
    alignItems: 'flex-end',
  },
  refreshBtn: {
    marginBottom: SPACING.sm,
  },
  footnote: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginTop: SPACING.xs,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  productPickerList: {
    maxHeight: 180,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderColor: COLORS.divider,
  },
  pickerRowActive: {
    backgroundColor: COLORS.blueSoft,
  },
  pickerName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pickerSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
});
