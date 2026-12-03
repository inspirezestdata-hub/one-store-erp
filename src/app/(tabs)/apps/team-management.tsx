import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AppScreen } from '../../../components/AppScreen';
import { PageHeader } from '../../../components/PageHeader';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { SegmentedControl } from '../../../components/SegmentedControl';
import { SearchField } from '../../../components/SearchField';
import { AppInput, AppSelectTrigger } from '../../../components/AppInput';
import { AppButton } from '../../../components/AppButton';
import { OptionSheet } from '../../../components/OptionSheet';
import { StatusBadge } from '../../../components/StatusBadge';
import { FeatureGuard } from '../../../components/FeatureGuard';
import { BranchManagerSection } from '../../../components/BranchManagerSection';
import {
  ALL_FEATURE_KEYS,
  FEATURE_DEFINITIONS,
  FeatureKey,
  getPrimaryRoleLabel,
  StaffSubRole,
} from '../../../constants/permissions';
import {
  formatFirebaseAuthError,
  StaffProfile,
  useAuth,
} from '../../../context/AuthContext';
import { useAppState } from '../../../state/AppContext';
import { useTheme, useThemedStyles } from '../../../context/ThemeContext';
import { RADII, SPACING, ThemeColors, ThemeTypography } from '../../../theme/tokens';

type ManagementTab = 'users' | 'create' | 'roles' | 'branches';

function slugifyRoleId(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `role-${Date.now()}`;
}

function toggleIdInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

function countCombinedFeatures(roles: StaffSubRole[]): number {
  const keys = new Set<FeatureKey>();
  roles.forEach((role) => role.features.forEach((f) => keys.add(f)));
  return keys.size;
}

