import React, { useMemo, useState } from 'react';
import {
  Share,
  StyleSheet,
  Text,
  TextInput,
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
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

const TENURE_OPTIONS = [3, 6, 9, 12, 18, 24];
const RATE_CHIPS = [0, 12, 14, 16];

interface AmortizationRow {
  month: number;
  emi: number;
  principalPart: number;
  interestPart: number;
  balance: number;
}

function formatInr(value: number, maxDecimals = 2): string {
  const rounded = Math.round(value * 100) / 100;
  return `₹${rounded.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  })}`;
}

export default function EmiCalculatorScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { initialPrice } = useLocalSearchParams<{ initialPrice?: string }>();
  const { saveDraft, showToast } = useAppState();

  const [priceInput, setPriceInput] = useState(
    initialPrice && Number(initialPrice) > 0 ? initialPrice : '79999'
  );
  const [downPaymentInput, setDownPaymentInput] = useState('10000');
  const [annualRateInput, setAnnualRateInput] = useState('14');
  const [tenureMonths, setTenureMonths] = useState(12);
  const [upfrontFeeInput, setUpfrontFeeInput] = useState('999');
  const [showFullChart, setShowFullChart] = useState(false);

  const calculation = useMemo(() => {
    const productPrice = Math.max(0, parseFloat(priceInput) || 0);
    const downPayment = Math.min(
      productPrice,
      Math.max(0, parseFloat(downPaymentInput) || 0)
    );
    const upfrontFee = Math.max(0, parseFloat(upfrontFeeInput) || 0);
    const annualRate = Math.max(0, parseFloat(annualRateInput) || 0);
    const principal = Math.max(0, productPrice - downPayment);
    const n = Math.max(1, tenureMonths);

    const monthlyRate = annualRate / 12 / 100;
    let monthlyEmi = 0;
    if (principal > 0) {
      if (monthlyRate === 0) {
        monthlyEmi = principal / n;
      } else {
        const factor = Math.pow(1 + monthlyRate, n);
        monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
      }
    }

    const totalRepayments = monthlyEmi * n;
    const totalInterest = Math.max(0, totalRepayments - principal);
    const overallOutlay = totalRepayments + downPayment + upfrontFee;

    const schedule: AmortizationRow[] = [];
    let balance = principal;
    for (let m = 1; m <= n; m++) {
      const interestPart = balance * monthlyRate;
      const principalPart = Math.min(balance, monthlyEmi - interestPart);
      balance = Math.max(0, balance - principalPart);
      schedule.push({
        month: m,
        emi: monthlyEmi,
        principalPart,
        interestPart,
        balance,
      });
    }

    return {
      productPrice,
      downPayment,
      upfrontFee,
      annualRate,
      principal,
      monthlyEmi,
      totalInterest,
      totalRepayments,
      overallOutlay,
      schedule,
    };
  }, [
    priceInput,
    downPaymentInput,
    annualRateInput,
    tenureMonths,
    upfrontFeeInput,
  ]);

  const firstSix = useMemo(
    () => calculation.schedule.slice(0, 6),
    [calculation.schedule]
  );

  const handleShareEstimate = async () => {
    Haptics.selectionAsync().catch(() => {});
    const summary = [
      `One Store · EMI Estimate`,
      `Monthly EMI: ${formatInr(calculation.monthlyEmi)}`,
      `Loan Principal: ${formatInr(calculation.principal)}`,
      `Tenure: ${tenureMonths} months @ ${calculation.annualRate}% p.a.`,
      `Down Payment: ${formatInr(calculation.downPayment)} · Upfront Fee: ${formatInr(calculation.upfrontFee)}`,
      `Overall Customer Outlay: ${formatInr(calculation.overallOutlay)}`,
    ].join('\n');
    try {
      await Share.share({ message: summary });
    } catch {
      // Ignore cancel
    }
  };

  const handleSaveEstimate = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    const ref = `${formatInr(calculation.monthlyEmi)}/mo · ${tenureMonths}m`;
    saveDraft('EMI Estimate', ref);
    showToast('Saved EMI estimate to Continue Draft', 'success');
  };

  return (
    <AppScreen>
      <PageHeader
        title="EMI Calculator"
        subtitle="Calculate monthly EMI, interest & repayment schedule"
      />

      {/* Parameters Card */}
      <SurfaceCard style={styles.card}>
        <View style={styles.twoColRow}>
          <View style={styles.halfCol}>
            <Text style={styles.fieldLabel}>Product Price (₹)</Text>
            <TextInput
              value={priceInput}
              onChangeText={setPriceInput}
              keyboardType="numeric"
              style={styles.input}
              placeholder="79999"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={styles.halfCol}>
            <Text style={styles.fieldLabel}>Down Payment (₹)</Text>
            <TextInput
              value={downPaymentInput}
              onChangeText={setDownPaymentInput}
              keyboardType="numeric"
              style={styles.input}
              placeholder="10000"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
        </View>

        <View style={styles.twoColRow}>
          <View style={styles.halfCol}>
            <Text style={styles.fieldLabel}>Interest Rate (% p.a.)</Text>
            <TextInput
              value={annualRateInput}
              onChangeText={setAnnualRateInput}
              keyboardType="decimal-pad"
              style={styles.input}
              placeholder="14"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={styles.halfCol}>
            <Text style={styles.fieldLabel}>Upfront Fee (₹)</Text>
            <TextInput
              value={upfrontFeeInput}
              onChangeText={setUpfrontFeeInput}
              keyboardType="numeric"
              style={styles.input}
              placeholder="999"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
        </View>

        <Text style={styles.chipsLabel}>Quick Rate</Text>
        <View style={styles.chipsWrap}>
          {RATE_CHIPS.map((rate) => {
            const active = parseFloat(annualRateInput) === rate;
            return (
              <TouchableOpacity
                key={rate}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setAnnualRateInput(String(rate));
                }}
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {rate === 0 ? '0% No-Cost' : `${rate}%`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.chipsLabel}>Tenure (Months)</Text>
        <View style={styles.chipsWrap}>
          {TENURE_OPTIONS.map((months) => {
            const active = tenureMonths === months;
            return (
              <TouchableOpacity
                key={months}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTenureMonths(months);
                }}
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {months}m
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SurfaceCard>

      {/* Monthly EMI Estimate Summary Card */}
      <SurfaceCard style={styles.card}>
        <View style={styles.estimateHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.estimateCaption}>Monthly EMI · Estimate</Text>
            <Text style={TYPOGRAPHY.heroMetric}>
              {formatInr(calculation.monthlyEmi)}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.shareBtn}
            onPress={handleShareEstimate}
            accessibilityLabel="Share estimate"
          >
            <Ionicons
              name="share-social-outline"
              size={20}
              color={COLORS.textPrimary}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.breakdownList}>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Loan Principal</Text>
            <Text style={styles.breakdownValue}>
              {formatInr(calculation.principal)}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Total Interest</Text>
            <Text style={styles.breakdownValue}>
              {formatInr(calculation.totalInterest)}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Loan Repayments</Text>
            <Text style={styles.breakdownValue}>
              {formatInr(calculation.totalRepayments)}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Down Payment</Text>
            <Text style={styles.breakdownValue}>
              {formatInr(calculation.downPayment)}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Upfront Fee</Text>
            <Text style={styles.breakdownValue}>
              {formatInr(calculation.upfrontFee)}
            </Text>
          </View>
          <View style={[styles.breakdownRow, styles.breakdownRowLast]}>
            <Text style={styles.breakdownLabelStrong}>
              Overall Customer Outlay
            </Text>
            <Text style={styles.breakdownValueStrong}>
              {formatInr(calculation.overallOutlay)}
            </Text>
          </View>
        </View>
      </SurfaceCard>

      {/* First 6 Months Schedule Card */}
      <SurfaceCard style={styles.card}>
        <Text style={styles.scheduleTitle}>
          Repayment Schedule · First {firstSix.length} Months
        </Text>

        {firstSix.map((row, idx) => (
          <View
            key={row.month}
            style={[
              styles.shortRow,
              idx === firstSix.length - 1 && styles.shortRowLast,
            ]}
          >
            <Text style={styles.monthText}>Month {row.month}</Text>
            <Text style={styles.monthSummary}>
              {formatInr(row.emi)} · Balance {formatInr(row.balance)}
            </Text>
          </View>
        ))}
      </SurfaceCard>

      <AppButton
        title="Save Estimate"
        icon="bookmark-outline"
        onPress={handleSaveEstimate}
        style={styles.saveBtn}
      />

      {/* Expandable Full Repayment Chart */}
      <SurfaceCard style={styles.card} noPadding>
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.fullChartHeader}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setShowFullChart((prev) => !prev);
          }}
        >
          <Ionicons
            name={showFullChart ? 'caret-down' : 'caret-forward'}
            size={14}
            color={COLORS.textPrimary}
          />
          <Text style={styles.fullChartTitle}>
            Full repayment chart · {tenureMonths} months
          </Text>
        </TouchableOpacity>

        {showFullChart ? (
          <View style={styles.fullChartBody}>
            {calculation.schedule.map((row, idx) => (
              <View
                key={row.month}
                style={[
                  styles.fullMonthRow,
                  idx === calculation.schedule.length - 1 &&
                    styles.shortRowLast,
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.fullMonthNum}>Month {row.month}</Text>
                  <Text style={styles.fullMonthSplit}>
                    Principal {formatInr(row.principalPart)} · Interest{' '}
                    {formatInr(row.interestPart)}
                  </Text>
                </View>
                <View style={styles.fullMonthRight}>
                  <Text style={styles.fullMonthEmi}>{formatInr(row.emi)}</Text>
                  <Text style={styles.fullMonthBal}>
                    Balance {formatInr(row.balance)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </SurfaceCard>

      <Text style={styles.disclaimer}>
        Illustrative calculator. No lender connection, eligibility check or
        finance approval.
      </Text>
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  card: {
    marginBottom: SPACING.md,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  halfCol: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 5,
  },
  input: {
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    height: 44,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  chipsLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  estimateHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  estimateCaption: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  shareBtn: {
    width: 42,
    height: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdownList: {
    borderTopWidth: 1,
    borderColor: COLORS.divider,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderColor: COLORS.divider,
  },
  breakdownRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  breakdownLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  breakdownLabelStrong: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  breakdownValueStrong: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  scheduleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  shortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderColor: COLORS.divider,
  },
  shortRowLast: {
    borderBottomWidth: 0,
  },
  monthText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  monthSummary: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  saveBtn: {
    marginBottom: SPACING.md,
  },
  fullChartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 15,
  },
  fullChartTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  fullChartBody: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
    borderTopWidth: 1,
    borderColor: COLORS.divider,
  },
  fullMonthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderColor: COLORS.divider,
    gap: SPACING.sm,
  },
  fullMonthNum: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  fullMonthSplit: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    ...TYPOGRAPHY.tabular,
  },
  fullMonthRight: {
    alignItems: 'flex-end',
  },
  fullMonthEmi: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabular,
  },
  fullMonthBal: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    ...TYPOGRAPHY.tabular,
  },
  disclaimer: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginTop: SPACING.xs,
  },
});
