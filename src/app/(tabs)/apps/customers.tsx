import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { SearchField } from '../../../components/SearchField';
import { AppButton } from '../../../components/AppButton';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

export default function CustomerDirectoryScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { customerProfiles } = useAppState();
  const [query, setQuery] = useState('');
  const [lookupHint, setLookupHint] = useState<string | null>(null);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customerProfiles;
    return customerProfiles.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        (c.imeiList ?? []).some((imei) => imei.toLowerCase().includes(q))
    );
  }, [customerProfiles, query]);

  const handleFindCustomer = () => {
    Haptics.selectionAsync().catch(() => {});
    const q = query.trim();
    if (!q) {
      setLookupHint('Enter a mobile number, IMEI, or customer name to search.');
      return;
    }
    if (filteredCustomers.length === 1) {
      setLookupHint(null);
      router.push({
        pathname: '/apps/customer-360',
        params: { id: filteredCustomers[0].id },
      });
      return;
    }
    if (filteredCustomers.length === 0) {
      setLookupHint(`No matching customer for "${q}". Tap + New Customer to create one.`);
      return;
    }
    setLookupHint(`${filteredCustomers.length} customers matched "${q}". Select one below.`);
  };

  return (
    <AppScreen>
      <PageHeader
        title="Customer 360"
        subtitle="One customer. Complete history."
      />

      <SearchField
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          if (lookupHint) setLookupHint(null);
        }}
        placeholder="Mobile number / IMEI · or search name"
        onSubmitEditing={handleFindCustomer}
        style={styles.searchField}
      />

      <AppButton
        title="Find Customer / Phone History"
        icon="search"
        onPress={handleFindCustomer}
        fullWidth
        style={styles.primaryCta}
      />

      {lookupHint && (
        <View style={styles.lookupHintWrap}>
          <Ionicons name="information-circle" size={16} color={COLORS.blue} />
          <Text style={styles.lookupHint}>{lookupHint}</Text>
        </View>
      )}

      <View style={styles.toolbarRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.newCustomerChip}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            router.push({
              pathname: '/apps/add-customer',
              params:
                query.replace(/\D/g, '').length >= 6
                  ? { prefillPhone: query.replace(/\D/g, '').slice(0, 10) }
                  : undefined,
            });
          }}
        >
          <Ionicons name="add-circle" size={17} color={COLORS.emerald} />
          <Text style={styles.newCustomerText}>New Customer</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Customers</Text>
        <Text style={[styles.countText, TYPOGRAPHY.tabular]}>
          {filteredCustomers.length}
        </Text>
      </View>

      {filteredCustomers.map((customer) => {
        const initial = customer.name.trim().charAt(0).toUpperCase() || 'C';
        return (
          <SurfaceCard key={customer.id} style={styles.customerCard} noPadding>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.customerRow}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                router.push({
                  pathname: '/apps/customer-360',
                  params: { id: customer.id },
                });
              }}
            >
              <View style={styles.avatarBox}>
                <Text style={styles.avatarLetter}>{initial}</Text>
              </View>
              <View style={styles.customerInfo}>
                <Text style={styles.customerName}>{customer.name}</Text>
                <Text style={[styles.customerMobile, TYPOGRAPHY.tabular]}>
                  {customer.mobile}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>
          </SurfaceCard>
        );
      })}

      {filteredCustomers.length === 0 && (
        <SurfaceCard style={styles.emptyCard}>
          <Ionicons name="people-outline" size={28} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No customers found</Text>
          <Text style={styles.emptySub}>
            Tap + New Customer above to register this customer.
          </Text>
        </SurfaceCard>
      )}
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  searchField: {
    marginBottom: SPACING.md,
  },
  primaryCta: {
    marginBottom: SPACING.md,
  },
  lookupHintWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
  },
  lookupHint: {
    flex: 1,
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.blue,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  newCustomerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
  },
  newCustomerText: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
  },
  countText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  customerCard: {
    marginBottom: SPACING.sm + 2,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    gap: SPACING.md,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.blue,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  customerMobile: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    gap: 6,
  },
  emptyTitle: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  emptySub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
