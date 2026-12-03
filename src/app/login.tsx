import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../components/AppScreen';
import { SurfaceCard } from '../components/SurfaceCard';
import { SegmentedControl } from '../components/SegmentedControl';
import { AppInput, AppSelectTrigger } from '../components/AppInput';
import { AppButton } from '../components/AppButton';
import { OptionSheet } from '../components/OptionSheet';
import { StatusBadge } from '../components/StatusBadge';
import {
  formatFirebaseAuthError,
  useAuth,
} from '../context/AuthContext';
import { useAppState } from '../state/AppContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { RADII, SHADOWS, SPACING, ThemeColors, ThemeTypography } from '../theme/tokens';

type AuthMode = 'signin' | 'owner-setup';

export default function LoginScreen() {
  const { colors: COLORS, isDark, toggleTheme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const {
    signIn,
    bootstrapSuperAdmin,
    resetPassword,
    isBootstrapInitialized,
    accountNotice,
    clearAccountNotice,
    branchNames,
  } = useAuth();
  const { showToast } = useAppState();

  const canShowOwnerSetup = isBootstrapInitialized === false;
  const [mode, setMode] = useState<AuthMode>('signin');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [ownerName, setOwnerName] = useState('');
  const [branchName, setBranchName] = useState(
    branchNames[0] ?? 'One Store · Kottarakkara'
  );
  const [showBranchSheet, setShowBranchSheet] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      setErrorMsg('Enter both your work email and password.');
      return;
    }
    clearAccountNotice();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      showToast('Signed in to One Store.', 'success');
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOwnerBootstrap = async () => {
    if (!ownerName.trim()) {
      setErrorMsg('Enter the Owner full name.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Enter a valid Owner email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    clearAccountNotice();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await bootstrapSuperAdmin({
        name: ownerName,
        email,
        password,
        branchName,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      showToast('Super Admin (Owner) account created.', 'success');
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setErrorMsg('Enter your email above first to receive a reset link.');
      return;
    }
    setErrorMsg(null);
    try {
      await resetPassword(email);
      showToast('Password reset email sent.', 'success');
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    }
  };

  const effectiveMode: AuthMode = canShowOwnerSetup ? mode : 'signin';

  return (
    <AppScreen
      hideHeader
      hideTabSpacer
      contentContainerStyle={styles.scrollContainer}
    >
      <View style={styles.themeToggleRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.themePill}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            toggleTheme();
          }}
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={15}
            color={isDark ? COLORS.amber : COLORS.blue}
          />
          <Text style={styles.themePillText}>
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.brandBlock}>
        <View style={styles.brandMark}>
          <Ionicons name="storefront" size={26} color="#FFFFFF" />
        </View>
        <Text style={styles.brandTitle}>One Store</Text>
        <Text style={styles.brandSubtitle}>
          Super Admin · Branch Admin · Staff Access
        </Text>
      </View>

      {canShowOwnerSetup && (
        <SegmentedControl
          options={[
            { key: 'signin', label: 'Sign In' },
            { key: 'owner-setup', label: 'Owner Setup' },
          ]}
          value={effectiveMode}
          onChange={(next) => {
            setMode(next);
            setErrorMsg(null);
          }}
          style={styles.segmentGap}
        />
      )}

      <SurfaceCard style={styles.formCard}>
        {effectiveMode === 'owner-setup' && (
          <View style={styles.setupNotice}>
            <StatusBadge label="First-Time Setup" tone="purple" />
            <Text style={styles.setupNoticeText}>
              Create the single Super Admin (Owner) account. Once created, only
              the Owner can create Branch Admins and Staff inside the app.
            </Text>
          </View>
        )}

        {(errorMsg || accountNotice) && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={17} color={COLORS.red} />
            <Text style={styles.errorText}>{errorMsg ?? accountNotice}</Text>
          </View>
        )}

        {effectiveMode === 'owner-setup' && (
          <AppInput
            label="Owner Full Name"
            required
            value={ownerName}
            onChangeText={(t) => {
              setOwnerName(t);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="e.g. Rajesh Menon"
            leftIcon="person-outline"
            containerStyle={styles.fieldGap}
          />
        )}

        <AppInput
          label="Email"
          required
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="owner@onestore.in"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          leftIcon="mail-outline"
          containerStyle={styles.fieldGap}
        />

        <AppInput
          label="Password"
          required
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder={
            effectiveMode === 'owner-setup'
              ? 'Minimum 6 characters'
              : 'Enter password'
          }
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          leftIcon="lock-closed-outline"
          rightSlot={
            <TouchableOpacity
              onPress={() => setShowPassword((v) => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={19}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>
          }
          containerStyle={styles.fieldGap}
        />

        {effectiveMode === 'owner-setup' && (
          <AppSelectTrigger
            label="Headquarters / Main Branch"
            required
            value={branchName}
            onPress={() => setShowBranchSheet(true)}
            containerStyle={styles.fieldGap}
          />
        )}

        {effectiveMode === 'signin' && (
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.forgotRow}
            onPress={handleForgotPassword}
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </TouchableOpacity>
        )}

        <AppButton
          title={
            effectiveMode === 'signin'
              ? submitting
                ? 'Signing in...'
                : 'Sign In'
              : submitting
                ? 'Creating Owner...'
                : 'Create Super Admin (Owner)'
          }
          variant={effectiveMode === 'signin' ? 'primary' : 'success'}
          icon={
            effectiveMode === 'signin'
              ? 'log-in-outline'
              : 'shield-checkmark-outline'
          }
          onPress={
            effectiveMode === 'signin' ? handleSignIn : handleOwnerBootstrap
          }
          disabled={submitting}
          fullWidth
          style={styles.submitBtn}
        />
      </SurfaceCard>

      <Text style={styles.footerNote}>
        Accounts are provisioned by your Super Admin (Owner)
      </Text>

      <OptionSheet
        visible={showBranchSheet}
        title="Main Branch"
        options={branchNames.map((b) => ({ value: b, label: b }))}
        selectedValue={branchName}
        onSelect={(b) => {
          setBranchName(b);
          setShowBranchSheet(false);
        }}
        onClose={() => setShowBranchSheet(false)}
      />
    </AppScreen>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xxl,
  },
  themeToggleRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: SPACING.md,
  },
  themePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopColor: COLORS.glassRimTop,
  },
  themePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  brandMark: {
    width: 56,
    height: 56,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
    ...SHADOWS.soft,
  },
  brandTitle: {
    ...TYPOGRAPHY.heroMetric,
    color: COLORS.textPrimary,
  },
  brandSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  segmentGap: {
    marginBottom: SPACING.md,
  },
  formCard: {
    marginBottom: SPACING.lg,
  },
  setupNotice: {
    backgroundColor: COLORS.purpleSoft,
    borderWidth: 1,
    borderColor: COLORS.purpleBorder,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: 6,
    marginBottom: SPACING.md,
    alignItems: 'flex-start',
  },
  setupNoticeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    lineHeight: 18,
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
    fontWeight: '600',
    color: COLORS.redText,
  },
  fieldGap: {
    marginBottom: SPACING.md,
  },
  forgotRow: {
    alignSelf: 'flex-end',
    marginBottom: SPACING.md,
  },
  forgotText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.blue,
  },
  submitBtn: {
    marginTop: SPACING.xs,
  },
  footerNote: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