export default function TeamManagementScreen() {
  const { colors: COLORS, typography: TYPOGRAPHY } = useTheme();
  const styles = useThemedStyles(createStyles);
  const {
    user,
    allUsers,
    subRoles,
    branches,
    createManagedUser,
    updateManagedUser,
    upsertSubRole,
    deleteSubRole,
  } = useAuth();
  const { showToast } = useAppState();

  const [tab, setTab] = useState<ManagementTab>('users');
  const [userSearch, setUserSearch] = useState('');

  // Create User Form State
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newRole, setNewRole] = useState<'admin' | 'staff'>('staff');
  const [newSubRoleIds, setNewSubRoleIds] = useState<string[]>([
    subRoles[0]?.id ?? 'sales',
  ]);
  const [newBranchId, setNewBranchId] = useState<string>(branches[0]?.id ?? '');
  const [showCreateBranchSheet, setShowCreateBranchSheet] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);

  // Edit User Sheet State
  const [editingUser, setEditingUser] = useState<StaffProfile | null>(null);
  const [editRole, setEditRole] = useState<'admin' | 'staff'>('staff');
  const [editSubRoleIds, setEditSubRoleIds] = useState<string[]>(['sales']);
  const [editBranchId, setEditBranchId] = useState<string>(branches[0]?.id ?? '');
  const [editActive, setEditActive] = useState(true);
  const [useCustomFeatures, setUseCustomFeatures] = useState(false);
  const [editCustomFeatures, setEditCustomFeatures] = useState<FeatureKey[]>(
    []
  );
  const [savingUser, setSavingUser] = useState(false);

  // Sub-Role Editor Sheet State
  const [editingSubRole, setEditingSubRole] = useState<StaffSubRole | null>(
    null
  );
  const [isNewSubRole, setIsNewSubRole] = useState(false);
  const [roleNameInput, setRoleNameInput] = useState('');
  const [roleDescInput, setRoleDescInput] = useState('');
  const [roleFeaturesInput, setRoleFeaturesInput] = useState<FeatureKey[]>([]);
  const [savingRole, setSavingRole] = useState(false);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return allUsers;
    return allUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.branchName.toLowerCase().includes(q) ||
        (u.subRoleNames?.join(' ') ?? u.subRoleName ?? '')
          .toLowerCase()
          .includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [allUsers, userSearch]);

  const counts = useMemo(() => {
    const admins = allUsers.filter((u) => u.role === 'admin').length;
    const staff = allUsers.filter((u) => u.role === 'staff').length;
    const active = allUsers.filter((u) => u.active).length;
    return { total: allUsers.length, admins, staff, active };
  }, [allUsers]);

  const selectedCreateSubRoles = useMemo(
    () => subRoles.filter((r) => newSubRoleIds.includes(r.id)),
    [subRoles, newSubRoleIds]
  );

  const selectedEditSubRoles = useMemo(
    () => subRoles.filter((r) => editSubRoleIds.includes(r.id)),
    [subRoles, editSubRoleIds]
  );

  const selectedNewBranch = useMemo(
    () => branches.find((b) => b.id === newBranchId) ?? branches[0],
    [branches, newBranchId]
  );

  const handleCreateUser = async () => {
    if (!newName.trim() || !newEmail.trim()) {
      showToast('Enter full name and email address.', 'warning');
      return;
    }
    if (newPassword.length < 6) {
      showToast('Temporary password must be at least 6 characters.', 'warning');
      return;
    }
    if (newRole === 'staff' && selectedCreateSubRoles.length === 0) {
      showToast('Select at least one sub-role for Staff.', 'warning');
      return;
    }
    setCreatingUser(true);
    try {
      const assignedIds = selectedCreateSubRoles.map((r) => r.id);
      const assignedLabel = selectedCreateSubRoles.map((r) => r.name).join(' · ');
      await createManagedUser({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        subRoleIds: newRole === 'staff' ? assignedIds : undefined,
        branchId: selectedNewBranch?.id,
        branchName: selectedNewBranch?.name ?? 'One Store · Kottarakkara',
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      showToast(
        `${newName.trim()} (${newRole === 'admin' ? 'Admin' : assignedLabel || 'Staff'}) created.`,
        'success'
      );
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewSubRoleIds([subRoles[0]?.id ?? 'sales']);
      setTab('users');
    } catch (err) {
      showToast(formatFirebaseAuthError(err), 'error');
    } finally {
      setCreatingUser(false);
    }
  };

  const openEditUser = (target: StaffProfile) => {
    if (target.uid === user?.uid || target.role === 'super_admin') {
      showToast('Super Admin (Owner) has full access to all modules.', 'info');
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    setEditingUser(target);
    setEditRole(target.role === 'admin' ? 'admin' : 'staff');
    const initialIds =
      target.subRoleIds && target.subRoleIds.length > 0
        ? target.subRoleIds
        : target.subRoleId
          ? [target.subRoleId]
          : [subRoles[0]?.id ?? 'sales'];
    setEditSubRoleIds(initialIds);
    setEditBranchId(
      target.branchId ??
        branches.find((b) => b.name === target.branchName)?.id ??
        branches[0]?.id ??
        ''
    );
    setEditActive(target.active);
    const hasCustom = Array.isArray(target.customFeatures);
    setUseCustomFeatures(hasCustom);
    setEditCustomFeatures(
      hasCustom ? target.customFeatures ?? [] : [...ALL_FEATURE_KEYS]
    );
  };

  const handleSaveUserEdit = async () => {
    if (!editingUser) return;
    if (editRole === 'staff' && selectedEditSubRoles.length === 0) {
      showToast('Select at least one sub-role for Staff.', 'warning');
      return;
    }
    setSavingUser(true);
    try {
      const chosenEditBranch = branches.find((b) => b.id === editBranchId);
      await updateManagedUser(editingUser.uid, {
        role: editRole,
        subRoleIds: editRole === 'staff' ? editSubRoleIds : undefined,
        branchId: chosenEditBranch?.id ?? editBranchId,
        branchName: chosenEditBranch?.name ?? editingUser.branchName,
        active: editActive,
        customFeatures: useCustomFeatures ? editCustomFeatures : null,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      showToast(`${editingUser.name} updated.`, 'success');
      setEditingUser(null);
    } catch (err) {
      showToast(formatFirebaseAuthError(err), 'error');
    } finally {
      setSavingUser(false);
    }
  };

  const openSubRoleEditor = (roleItem?: StaffSubRole) => {
    Haptics.selectionAsync().catch(() => {});
    if (roleItem) {
      setIsNewSubRole(false);
      setEditingSubRole(roleItem);
      setRoleNameInput(roleItem.name);
      setRoleDescInput(roleItem.description);
      setRoleFeaturesInput([...roleItem.features]);
    } else {
      setIsNewSubRole(true);
      setEditingSubRole({
        id: '',
        name: '',
        description: '',
        features: ['assisted_billing', 'attendance'],
      });
      setRoleNameInput('');
      setRoleDescInput('');
      setRoleFeaturesInput(['assisted_billing', 'attendance']);
    }
  };

  const toggleSubRoleFeature = (key: FeatureKey) => {
    setRoleFeaturesInput((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleEditCustomFeature = (key: FeatureKey) => {
    setEditCustomFeatures((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSaveSubRole = async () => {
    if (!editingSubRole || !roleNameInput.trim()) {
      showToast('Enter a sub-role name (e.g. Cashier).', 'warning');
      return;
    }
    const id = isNewSubRole
      ? slugifyRoleId(roleNameInput)
      : editingSubRole.id;

    setSavingRole(true);
    try {
      await upsertSubRole({
        id,
        name: roleNameInput.trim(),
        description: roleDescInput.trim() || 'Custom staff role',
        features: roleFeaturesInput,
        isDefault: editingSubRole.isDefault,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      showToast(`Sub-role "${roleNameInput.trim()}" saved.`, 'success');
      setEditingSubRole(null);
    } catch (err) {
      showToast(formatFirebaseAuthError(err), 'error');
    } finally {
      setSavingRole(false);
    }
  };

  const handleDeleteSubRole = async () => {
    if (!editingSubRole || isNewSubRole || editingSubRole.isDefault) return;
    setSavingRole(true);
    try {
      await deleteSubRole(editingSubRole.id);
      showToast(`Deleted sub-role "${editingSubRole.name}".`, 'info');
      setEditingSubRole(null);
    } catch (err) {
      showToast(formatFirebaseAuthError(err), 'error');
    } finally {
      setSavingRole(false);
    }
  };

  const renderSubRoleMultiPicker = (
    selectedIds: string[],
    onToggle: (id: string) => void,
    label: string
  ) => {
    const matched = subRoles.filter((sr) => selectedIds.includes(sr.id));
    const combinedCount = countCombinedFeatures(matched);
    return (
      <View style={styles.fieldGap}>
        <View style={styles.quickSelectRow}>
          <Text style={styles.fieldCaption}>{label} *</Text>
          <Text style={styles.subRoleSummaryMeta}>
            {matched.length} selected · {combinedCount} features
          </Text>
        </View>
        <View style={styles.subRoleChipsWrap}>
          {subRoles.map((sr) => {
            const active = selectedIds.includes(sr.id);
            return (
              <TouchableOpacity
                key={sr.id}
                activeOpacity={0.82}
                style={[
                  styles.subRoleChip,
                  styles.subRoleChipRow,
                  active && styles.subRoleChipActive,
                ]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onToggle(sr.id);
                }}
              >
                <Ionicons
                  name={active ? 'checkmark-circle' : 'add-circle-outline'}
                  size={15}
                  color={active ? '#FFFFFF' : COLORS.textMuted}
                />
                <Text
                  style={[
                    styles.subRoleChipText,
                    active && { color: '#FFFFFF' },
                  ]}
                >
                  {sr.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <FeatureGuard requireSuperAdmin title="Team & Roles">
      <AppScreen>
        <PageHeader
          title="Team & Roles"
          subtitle="Owner console · Admins, Staff & feature permissions"
        />

        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { key: 'users', label: `Users (${counts.total})` },
            { key: 'create', label: 'Create' },
            { key: 'roles', label: 'Sub-Roles' },
            { key: 'branches', label: 'Branches' },
          ]}
          style={styles.segmentGap}
        />

        {tab === 'users' && (
          <>
            <View style={styles.kpiRow}>
              <View style={styles.kpiTile}>
                <Text style={[styles.kpiVal, TYPOGRAPHY.tabular]}>
                  {counts.admins}
                </Text>
                <Text style={styles.kpiLabel}>Admins</Text>
              </View>
              <View style={styles.kpiTile}>
                <Text style={[styles.kpiVal, TYPOGRAPHY.tabular]}>
                  {counts.staff}
                </Text>
                <Text style={styles.kpiLabel}>Staff</Text>
              </View>
              <View style={styles.kpiTile}>
                <Text
                  style={[
                    styles.kpiVal,
                    TYPOGRAPHY.tabular,
                    { color: COLORS.emerald },
                  ]}
                >
                  {counts.active}
                </Text>
                <Text style={styles.kpiLabel}>Active</Text>
              </View>
            </View>

            <SearchField
              value={userSearch}
              onChangeText={setUserSearch}
              placeholder="Search name, email, branch, or sub-role..."
              style={styles.searchGap}
            />

            {filteredUsers.map((item) => {
              const isOwner = item.role === 'super_admin';
              const roleTone = isOwner
                ? 'purple'
                : item.role === 'admin'
                  ? 'info'
                  : 'success';

              return (
                <SurfaceCard key={item.uid} style={styles.userCard} noPadding>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.userRow}
                    onPress={() => openEditUser(item)}
                  >
                    <View
                      style={[
                        styles.avatarCircle,
                        {
                          backgroundColor: isOwner
                            ? COLORS.purpleSoft
                            : item.role === 'admin'
                              ? COLORS.blueSoft
                              : COLORS.emeraldSoft,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarLetter,
                          {
                            color: isOwner
                              ? COLORS.purple
                              : item.role === 'admin'
                                ? COLORS.blue
                                : COLORS.emerald,
                          },
                        ]}
                      >
                        {item.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.userInfo}>
                      <View style={styles.userTopLine}>
                        <Text style={styles.userName}>{item.name}</Text>
                        {!item.active && (
                          <StatusBadge label="Disabled" tone="danger" />
                        )}
                      </View>
                      <Text style={styles.userEmail}>{item.email}</Text>
                      <View style={styles.badgesRow}>
                        <StatusBadge
                          label={getPrimaryRoleLabel(item.role)}
                          tone={roleTone}
                        />
                        {item.role === 'staff' &&
                          (item.subRoleNames?.length
                            ? item.subRoleNames
                            : item.subRoleName
                              ? [item.subRoleName]
                              : []
                          ).map((roleLabel) => (
                            <StatusBadge
                              key={roleLabel}
                              label={roleLabel}
                              tone="neutral"
                            />
                          ))}
                        {Array.isArray(item.customFeatures) && (
                          <StatusBadge label="Custom access" tone="warning" />
                        )}
                      </View>
                      <Text style={styles.branchCaption}>
                        Branch: {item.branchName}
                      </Text>
                    </View>

                    {!isOwner && (
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={COLORS.textMuted}
                      />
                    )}
                  </TouchableOpacity>
                </SurfaceCard>
              );
            })}
          </>
        )}

        {tab === 'create' && (
          <SurfaceCard style={styles.formCard}>
            <Text style={styles.sectionHeading}>Add Admin or Staff User</Text>
            <Text style={styles.sectionSub}>
              Provisions login credentials and Firestore permissions while
              keeping your Owner session signed in.
            </Text>

            <AppInput
              label="Full Name"
              required
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g. Sneha Nair"
              leftIcon="person-outline"
              containerStyle={styles.fieldGap}
            />

            <AppInput
              label="Work Email"
              required
              value={newEmail}
              onChangeText={setNewEmail}
              placeholder="sneha@onestore.in"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              leftIcon="mail-outline"
              containerStyle={styles.fieldGap}
            />

            <AppInput
              label="Temporary Password"
              required
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Minimum 6 characters"
              secureTextEntry={!showNewPassword}
              autoCapitalize="none"
              leftIcon="lock-closed-outline"
              rightSlot={
                <TouchableOpacity
                  onPress={() => setShowNewPassword((v) => !v)}
                >
                  <Ionicons
                    name={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              }
              containerStyle={styles.fieldGap}
            />

            <Text style={styles.fieldCaption}>Account Role *</Text>
            <View style={styles.rolePickRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.rolePickCard,
                  newRole === 'staff' && styles.rolePickActive,
                ]}
                onPress={() => setNewRole('staff')}
              >
                <Text
                  style={[
                    styles.rolePickTitle,
                    newRole === 'staff' && { color: COLORS.blue },
                  ]}
                >
                  Staff
                </Text>
                <Text style={styles.rolePickSub}>
                  Controlled by sub-role features
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.rolePickCard,
                  newRole === 'admin' && styles.rolePickActive,
                ]}
                onPress={() => setNewRole('admin')}
              >
                <Text
                  style={[
                    styles.rolePickTitle,
                    newRole === 'admin' && { color: COLORS.blue },
                  ]}
                >
                  Admin
                </Text>
                <Text style={styles.rolePickSub}>
                  Branch manager & approvals
                </Text>
              </TouchableOpacity>
            </View>

            {newRole === 'staff' &&
              renderSubRoleMultiPicker(
                newSubRoleIds,
                (id) => setNewSubRoleIds((prev) => toggleIdInList(prev, id)),
                'Staff Sub-Roles'
              )}

            <AppSelectTrigger
              label="Assigned Store Branch"
              required
              value={selectedNewBranch?.name ?? 'Select branch'}
              onPress={() => setShowCreateBranchSheet(true)}
              containerStyle={styles.fieldGap}
            />

            <AppButton
              title={creatingUser ? 'Creating User...' : 'Create User'}
              variant="success"
              icon="person-add-outline"
              onPress={handleCreateUser}
              disabled={creatingUser}
              fullWidth
            />
          </SurfaceCard>
        )}

        {tab === 'roles' && (
          <>
            <AppButton
              title="Create Staff Sub-Role"
              icon="add-circle-outline"
              onPress={() => openSubRoleEditor()}
              fullWidth
              style={styles.newRoleBtn}
            />

            {subRoles.map((sr) => (
              <SurfaceCard key={sr.id} style={styles.roleCard} noPadding>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.roleCardInner}
                  onPress={() => openSubRoleEditor(sr)}
                >
                  <View style={styles.roleCardHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.roleCardTitle}>{sr.name}</Text>
                      <Text style={styles.roleCardDesc}>{sr.description}</Text>
                    </View>
                    <StatusBadge
                      label={`${sr.features.length} / ${ALL_FEATURE_KEYS.length}`}
                      tone="info"
                    />
                  </View>

                  <View style={styles.featurePillsWrap}>
                    {sr.features.map((fKey) => {
                      const def = FEATURE_DEFINITIONS.find(
                        (d) => d.key === fKey
                      );
                      return (
                        <View key={fKey} style={styles.featureMiniPill}>
                          <Text style={styles.featureMiniText}>
                            {def?.label ?? fKey}
                          </Text>
                        </View>
                      );
                    })}
                    {sr.features.length === 0 && (
                      <Text style={styles.noFeaturesText}>
                        No features enabled — tap to configure
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              </SurfaceCard>
            ))}
          </>
        )}

        {tab === 'branches' && <BranchManagerSection />}

        {/* Branch Picker for Create User */}
        <OptionSheet
          visible={showCreateBranchSheet}
          title="Assigned Store Branch"
          options={branches.map((b) => ({ value: b.id, label: b.name }))}
          selectedValue={selectedNewBranch?.id}
          onSelect={(id) => {
            setNewBranchId(id);
            setShowCreateBranchSheet(false);
          }}
          onClose={() => setShowCreateBranchSheet(false)}
        />

        {/* Control Admin / Staff User Sheet */}
        <OptionSheet
          visible={editingUser !== null}
          title={editingUser?.name ?? 'Edit User'}
          subtitle={editingUser?.email}
          onClose={() => setEditingUser(null)}
          footer={
            <AppButton
              title={savingUser ? 'Saving...' : 'Save Changes'}
              onPress={handleSaveUserEdit}
              disabled={savingUser}
              fullWidth
            />
          }
        >
          {editingUser && (
            <View style={styles.sheetGap}>
              <View style={styles.switchBox}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>Account Active</Text>
                  <Text style={styles.switchSub}>
                    Disable to revoke login & database access immediately
                  </Text>
                </View>
                <Switch
                  value={editActive}
                  onValueChange={setEditActive}
                  trackColor={{ true: COLORS.emerald, false: COLORS.switchTrackOff }}
                />
              </View>

              <Text style={styles.fieldCaption}>Role</Text>
              <View style={styles.rolePickRow}>
                {(['staff', 'admin'] as const).map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[
                      styles.rolePickCard,
                      editRole === r && styles.rolePickActive,
                    ]}
                    onPress={() => setEditRole(r)}
                  >
                    <Text
                      style={[
                        styles.rolePickTitle,
                        editRole === r && { color: COLORS.blue },
                      ]}
                    >
                      {r === 'admin' ? 'Admin (Manager)' : 'Staff'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {editRole === 'staff' &&
                renderSubRoleMultiPicker(
                  editSubRoleIds,
                  (id) => setEditSubRoleIds((prev) => toggleIdInList(prev, id)),
                  'Assigned Sub-Roles'
                )}

              <Text style={styles.fieldCaption}>Assigned Branch</Text>
              <View style={styles.subRoleChipsWrap}>
                {branches.map((b) => {
                  const active = editBranchId === b.id;
                  return (
                    <TouchableOpacity
                      key={b.id}
                      style={[
                        styles.subRoleChip,
                        active && styles.subRoleChipActive,
                      ]}
                      onPress={() => setEditBranchId(b.id)}
                    >
                      <Text
                        style={[
                          styles.subRoleChipText,
                          active && { color: '#FFFFFF' },
                        ]}
                      >
                        {b.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.switchBox}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>
                    Custom Feature Override
                  </Text>
                  <Text style={styles.switchSub}>
                    Override default Admin or Sub-Role features for this user
                  </Text>
                </View>
                <Switch
                  value={useCustomFeatures}
                  onValueChange={setUseCustomFeatures}
                  trackColor={{ true: COLORS.blue, false: COLORS.switchTrackOff }}
                />
              </View>

              {useCustomFeatures &&
                FEATURE_DEFINITIONS.map((f) => {
                  const enabled = editCustomFeatures.includes(f.key);
                  return (
                    <View key={f.key} style={styles.featureSwitchRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.featureName}>{f.label}</Text>
                        <Text style={styles.featureGroup}>{f.group}</Text>
                      </View>
                      <Switch
                        value={enabled}
                        onValueChange={() => toggleEditCustomFeature(f.key)}
                        trackColor={{ true: COLORS.blue, false: COLORS.switchTrackOff }}
                      />
                    </View>
                  );
                })}
            </View>
          )}
        </OptionSheet>

        {/* Sub-Role Feature Permissions Editor Sheet */}
        <OptionSheet
          visible={editingSubRole !== null}
          title={isNewSubRole ? 'New Staff Sub-Role' : `Edit ${editingSubRole?.name ?? 'Sub-Role'}`}
          subtitle="Select which store features this sub-role can access"
          onClose={() => setEditingSubRole(null)}
          footer={
            <View style={styles.sheetFooterBtns}>
              {!isNewSubRole && !editingSubRole?.isDefault && (
                <AppButton
                  title="Delete"
                  variant="danger"
                  onPress={handleDeleteSubRole}
                  disabled={savingRole}
                  style={styles.footerBtnHalf}
                />
              )}
              <AppButton
                title={savingRole ? 'Saving...' : 'Save Sub-Role'}
                onPress={handleSaveSubRole}
                disabled={savingRole}
                style={styles.footerBtnMain}
              />
            </View>
          }
        >
          <View style={styles.sheetGap}>
            <AppInput
              label="Sub-Role Name"
              required
              value={roleNameInput}
              onChangeText={setRoleNameInput}
              placeholder="e.g. Cashier, Sales Lead, Inventory"
            />
            <AppInput
              label="Description"
              value={roleDescInput}
              onChangeText={setRoleDescInput}
              placeholder="Short description of responsibilities"
            />

            <View style={styles.quickSelectRow}>
              <Text style={styles.fieldCaption}>
                Enabled Features ({roleFeaturesInput.length}/
                {ALL_FEATURE_KEYS.length})
              </Text>
              <View style={styles.quickSelectBtns}>
                <TouchableOpacity
                  onPress={() => setRoleFeaturesInput([...ALL_FEATURE_KEYS])}
                >
                  <Text style={styles.linkText}>All</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setRoleFeaturesInput([])}>
                  <Text style={styles.linkTextMuted}>None</Text>
                </TouchableOpacity>
              </View>
            </View>

            {FEATURE_DEFINITIONS.map((feat) => {
              const checked = roleFeaturesInput.includes(feat.key);
              return (
                <View key={feat.key} style={styles.featureSwitchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.featureName}>{feat.label}</Text>
                    <Text style={styles.featureDesc}>{feat.description}</Text>
                  </View>
                  <Switch
                    value={checked}
                    onValueChange={() => toggleSubRoleFeature(feat.key)}
                    trackColor={{ true: COLORS.blue, false: COLORS.switchTrackOff }}
                  />
                </View>
              );
            })}
          </View>
        </OptionSheet>
      </AppScreen>
    </FeatureGuard>
  );
}

const createStyles = (COLORS: ThemeColors, TYPOGRAPHY: ThemeTypography) =>
  StyleSheet.create({
  segmentGap: {
    marginBottom: SPACING.md,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  kpiTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  kpiVal: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  kpiLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  searchGap: {
    marginBottom: SPACING.md,
  },
  userCard: {
    marginBottom: SPACING.sm + 2,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: SPACING.md,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 17,
    fontWeight: '800',
  },
  userInfo: {
    flex: 1,
    gap: 3,
  },
  userTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  userName: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  userEmail: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 3,
  },
  branchCaption: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  formCard: {
    marginBottom: SPACING.lg,
  },
  sectionHeading: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
  },
  sectionSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 3,
    marginBottom: SPACING.md,
    lineHeight: 18,
  },
  fieldGap: {
    marginBottom: SPACING.md,
  },
  fieldCaption: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs + 2,
  },
  rolePickRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  rolePickCard: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rolePickActive: {
    backgroundColor: COLORS.blueSoft,
    borderColor: COLORS.blue,
  },
  rolePickTitle: {
    ...TYPOGRAPHY.label,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  rolePickSub: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  newRoleBtn: {
    marginBottom: SPACING.md,
  },
  roleCard: {
    marginBottom: SPACING.md,
  },
  roleCardInner: {
    padding: SPACING.md + 2,
    gap: SPACING.sm + 2,
  },
  roleCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  roleCardTitle: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  roleCardDesc: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  featurePillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  featureMiniPill: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  featureMiniText: {
    ...TYPOGRAPHY.micro,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  noFeaturesText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.redText,
  },
  sheetGap: {
    gap: SPACING.md,
  },
  switchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  switchTitle: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  switchSub: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  subRoleChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs + 2,
    marginBottom: SPACING.xs,
  },
  subRoleSummaryMeta: {
    ...TYPOGRAPHY.micro,
    color: COLORS.blue,
    fontWeight: '700',
  },
  subRoleChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subRoleChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  subRoleChipActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  subRoleChipText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  quickSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickSelectBtns: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  linkText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.blue,
  },
  linkTextMuted: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  featureSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  featureName: {
    ...TYPOGRAPHY.label,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  featureDesc: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  featureGroup: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
  },
  sheetFooterBtns: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  footerBtnHalf: {
    flex: 0.45,
  },
  footerBtnMain: {
    flex: 1,
  },
});
