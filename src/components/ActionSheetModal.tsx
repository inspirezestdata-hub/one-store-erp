import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SAMPLE_PRODUCTS } from '../data/mockData';
import { getPrimaryRoleLabel } from '../constants/permissions';
import { useAppState } from '../state/AppContext';
import { useAuth } from '../context/AuthContext';
import { AppButton } from './AppButton';
import { StatusBadge } from './StatusBadge';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';

export function ActionSheetModal() {
  const router = useRouter();
  const { staffProfile, isSuperAdmin, signOut } = useAuth();
  const {
    activeModal,
    closeModal,
    notifications,
    markAllNotificationsRead,
    messages,
    markAllMessagesRead,
    addWorkItem,
    updateCallOutcome,
    rescheduleWork,
    cart,
    cartTotal,
    addToCart,
    removeFromCart,
    clearCart,
    billingRequests,
    openModal,
    showToast,
  } = useAppState();

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskNote, setNewTaskNote] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<
    'task' | 'follow-up' | 'reminder'
  >('task');

  const [uniqueInput, setUniqueInput] = useState('');
  const [compactApps, setCompactApps] = useState(false);
  const [receiptAutoPrint, setReceiptAutoPrint] = useState(true);
  const [ceirImei, setCeirImei] = useState('');

  const handleClose = () => {
    setCeirImei('');
    closeModal();
  };

  if (!activeModal) return null;

  const renderContent = () => {
    switch (activeModal.type) {
      case 'notifications':
        return (
          <View style={styles.sectionGap}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Notifications</Text>
              <TouchableOpacity onPress={markAllNotificationsRead}>
                <Text style={styles.linkAction}>Mark all read</Text>
              </TouchableOpacity>
            </View>
            {notifications.map((n) => (
              <View
                key={n.id}
                style={[styles.itemBox, n.unread && styles.itemBoxUnread]}
              >
                <View style={styles.itemRowBetween}>
                  <Text style={styles.itemHeading}>{n.title}</Text>
                  <Text style={styles.itemTime}>{n.time}</Text>
                </View>
                <Text style={styles.itemBody}>{n.body}</Text>
              </View>
            ))}
          </View>
        );

      case 'messages':
        return (
          <View style={styles.sectionGap}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Store Messages</Text>
              <TouchableOpacity onPress={markAllMessagesRead}>
                <Text style={styles.linkAction}>Mark all read</Text>
              </TouchableOpacity>
            </View>
            {messages.map((m) => (
              <View key={m.id} style={styles.itemBox}>
                <View style={styles.itemRowBetween}>
                  <Text style={styles.itemHeading}>{m.sender}</Text>
                  <Text style={styles.itemTime}>{m.time}</Text>
                </View>
                <Text style={styles.itemRole}>{m.role}</Text>
                <View style={styles.itemRowBetween}>
                  <Text style={[styles.itemBody, { flex: 1 }]}>{m.preview}</Text>
                  {m.unreadCount > 0 && (
                    <View style={styles.msgCountPill}>
                      <Text style={styles.msgCountText}>{m.unreadCount}</Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        );

      case 'settings':
        return (
          <View style={styles.sectionGap}>
            <Text style={styles.modalTitle}>Store Settings</Text>
            {staffProfile && (
              <View style={styles.itemBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemHeading}>{staffProfile.name}</Text>
                  <StatusBadge
                    label={
                      staffProfile.role === 'staff' && staffProfile.subRoleName
                        ? staffProfile.subRoleName
                        : getPrimaryRoleLabel(staffProfile.role)
                    }
                    tone={
                      staffProfile.role === 'super_admin'
                        ? 'purple'
                        : staffProfile.role === 'admin'
                          ? 'info'
                          : 'success'
                    }
                  />
                </View>
                <Text style={styles.itemBody}>{staffProfile.email}</Text>
              </View>
            )}
            {isSuperAdmin && (
              <AppButton
                title="Team & Role Management"
                variant="soft"
                icon="people-outline"
                onPress={() => {
                  handleClose();
                  router.push('/apps/team-management');
                }}
                fullWidth
              />
            )}
            <View style={styles.itemBox}>
              <Text style={styles.itemHeading}>Active Store Branch</Text>
              <Text style={styles.itemBody}>
                {staffProfile?.branchName ?? 'One Store · MG Road Flagship (#OS-04)'}
              </Text>
            </View>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemHeading}>Compact Apps Grid</Text>
                <Text style={styles.itemBody}>Show denser 4-column tiles in Apps</Text>
              </View>
              <Switch
                value={compactApps}
                onValueChange={setCompactApps}
                trackColor={{ true: COLORS.blue, false: '#CBD5E1' }}
              />
            </View>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemHeading}>Auto-print Thermal Slip</Text>
                <Text style={styles.itemBody}>Send billing requests to Counter 1</Text>
              </View>
              <Switch
                value={receiptAutoPrint}
                onValueChange={setReceiptAutoPrint}
                trackColor={{ true: COLORS.blue, false: '#CBD5E1' }}
              />
            </View>
            <AppButton
              title="Sign Out"
              variant="danger"
              icon="log-out-outline"
              onPress={async () => {
                handleClose();
                await signOut();
                showToast('Signed out.', 'info');
              }}
              fullWidth
            />
          </View>
        );

      case 'new-task':
        return (
          <View style={styles.sectionGap}>
            <Text style={styles.modalTitle}>Create Work Item</Text>
            <View style={styles.chipRow}>
              {(['task', 'follow-up', 'reminder'] as const).map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.selectChip,
                    newTaskCategory === cat && styles.selectChipActive,
                  ]}
                  onPress={() => setNewTaskCategory(cat)}
                >
                  <Text
                    style={[
                      styles.selectChipText,
                      newTaskCategory === cat && styles.selectChipTextActive,
                    ]}
                  >
                    {cat === 'task'
                      ? 'Task'
                      : cat === 'follow-up'
                        ? 'Follow-up'
                        : 'Reminder'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              value={newTaskTitle}
              onChangeText={setNewTaskTitle}
              placeholder="Customer name or task title"
              placeholderTextColor={COLORS.textMuted}
              style={styles.textInput}
            />
            <TextInput
              value={newTaskNote}
              onChangeText={setNewTaskNote}
              placeholder="Model / notes (e.g., iPhone 16 · Exchange quote)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.textInput}
            />

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.primaryBtn}
              onPress={() => {
                if (!newTaskTitle.trim()) return;
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                ).catch(() => {});
                addWorkItem({
                  category: newTaskCategory,
                  status: 'today',
                  badgeText:
                    newTaskCategory === 'task'
                      ? 'Task'
                      : newTaskCategory === 'follow-up'
                        ? 'Follow-up'
                        : 'Reminder',
                  customerOrTitle: newTaskTitle.trim(),
                  subtitle: newTaskNote.trim() || 'Store follow-up',
                  dateLabel: '1 Dec · Today',
                });
                setNewTaskTitle('');
                setNewTaskNote('');
                closeModal();
              }}
            >
              <Text style={styles.primaryBtnText}>Save to My Work</Text>
            </TouchableOpacity>
          </View>
        );

      case 'call-outcome':
        return (
          <View style={styles.sectionGap}>
            <Text style={styles.modalTitle}>Log Call Outcome</Text>
            <Text style={styles.itemBody}>
              Select the customer response to update this follow-up.
            </Text>
            {[
              'Interested · Visiting store today',
              'Requested evening callback',
              'Asked for EMI & exchange quote',
              'No answer · Try again tomorrow',
            ].map((outcome) => (
              <TouchableOpacity
                key={outcome}
                style={styles.optionRow}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  updateCallOutcome(activeModal.workItemId, outcome);
                  closeModal();
                }}
              >
                <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.emerald} />
                <Text style={styles.optionText}>{outcome}</Text>
              </TouchableOpacity>
            ))}
          </View>
        );

      case 'remind-later':
        return (
          <View style={styles.sectionGap}>
            <Text style={styles.modalTitle}>Remind Later</Text>
            <Text style={styles.itemBody}>Pick a new schedule time:</Text>
            {[
              'Today · 7:00 pm',
              'Tomorrow · 10:30 am',
              '3 Dec · 4:00 pm',
              'Next Monday · 11:00 am',
            ].map((slot) => (
              <TouchableOpacity
                key={slot}
                style={styles.optionRow}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  rescheduleWork(activeModal.workItemId, slot);
                  closeModal();
                }}
              >
                <Ionicons name="calendar-outline" size={20} color={COLORS.blue} />
                <Text style={styles.optionText}>{slot}</Text>
              </TouchableOpacity>
            ))}
          </View>
        );

      case 'unique-number':
        return (
          <View style={styles.sectionGap}>
            <Text style={styles.modalTitle}>Enter Unique Number</Text>
            <Text style={styles.itemBody}>
              Type a 15-digit IMEI, serial number, or SKU code.
            </Text>
            <TextInput
              value={uniqueInput}
              onChangeText={setUniqueInput}
              placeholder="e.g. 358492104829104 or OS-IP16-128-BLK"
              placeholderTextColor={COLORS.textMuted}
              style={styles.textInput}
            />
            <Text style={styles.quickPickLabel}>Quick sample IMEI / SKU:</Text>
            <View style={styles.chipRow}>
              {SAMPLE_PRODUCTS.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={styles.selectChip}
                  onPress={() => setUniqueInput(p.imei)}
                >
                  <Text style={styles.selectChipText}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => {
                const found =
                  SAMPLE_PRODUCTS.find(
                    (p) =>
                      p.imei === uniqueInput.trim() ||
                      p.sku.toLowerCase() === uniqueInput.trim().toLowerCase()
                  ) ?? SAMPLE_PRODUCTS[0];
                setUniqueInput('');
                openModal({ type: 'scanned-product', product: found });
              }}
            >
              <Text style={styles.primaryBtnText}>Lookup Product</Text>
            </TouchableOpacity>
          </View>
        );

      case 'scanned-product': {
        const { product } = activeModal;
        return (
          <View style={styles.sectionGap}>
            <View style={styles.productBadge}>
              <Ionicons name="checkmark-circle" size={18} color={COLORS.emerald} />
              <Text style={styles.productBadgeText}>Verified Store Unit</Text>
            </View>
            <Text style={styles.modalTitle}>{product.name}</Text>
            <Text style={styles.itemBody}>
              {product.storage} · {product.color} · SKU {product.sku}
            </Text>
            <View style={styles.itemBox}>
              <View style={styles.itemRowBetween}>
                <Text style={styles.itemBody}>Selling Price</Text>
                <Text style={styles.priceBig}>
                  ₹{product.price.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.itemRowBetween}>
                <Text style={styles.itemBody}>In Store Stock</Text>
                <Text style={styles.itemHeading}>{product.stockCount} units</Text>
              </View>
              <View style={styles.itemRowBetween}>
                <Text style={styles.itemBody}>No-Cost EMI from</Text>
                <Text style={styles.itemHeading}>
                  ₹{product.emiMonthly.toLocaleString('en-IN')}/mo
                </Text>
              </View>
            </View>
            <View style={styles.offerPillBox}>
              <Ionicons name="gift-outline" size={18} color={COLORS.blue} />
              <Text style={styles.offerText}>{product.cashbackOffer}</Text>
            </View>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: COLORS.emerald }]}
              onPress={() => {
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                ).catch(() => {});
                addToCart(product);
                closeModal();
              }}
            >
              <Text style={styles.primaryBtnText}>Add to Sale Cart</Text>
            </TouchableOpacity>
          </View>
        );
      }

      case 'tool': {
        if (activeModal.toolId === 'my-billing-requests') {
          return (
            <View style={styles.sectionGap}>
              <Text style={styles.modalTitle}>My Billing Requests</Text>
              <Text style={styles.itemBody}>
                Track assisted billing requests sent to the counter.
              </Text>
              {billingRequests.map((req) => (
                <View key={req.id} style={styles.itemBox}>
                  <View style={styles.itemRowBetween}>
                    <Text style={styles.itemHeading}>
                      {req.requestNumber} · {req.customerName}
                    </Text>
                    <Text style={[styles.itemHeading, { color: COLORS.emerald }]}>
                      ₹{req.payableAmount.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <Text style={styles.itemBody}>
                    {req.itemsCount} item(s) · {req.status} · {req.createdAt}
                  </Text>
                </View>
              ))}
            </View>
          );
        }

        if (activeModal.toolId === 'cart-billing') {
          return (
            <View style={styles.sectionGap}>
              <Text style={styles.modalTitle}>Cart & Billing</Text>
              {cart.length === 0 ? (
                <View style={styles.itemBox}>
                  <Text style={styles.itemHeading}>Your cart is empty</Text>
                  <Text style={styles.itemBody}>
                    Tap quick-add below or scan a product QR to start billing.
                  </Text>
                  <View style={[styles.chipRow, { marginTop: 10 }]}>
                    {SAMPLE_PRODUCTS.map((p) => (
                      <TouchableOpacity
                        key={p.id}
                        style={styles.selectChip}
                        onPress={() => addToCart(p)}
                      >
                        <Text style={styles.selectChipText}>+ {p.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : (
                <>
                  {cart.map((entry) => (
                    <View key={entry.product.id} style={styles.itemBox}>
                      <View style={styles.itemRowBetween}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemHeading}>
                            {entry.product.name}
                          </Text>
                          <Text style={styles.itemBody}>
                            ₹{entry.product.price.toLocaleString('en-IN')} ×{' '}
                            {entry.quantity}
                          </Text>
                        </View>
                        <View style={styles.qtyRow}>
                          <TouchableOpacity
                            style={styles.qtyBtn}
                            onPress={() => removeFromCart(entry.product.id)}
                          >
                            <Text style={styles.qtyBtnText}>−</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.qtyBtn}
                            onPress={() => addToCart(entry.product)}
                          >
                            <Text style={styles.qtyBtnText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ))}
                  <View style={styles.itemRowBetween}>
                    <Text style={styles.itemHeading}>Grand Total</Text>
                    <Text style={styles.priceBig}>
                      ₹{cartTotal.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: COLORS.emerald }]}
                    onPress={() => {
                      Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success
                      ).catch(() => {});
                      clearCart();
                      closeModal();
                      showToast('Billing request sent to counter', 'success');
                    }}
                  >
                    <Text style={styles.primaryBtnText}>
                      Send Billing Request to Counter
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          );
        }

        if (
          activeModal.toolId === 'stock' ||
          activeModal.toolId === 'stock-list' ||
          activeModal.toolId === 'price-list'
        ) {
          return (
            <View style={styles.sectionGap}>
              <Text style={styles.modalTitle}>{activeModal.title}</Text>
              {activeModal.subtitle && (
                <Text style={styles.itemBody}>{activeModal.subtitle}</Text>
              )}
              {SAMPLE_PRODUCTS.map((p) => (
                <View key={p.id} style={styles.itemBox}>
                  <View style={styles.itemRowBetween}>
                    <Text style={styles.itemHeading}>{p.name}</Text>
                    <Text style={styles.itemHeading}>
                      ₹{p.price.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <Text style={styles.itemBody}>
                    {p.storage} · {p.color} · {p.stockCount} in stock
                  </Text>
                  <TouchableOpacity
                    style={styles.inlineAddBtn}
                    onPress={() => {
                      addToCart(p);
                      closeModal();
                    }}
                  >
                    <Text style={styles.inlineAddText}>+ Add to Sale Cart</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          );
        }

        return (
          <View style={styles.sectionGap}>
            <Text style={styles.modalTitle}>{activeModal.title}</Text>
            {activeModal.subtitle && (
              <Text style={styles.itemBody}>{activeModal.subtitle}</Text>
            )}
            <View style={styles.itemBox}>
              <Text style={styles.itemHeading}>Ready in One Store</Text>
              <Text style={styles.itemBody}>
                This module is connected to your store workspace. Scan a product
                or add items to your cart to proceed with live store data.
              </Text>
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={closeModal}>
              <Text style={styles.primaryBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        );
      }
      case 'imei-check':
        return null;
    }
  };

  if (activeModal.type === 'imei-check') {
    const activeImei = ceirImei || activeModal.initialImei || '';
    const openOnlineCeir = async () => {
      Haptics.selectionAsync().catch(() => {});
      const url = 'https://ceir.sancharsaathi.gov.in/';
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        if (activeImei.trim().length > 0) {
          Alert.alert(
            'Sanchar Saathi CEIR',
            `IMEI ${activeImei} is ready. Opening the official CEIR portal where you can complete CAPTCHA & OTP.`,
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Website', onPress: () => Linking.openURL(url) },
            ]
          );
        } else {
          Linking.openURL(url);
        }
      }
    };

    const openSmsCheck = () => {
      Haptics.selectionAsync().catch(() => {});
      const smsBody = activeImei.trim() ? `KYM ${activeImei.trim()}` : 'KYM ';
      const separator = Platform.OS === 'ios' ? '&' : '?';
      Linking.openURL(
        `sms:14422${separator}body=${encodeURIComponent(smsBody)}`
      ).catch(() => {
        Alert.alert(
          'SMS Check',
          `Send "${smsBody}" to 14422 from your Messages app.`
        );
      });
    };

    return (
      <Modal
        visible
        transparent
        animationType="fade"
        onRequestClose={handleClose}
      >
        <View style={styles.ceirBlurBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.ceirCenterWrap}
          >
            <View style={styles.ceirCard}>
              {/* Header */}
              <View style={styles.ceirHeader}>
                <Text style={styles.ceirTitle}>IMEI Check · CEIR</Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.ceirCloseCircle}
                  onPress={handleClose}
                >
                  <Ionicons name="close" size={18} color={COLORS.textPrimary} />
                </TouchableOpacity>
              </View>

              {/* Choose how to check banner */}
              <View style={styles.ceirBanner}>
                <Ionicons
                  name="shield-checkmark"
                  size={24}
                  color={COLORS.emerald}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.ceirBannerTitle}>Choose how to check</Text>
                  <Text style={styles.ceirBannerSub}>
                    Sanchar Saathi · Government IMEI verification
                  </Text>
                </View>
              </View>

              {/* IMEI Input */}
              <View style={styles.ceirImeiGroup}>
                <Text style={styles.ceirLabel}>IMEI</Text>
                <Text style={styles.ceirSubLabel}>15 digits</Text>
                <View style={styles.ceirInputRow}>
                  <TextInput
                    value={activeImei}
                    onChangeText={(t) =>
                      setCeirImei(t.replace(/\D/g, '').slice(0, 15))
                    }
                    placeholder="Enter or scan IMEI"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    maxLength={15}
                    style={styles.ceirInput}
                  />
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.ceirQrBtn}
                    onPress={() => {
                      handleClose();
                      router.push('/scan');
                    }}
                  >
                    <Ionicons
                      name="qr-code-outline"
                      size={20}
                      color={COLORS.textPrimary}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Online · Website */}
              <View style={styles.ceirMethodCard}>
                <Text style={styles.ceirMethodTitle}>Online · Website</Text>
                <Text style={styles.ceirMethodDesc}>
                  Open the official website directly. If you enter an IMEI above,
                  it will be copied for pasting there.
                </Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.ceirMethodBtn}
                  onPress={openOnlineCeir}
                >
                  <Text style={styles.ceirMethodBtnText}>Online Check</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={COLORS.blue}
                  />
                </TouchableOpacity>
                <Text style={styles.ceirMethodNote}>
                  Complete CAPTCHA &amp; mobile OTP on the website.
                </Text>
              </View>

              {/* SMS · Messages */}
              <View style={styles.ceirMethodCard}>
                <Text style={styles.ceirMethodTitle}>SMS · Messages</Text>
                <Text style={styles.ceirMethodDesc}>
                  Prepare KYM + IMEI to 14422. Tap Send in Messages and read the
                  reply there.
                </Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.ceirMethodBtn}
                  onPress={openSmsCheck}
                >
                  <Text style={styles.ceirMethodBtnText}>SMS Check</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={COLORS.blue}
                  />
                </TouchableOpacity>
                <Text style={styles.ceirMethodNote}>SMS charges may apply</Text>
              </View>

              {/* Footer Disclaimer */}
              <Text style={styles.ceirDisclaimer}>
                Results appear on the government website or in Messages. This app
                does not verify or save the result. For dual-SIM phones, check
                both IMEIs.
              </Text>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={!!activeModal}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <TouchableOpacity
          style={styles.backdropTouch}
          activeOpacity={1}
          onPress={handleClose}
        />
        <View style={styles.sheet}>
          <View style={styles.grabberRow}>
            <View style={styles.grabber} />
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetScroll}
          >
            {renderContent()}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  backdropTouch: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm + 2,
    paddingBottom: 28,
    maxHeight: '82%',
    borderTopWidth: 1,
    borderColor: '#E2E8F0',
    ...SHADOWS.card,
  },
  grabberRow: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    position: 'relative',
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  closeBtn: {
    position: 'absolute',
    right: 0,
    top: 0,
    padding: 4,
  },
  sheetScroll: {
    paddingTop: 6,
    paddingBottom: 12,
  },
  sectionGap: {
    gap: SPACING.md,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  linkAction: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
  itemBox: {
    padding: SPACING.md + 2,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 5,
  },
  itemBoxUnread: {
    borderColor: COLORS.blueBorder,
    backgroundColor: COLORS.blueSoft,
  },
  itemRowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  itemRole: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.blue,
  },
  itemBody: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  itemTime: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  msgCountPill: {
    backgroundColor: COLORS.purple,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  msgCountText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    borderRadius: RADII.md,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6E1F5',
  },
  selectChipActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  selectChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  selectChipTextActive: {
    color: '#FFFFFF',
  },
  textInput: {
    height: 46,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D8E2F4',
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1E9F6',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  quickPickLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  productBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#E6F7F1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  productBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  priceBig: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  offerPillBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#EBF2FF',
  },
  offerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.blue,
  },
  qtyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#EEF3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.blue,
  },
  inlineAddBtn: {
    marginTop: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#E6F7F1',
  },
  inlineAddText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  ceirBlurBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  ceirCenterWrap: {
    width: '100%',
  },
  ceirCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    ...SHADOWS.card,
  },
  ceirHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ceirTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  ceirCloseCircle: {
    width: 34,
    height: 34,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ceirBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
  },
  ceirBannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  ceirBannerSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  ceirImeiGroup: {
    gap: 4,
  },
  ceirLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  ceirSubLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  ceirInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ceirInput: {
    flex: 1,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  ceirQrBtn: {
    width: 46,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ceirMethodCard: {
    padding: 14,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  ceirMethodTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  ceirMethodDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  ceirMethodBtn: {
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  ceirMethodBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.blue,
  },
  ceirMethodNote: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  ceirDisclaimer: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
    paddingHorizontal: 2,
  },
});
