import React, { ComponentRef, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurTargetView, BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { GlassChrome } from '../../../components/GlassChrome';
import { ScreenBackground } from '../../../components/ScreenBackground';
import { TopHeader } from '../../../components/TopHeader';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import {
  AddOnItem,
  CustomerRecord,
  ExchangeDevice,
  ProductItem,
  SAMPLE_ADDONS,
} from '../../../data/mockData';
import { useAuth } from '../../../context/AuthContext';
import { useAppState } from '../../../state/AppContext';
import { usePullToRefresh } from '../../../hooks/usePullToRefresh';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

interface BillingProductLine {
  product: ProductItem;
  quantity: number;
  productDiscount: number;
}

type LocalModal =
  | 'add-customer'
  | 'add-product'
  | 'add-addon'
  | 'bill-discount'
  | 'notes'
  | 'exchange'
  | 'review-details'
  | null;

export default function AssistedBillingScreen() {
  const { colors: COLORS } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const scrollBlurRef = useRef<ComponentRef<typeof View> | null>(null);
  const { controlProps } = usePullToRefresh();
  const { staffProfile } = useAuth();
  const {
    saveDraft,
    addBillingRequest,
    openModal,
    storeProducts,
    customerProfiles,
    addCustomerProfile,
  } = useAppState();

  const liveCustomers = useMemo<CustomerRecord[]>(
    () =>
      customerProfiles.map((c) => ({
        id: c.id,
        name: c.name,
        mobile: c.mobile,
        tier:
          c.confirmedSales > 0
            ? `${c.confirmedSales} confirmed bill(s)`
            : c.place || 'Store Customer',
      })),
    [customerProfiles]
  );

  const [mobileInput, setMobileInput] = useState('');
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerRecord | null>(null);
  const [newCustomerName, setNewCustomerName] = useState('');

  const [products, setProducts] = useState<BillingProductLine[]>([]);
  const [addons, setAddons] = useState<AddOnItem[]>([]);
  const [discountType, setDiscountType] = useState<'amount' | 'percent'>(
    'amount'
  );
  const [discountValue, setDiscountValue] = useState('');
  const [counterNotes, setCounterNotes] = useState('');
  const [saleNotesOpen, setSaleNotesOpen] = useState(false);
  const [saleNotes, setSaleNotes] = useState('');
  const [exchangeDevice, setExchangeDevice] = useState<ExchangeDevice | null>(
    null
  );

  const [exModel, setExModel] = useState('iPhone 13 (128 GB)');
  const [exCondition, setExCondition] = useState('Good · No cracks');
  const [exValue, setExValue] = useState('22000');

  const [localModal, setLocalModal] = useState<LocalModal>(null);
  const [productSearch, setProductSearch] = useState('');

  const handleMobileChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 10);
    setMobileInput(digits);
    const match = liveCustomers.find(
      (c) => c.mobile.replace(/\D/g, '').slice(-10) === digits
    );
    setSelectedCustomer(match ?? null);
  };

  const totalUnits = useMemo(
    () => products.reduce((sum, p) => sum + p.quantity, 0),
    [products]
  );

  const itemsGross = useMemo(() => {
    const prodSum = products.reduce(
      (sum, p) => sum + p.product.price * p.quantity,
      0
    );
    const addonSum = addons.reduce((sum, a) => sum + a.price, 0);
    return prodSum + addonSum;
  }, [products, addons]);

  const productDiscountTotal = useMemo(
    () => products.reduce((sum, p) => sum + p.productDiscount * p.quantity, 0),
    [products]
  );

  const billDiscountAmount = useMemo(() => {
    const raw = Math.max(0, Number(discountValue) || 0);
    const afterProd = Math.max(0, itemsGross - productDiscountTotal);
    if (discountType === 'percent') {
      return Math.min(
        afterProd,
        Math.round((afterProd * Math.min(100, raw)) / 100)
      );
    }
    return Math.min(afterProd, raw);
  }, [discountType, discountValue, itemsGross, productDiscountTotal]);

  const exchangeDeduction = exchangeDevice?.value ?? 0;

  const payableAmount = Math.max(
    0,
    itemsGross - productDiscountTotal - billDiscountAmount - exchangeDeduction
  );

  const estimatedIncentive = useMemo(() => {
    if (products.length === 0) return null;
    return Math.round(payableAmount * 0.012);
  }, [products.length, payableAmount]);

  const addProductLine = (product: ProductItem) => {
    Haptics.selectionAsync().catch(() => {});
    setProducts((prev) => {
      const idx = prev.findIndex((p) => p.product.id === product.id);
      if (idx >= 0) {
        return prev.map((p, i) =>
          i === idx ? { ...p, quantity: p.quantity + 1 } : p
        );
      }
      return [...prev, { product, quantity: 1, productDiscount: 0 }];
    });
  };

  const updateProductQty = (productId: string, delta: number) => {
    setProducts((prev) =>
      prev
        .map((line) =>
          line.product.id === productId
            ? { ...line, quantity: line.quantity + delta }
            : line
        )
        .filter((line) => line.quantity > 0)
    );
  };

  const handleLoadExample = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const firstCustomer = liveCustomers[0] ?? null;
    if (firstCustomer) {
      setMobileInput(firstCustomer.mobile);
      setSelectedCustomer(firstCustomer);
    }
    if (storeProducts[0]) {
      setProducts([
        { product: storeProducts[0], quantity: 1, productDiscount: 4000 },
      ]);
    }
    setAddons([SAMPLE_ADDONS[1], SAMPLE_ADDONS[2]]);
    setDiscountType('amount');
    setDiscountValue('1000');
    setExchangeDevice({
      model: 'iPhone 13 (128 GB)',
      condition: 'Good · Battery 86%',
      imei: '354810294810291',
      value: 22000,
    });
    setCounterNotes('Customer requested HDFC 24M No-Cost EMI');
  };

  const handleSaveDraft = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const ref =
      selectedCustomer?.name ??
      (mobileInput || `Draft-${Math.floor(100 + Math.random() * 899)}`);
    saveDraft('Assisted Billing', ref);
    Alert.alert('Draft Saved', 'Saved to Continue Draft on your Home screen.');
  };

  const handleSendToBilling = () => {
    if (totalUnits === 0) {
      Alert.alert(
        'Add a Product',
        'Please add 1–100 unique products before sending to the billing counter.'
      );
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const created = addBillingRequest({
      customerName: selectedCustomer?.name ?? 'Walk-in Customer',
      mobile: mobileInput || 'Not provided',
      payableAmount,
      itemsCount: totalUnits + addons.length,
    });
    Alert.alert(
      'Sent to Billing Counter',
      `Request ${created.requestNumber} for ₹${payableAmount.toLocaleString('en-IN')} is queued at the counter.`
    );
    setProducts([]);
    setAddons([]);
    setDiscountValue('');
    setExchangeDevice(null);
    setCounterNotes('');
    setSaleNotes('');
  };

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return storeProducts;
    return storeProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.imei.includes(q)
    );
  }, [productSearch, storeProducts]);

  return (
    <ScreenBackground>
      <TopHeader blurTarget={scrollBlurRef} />
      <BlurTargetView ref={scrollBlurRef} style={styles.scroll}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          alwaysBounceVertical
          overScrollMode="always"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl {...controlProps} />}
        >
        <PageHeader
          title="Assisted Billing"
          subtitle={`${staffProfile?.branchName ?? 'One Store'} · Cloud Sync`}
          rightElement={
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.scanHeaderBtn}
              onPress={() => router.push('/scan')}
            >
              <Ionicons
                name="qr-code-outline"
                size={16}
                color={COLORS.emerald}
              />
              <Text style={styles.scanHeaderText}>Scan</Text>
            </TouchableOpacity>
          }
        />

        {/* 1. Customer Card */}
        <SurfaceCard style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <View style={[styles.iconTile, { backgroundColor: COLORS.tealSoft }]}>
                <Ionicons name="people" size={16} color={COLORS.teal} />
              </View>
              <Text style={styles.cardTitle}>1. Customer</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setLocalModal('add-customer')}
            >
              <Text style={styles.greenActionLink}>
                {selectedCustomer ? 'Change' : 'Choose / Add >'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Mobile Number *</Text>
            <TextInput
              value={mobileInput}
              onChangeText={handleMobileChange}
              placeholder="Enter 10-digit customer mobile"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="phone-pad"
              maxLength={10}
              style={styles.inputField}
            />
            <View
              style={[
                styles.customerBanner,
                selectedCustomer && styles.customerBannerMatched,
              ]}
            >
              <Ionicons
                name={
                  selectedCustomer
                    ? 'checkmark-circle'
                    : 'information-circle-outline'
                }
                size={16}
                color={selectedCustomer ? COLORS.emerald : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.customerBannerText,
                  selectedCustomer && { color: COLORS.emerald, fontWeight: '700' },
                ]}
              >
                {selectedCustomer
                  ? `${selectedCustomer.name} · ${selectedCustomer.tier}`
                  : 'Enter mobile number to find or create customer'}
              </Text>
            </View>
          </View>
        </SurfaceCard>

        {/* 2. Products Card */}
        <SurfaceCard style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <View
                style={[styles.iconTile, { backgroundColor: COLORS.emeraldSoft }]}
              >
                <Ionicons name="cart" size={16} color={COLORS.emerald} />
              </View>
              <Text style={styles.cardTitle}>2. Products ({totalUnits})</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setLocalModal('add-product')}
            >
              <Text style={styles.greenActionLink}>+ Add Product</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {products.length === 0 ? (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.emptyDashedSlot}
              onPress={() => setLocalModal('add-product')}
            >
              <Ionicons
                name="add-circle-outline"
                size={20}
                color={COLORS.textMuted}
              />
              <Text style={styles.emptySlotText}>
                Scan QR or tap to search and add a product
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.linesList}>
              {products.map((line) => (
                <View key={line.product.id} style={styles.lineItemRow}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.lineTitle}>{line.product.name}</Text>
                    <Text style={styles.lineMeta}>
                      {line.product.storage} · ₹
                      {line.product.price.toLocaleString('en-IN')}
                      {line.productDiscount > 0
                        ? ` · -₹${line.productDiscount.toLocaleString('en-IN')} disc`
                        : ''}
                    </Text>
                  </View>
                  <View style={styles.qtyControl}>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => updateProductQty(line.product.id, -1)}
                    >
                      <Text style={styles.qtyBtnText}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.qtyValue}>{line.quantity}</Text>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => updateProductQty(line.product.id, 1)}
                    >
                      <Text style={styles.qtyBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}
        </SurfaceCard>

        {/* 3. Add-ons Card */}
        <SurfaceCard style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <View style={[styles.iconTile, { backgroundColor: COLORS.blueSoft }]}>
                <Ionicons name="cube" size={16} color={COLORS.blue} />
              </View>
              <Text style={styles.cardTitle}>3. Add-ons ({addons.length})</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setLocalModal('add-addon')}
            >
              <Text style={styles.greenActionLink}>+ Add-ons</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {addons.length === 0 ? (
            <Text style={styles.emptyCardHint}>
              Add a case, tempered glass, charger, or care plan if needed.
            </Text>
          ) : (
            <View style={styles.linesList}>
              {addons.map((addon, index) => (
                <View key={`${addon.id}-${index}`} style={styles.lineItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lineTitle}>{addon.name}</Text>
                    <Text style={styles.lineMeta}>
                      {addon.category} · ₹{addon.price.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      setAddons((prev) => prev.filter((_, i) => i !== index))
                    }
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={COLORS.red}
                    />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </SurfaceCard>

        {/* 4. Adjustments & Exchange */}
        <View style={styles.twoColRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.twoColItem}
            onPress={() => setLocalModal('bill-discount')}
          >
            <SurfaceCard style={styles.miniTileCard} noPadding>
              <View style={styles.miniTileInner}>
                <View
                  style={[styles.iconTile, { backgroundColor: COLORS.purpleSoft }]}
                >
                  <Ionicons name="pricetag" size={16} color={COLORS.purple} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.miniTileTitle}>Bill Discount</Text>
                  <Text style={styles.miniTileSub} numberOfLines={1}>
                    {billDiscountAmount > 0
                      ? `- ₹${billDiscountAmount.toLocaleString('en-IN')}`
                      : 'Amount or %'}
                  </Text>
                </View>
              </View>
            </SurfaceCard>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.twoColItem}
            onPress={() => setLocalModal('notes')}
          >
            <SurfaceCard style={styles.miniTileCard} noPadding>
              <View style={styles.miniTileInner}>
                <View
                  style={[styles.iconTile, { backgroundColor: COLORS.blueSoft }]}
                >
                  <Ionicons name="pencil" size={16} color={COLORS.blue} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.miniTileTitle}>Counter Notes</Text>
                  <Text style={styles.miniTileSub} numberOfLines={1}>
                    {counterNotes ? counterNotes : 'Optional note'}
                  </Text>
                </View>
              </View>
            </SurfaceCard>
          </TouchableOpacity>
        </View>

        <SurfaceCard style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <View
                style={[styles.iconTile, { backgroundColor: COLORS.indigoSoft }]}
              >
                <Ionicons
                  name="swap-horizontal"
                  size={16}
                  color={COLORS.indigo}
                />
              </View>
              <Text style={styles.cardTitle}>Exchange Trade-in</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setLocalModal('exchange')}
            >
              <Text style={styles.greenActionLink}>
                {exchangeDevice ? 'Edit phone' : '+ Add phone'}
              </Text>
            </TouchableOpacity>
          </View>

          {exchangeDevice && (
            <>
              <View style={styles.divider} />
              <View style={styles.lineItemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lineTitle}>{exchangeDevice.model}</Text>
                  <Text style={styles.lineMeta}>
                    {exchangeDevice.condition} · −₹
                    {exchangeDevice.value.toLocaleString('en-IN')}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setExchangeDevice(null)}>
                  <Ionicons
                    name="close-circle"
                    size={20}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </>
          )}
        </SurfaceCard>

        {/* 5. Bill Summary Card */}
        <SurfaceCard style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <View style={[styles.iconTile, { backgroundColor: COLORS.blue }]}>
                <Ionicons name="receipt" size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.cardTitle}>Bill Summary</Text>
            </View>
            <Text style={styles.cardRightMuted}>
              {products.length} unique unit(s)
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.summaryColumns}>
            <View style={styles.summaryLeft}>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>
                  Items ({totalUnits + addons.length})
                </Text>
                <Text style={styles.summaryVal}>
                  ₹{itemsGross.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Product disc.</Text>
                <Text style={styles.summaryVal}>
                  ₹{productDiscountTotal.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Bill / Trade-in</Text>
                <Text style={styles.summaryVal}>
                  − ₹
                  {(billDiscountAmount + exchangeDeduction).toLocaleString(
                    'en-IN'
                  )}
                </Text>
              </View>

              {totalUnits === 0 && (
                <Text style={styles.summaryWarning}>
                  Add 1–100 products to submit
                </Text>
              )}

              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.reviewLinkBtn}
                onPress={() => setLocalModal('review-details')}
              >
                <Text style={styles.reviewLinkText}>Review breakdown &gt;</Text>
              </TouchableOpacity>
            </View>

            <SurfaceCard variant="tintGreen" style={styles.payableCard} noPadding>
              <View style={styles.payableInner}>
                <Text style={styles.payableCaption}>Payable Amount</Text>
                <Text style={styles.payableValue}>
                  ₹{payableAmount.toLocaleString('en-IN')}
                </Text>
                <View style={styles.payableDivider} />
                <Text style={styles.incentiveCaption}>Est. incentive</Text>
                <Text style={styles.incentiveValue}>
                  {estimatedIncentive !== null
                    ? `₹${estimatedIncentive.toLocaleString('en-IN')}`
                    : 'Not configured'}
                </Text>
              </View>
            </SurfaceCard>
          </View>
        </SurfaceCard>

        {/* Sale Notes Accordion */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.accordionPill}
          onPress={() => setSaleNotesOpen((v) => !v)}
        >
          <Ionicons
            name={saleNotesOpen ? 'chevron-down' : 'chevron-forward'}
            size={15}
            color={COLORS.blue}
          />
          <Text style={styles.accordionText}>Sale Notes (Optional)</Text>
        </TouchableOpacity>

        {saleNotesOpen && (
          <SurfaceCard style={styles.notesExpanded}>
            <TextInput
              value={saleNotes}
              onChangeText={setSaleNotes}
              placeholder="Add delivery, IMEI sticker, or gift wrap notes..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              style={styles.notesTextArea}
            />
          </SurfaceCard>
        )}

        {/* Primary Action Bar */}
        <SurfaceCard strong style={styles.actionBarCard} noPadding>
          <View style={styles.actionBarInner}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.saveDraftBtn}
              onPress={handleSaveDraft}
            >
              <Text style={styles.saveDraftText}>Save Draft</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.sendBillingWrap, styles.sendBillingBtn]}
              onPress={handleSendToBilling}
            >
              <Ionicons name="paper-plane" size={16} color="#FFFFFF" />
              <Text style={styles.sendBillingText}>Send to Billing</Text>
            </TouchableOpacity>
          </View>
        </SurfaceCard>

        <Text style={styles.counterFootnote}>
          Cash, card, finance and split payments are completed at Billing
          Counter.
        </Text>

        {/* Secondary Utility Row */}
        <View style={styles.twoColRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.twoColItem}
            onPress={() =>
              openModal({
                type: 'tool',
                toolId: 'my-billing-requests',
                title: 'My Billing Requests',
                subtitle: 'Track requests sent to the counter',
              })
            }
          >
            <SurfaceCard style={styles.secondaryBtnCard} noPadding>
              <Text style={styles.secondaryBtnText}>My Requests</Text>
            </SurfaceCard>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.twoColItem}
            onPress={handleLoadExample}
          >
            <SurfaceCard style={styles.secondaryBtnCard} noPadding>
              <Text style={styles.secondaryBtnText}>Load Example</Text>
            </SurfaceCard>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </BlurTargetView>

      {/* Local Interactive Bottom Sheet Modal */}
      <Modal
        visible={localModal !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setLocalModal(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <BlurView
            intensity={22}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setLocalModal(null)}
          />
          <View style={styles.modalSheet}>
            <GlassChrome intensity={74} tintColor={COLORS.glassSheetBg} />
            <View style={styles.modalGrabberRow}>
              <View style={styles.modalGrabber} />
              <TouchableOpacity
                onPress={() => setLocalModal(null)}
                style={styles.modalCloseBtn}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {localModal === 'add-customer' && (
                <View style={styles.modalBody}>
                  <Text style={styles.modalHeading}>
                    Select or Add Customer
                  </Text>
                  {liveCustomers.map((cust) => (
                    <TouchableOpacity
                      key={cust.id}
                      style={styles.modalOptionCard}
                      onPress={() => {
                        setSelectedCustomer(cust);
                        setMobileInput(cust.mobile);
                        setLocalModal(null);
                      }}
                    >
                      <View>
                        <Text style={styles.modalOptionTitle}>{cust.name}</Text>
                        <Text style={styles.modalOptionSub}>
                          {cust.mobile} · {cust.tier}
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={17}
                        color={COLORS.textMuted}
                      />
                    </TouchableOpacity>
                  ))}
                  <Text style={styles.modalSubLabel}>Or add new customer:</Text>
                  <TextInput
                    value={newCustomerName}
                    onChangeText={setNewCustomerName}
                    placeholder="Customer full name"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.modalInput}
                  />
                  <TouchableOpacity
                    style={styles.modalPrimaryBtn}
                    onPress={() => {
                      if (!newCustomerName.trim()) return;
                      const cleanMobile = mobileInput.trim() || '9000000000';
                      const savedProfile = addCustomerProfile({
                        name: newCustomerName.trim(),
                        mobile: cleanMobile,
                      });
                      const created: CustomerRecord = {
                        id: savedProfile.id,
                        name: savedProfile.name,
                        mobile: savedProfile.mobile,
                        tier: 'Store Customer',
                      };
                      setSelectedCustomer(created);
                      setMobileInput(created.mobile);
                      setNewCustomerName('');
                      setLocalModal(null);
                    }}
                  >
                    <Text style={styles.modalPrimaryText}>Save Customer</Text>
                  </TouchableOpacity>
                </View>
              )}

              {localModal === 'add-product' && (
                <View style={styles.modalBody}>
                  <Text style={styles.modalHeading}>Add Product</Text>
                  <TextInput
                    value={productSearch}
                    onChangeText={setProductSearch}
                    placeholder="Search model, SKU or IMEI..."
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.modalInput}
                  />
                  {filteredProducts.map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      style={styles.modalOptionCard}
                      onPress={() => {
                        addProductLine(p);
                        setLocalModal(null);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.modalOptionTitle}>{p.name}</Text>
                        <Text style={styles.modalOptionSub}>
                          {p.storage} · {p.stockCount} in stock · ₹
                          {p.price.toLocaleString('en-IN')}
                        </Text>
                      </View>
                      <Text style={styles.greenActionLink}>+ Add</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {localModal === 'add-addon' && (
                <View style={styles.modalBody}>
                  <Text style={styles.modalHeading}>
                    Add Accessories &amp; Care
                  </Text>
                  {SAMPLE_ADDONS.map((addon) => (
                    <TouchableOpacity
                      key={addon.id}
                      style={styles.modalOptionCard}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setAddons((prev) => [...prev, addon]);
                        setLocalModal(null);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.modalOptionTitle}>{addon.name}</Text>
                        <Text style={styles.modalOptionSub}>
                          {addon.category} · ₹
                          {addon.price.toLocaleString('en-IN')}
                        </Text>
                      </View>
                      <Text style={styles.greenActionLink}>+ Add</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {localModal === 'bill-discount' && (
                <View style={styles.modalBody}>
                  <Text style={styles.modalHeading}>Bill Discount</Text>
                  <View style={styles.chipRow}>
                    {(['amount', 'percent'] as const).map((t) => (
                      <TouchableOpacity
                        key={t}
                        style={[
                          styles.chipBtn,
                          discountType === t && styles.chipBtnActive,
                        ]}
                        onPress={() => setDiscountType(t)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            discountType === t && styles.chipTextActive,
                          ]}
                        >
                          {t === 'amount'
                            ? 'Flat Amount (₹)'
                            : 'Percentage (%)'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    value={discountValue}
                    onChangeText={setDiscountValue}
                    placeholder={
                      discountType === 'amount'
                        ? 'Enter ₹ amount'
                        : 'Enter % (0-100)'
                    }
                    keyboardType="numeric"
                    style={styles.modalInput}
                  />
                  <TouchableOpacity
                    style={styles.modalPrimaryBtn}
                    onPress={() => setLocalModal(null)}
                  >
                    <Text style={styles.modalPrimaryText}>Apply Discount</Text>
                  </TouchableOpacity>
                </View>
              )}

              {localModal === 'notes' && (
                <View style={styles.modalBody}>
                  <Text style={styles.modalHeading}>Counter Notes</Text>
                  <TextInput
                    value={counterNotes}
                    onChangeText={setCounterNotes}
                    placeholder="Instructions for the billing counter..."
                    multiline
                    style={[styles.modalInput, { height: 96, paddingTop: 12 }]}
                  />
                  <TouchableOpacity
                    style={styles.modalPrimaryBtn}
                    onPress={() => setLocalModal(null)}
                  >
                    <Text style={styles.modalPrimaryText}>Save Note</Text>
                  </TouchableOpacity>
                </View>
              )}

              {localModal === 'exchange' && (
                <View style={styles.modalBody}>
                  <Text style={styles.modalHeading}>Add Exchange Phone</Text>
                  <TextInput
                    value={exModel}
                    onChangeText={setExModel}
                    placeholder="Device model"
                    style={styles.modalInput}
                  />
                  <TextInput
                    value={exCondition}
                    onChangeText={setExCondition}
                    placeholder="Condition grade"
                    style={styles.modalInput}
                  />
                  <TextInput
                    value={exValue}
                    onChangeText={setExValue}
                    placeholder="Trade-in value (₹)"
                    keyboardType="numeric"
                    style={styles.modalInput}
                  />
                  <TouchableOpacity
                    style={styles.modalPrimaryBtn}
                    onPress={() => {
                      setExchangeDevice({
                        model: exModel.trim() || 'Trade-in Phone',
                        condition: exCondition.trim() || 'Verified',
                        imei: '354810294810291',
                        value: Math.max(0, Number(exValue) || 0),
                      });
                      setLocalModal(null);
                    }}
                  >
                    <Text style={styles.modalPrimaryText}>
                      Apply Exchange Value
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {localModal === 'review-details' && (
                <View style={styles.modalBody}>
                  <Text style={styles.modalHeading}>Bill Breakdown</Text>
                  <View style={styles.modalOptionCard}>
                    <Text style={styles.modalOptionSub}>
                      Gross Items &amp; Add-ons
                    </Text>
                    <Text style={styles.modalOptionTitle}>
                      ₹{itemsGross.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <View style={styles.modalOptionCard}>
                    <Text style={styles.modalOptionSub}>Product Discount</Text>
                    <Text style={styles.modalOptionTitle}>
                      − ₹{productDiscountTotal.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <View style={styles.modalOptionCard}>
                    <Text style={styles.modalOptionSub}>Bill Discount</Text>
                    <Text style={styles.modalOptionTitle}>
                      − ₹{billDiscountAmount.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <View style={styles.modalOptionCard}>
                    <Text style={styles.modalOptionSub}>Exchange Trade-in</Text>
                    <Text style={styles.modalOptionTitle}>
                      − ₹{exchangeDeduction.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <View style={styles.modalOptionCard}>
                    <Text style={styles.modalOptionTitle}>Net Payable</Text>
                    <Text
                      style={[
                        styles.modalOptionTitle,
                        { color: COLORS.emerald },
                      ]}
                    >
                      ₹{payableAmount.toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenBackground>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 120,
    gap: SPACING.md,
  },
  scanHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.md,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
  },
  scanHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  sectionCard: {
    gap: SPACING.md,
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
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardRightMuted: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  greenActionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  fieldGroup: {
    gap: SPACING.sm,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  inputField: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: SPACING.md + 2,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  customerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.blueSoft,
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  customerBannerMatched: {
    backgroundColor: COLORS.emeraldSoft,
  },
  customerBannerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  emptyDashedSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: SPACING.lg,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.fieldBg,
  },
  emptySlotText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  emptyCardHint: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  linesList: {
    gap: SPACING.md,
  },
  lineItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  lineTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  lineMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.blue,
  },
  qtyValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    minWidth: 16,
    textAlign: 'center',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  twoColItem: {
    flex: 1,
  },
  miniTileCard: {
    borderRadius: RADII.lg,
  },
  miniTileInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md + 2,
    gap: SPACING.sm + 2,
  },
  miniTileTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  miniTileSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  summaryColumns: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'stretch',
  },
  summaryLeft: {
    flex: 1.12,
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  summaryLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  summaryLabel: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  summaryWarning: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.redText,
  },
  reviewLinkBtn: {
    marginTop: 2,
  },
  reviewLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.blue,
  },
  payableCard: {
    flex: 0.95,
    borderRadius: RADII.md,
  },
  payableInner: {
    padding: SPACING.md + 2,
    justifyContent: 'center',
    gap: 4,
  },
  payableCaption: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  payableValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.emerald,
    ...TYPOGRAPHY.tabular,
  },
  payableDivider: {
    height: 1,
    backgroundColor: COLORS.emeraldBorder,
    marginVertical: 6,
  },
  incentiveCaption: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  incentiveValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.emerald,
    ...TYPOGRAPHY.tabular,
  },
  accordionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  accordionText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.blue,
  },
  notesExpanded: {
    padding: SPACING.md,
  },
  notesTextArea: {
    minHeight: 72,
    fontSize: 14,
    color: COLORS.textPrimary,
    textAlignVertical: 'top',
  },
  actionBarCard: {
    borderRadius: RADII.lg,
  },
  actionBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm + 2,
    gap: SPACING.sm + 2,
  },
  saveDraftBtn: {
    flex: 0.75,
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveDraftText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sendBillingWrap: {
    flex: 1.25,
  },
  sendBillingBtn: {
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sendBillingText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  counterFootnote: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  secondaryBtnCard: {
    height: 46,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.glassBackdrop,
  },
  modalSheet: {
    backgroundColor: 'transparent',
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm + 2,
    paddingBottom: 28,
    maxHeight: '78%',
    borderTopWidth: 1,
    borderColor: COLORS.border,
    borderTopColor: COLORS.glassRimTop,
    overflow: 'hidden',
  },
  modalGrabberRow: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  modalGrabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderStrong,
  },
  modalCloseBtn: {
    position: 'absolute',
    right: 0,
    top: 0,
    padding: 4,
  },
  modalBody: {
    gap: SPACING.md,
    paddingTop: SPACING.sm,
  },
  modalHeading: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalSubLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalInput: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: SPACING.md + 2,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  modalOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md + 2,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalOptionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalOptionSub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalPrimaryBtn: {
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  modalPrimaryText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chipBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
  },
  chipBtnActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
});
