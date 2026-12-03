import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  createUserAuthWithoutReplacingSession,
  db,
  isFirebaseConfigured,
} from '../services/firebase';
import {
  ALL_FEATURE_KEYS,
  DEFAULT_SUB_ROLES,
  FeatureKey,
  PrimaryRole,
  StaffSubRole,
} from '../constants/permissions';
import { TRANSPORT_STORE_OPTIONS } from '../data/mockData';

export interface StaffProfile {
  uid: string;
  name: string;
  email: string;
  role: PrimaryRole;
  subRoleId?: string;
  subRoleName?: string;
  customFeatures?: FeatureKey[] | null;
  branchName: string;
  active: boolean;
}

export interface BootstrapOwnerInput {
  name: string;
  email: string;
  password: string;
  branchName: string;
}

export interface CreateManagedUserInput {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'staff';
  subRoleId?: string;
  branchName: string;
}

export interface UpdateManagedUserInput {
  name?: string;
  role?: 'admin' | 'staff';
  subRoleId?: string;
  subRoleName?: string;
  branchName?: string;
  active?: boolean;
  customFeatures?: FeatureKey[] | null;
}

interface AuthContextValue {
  user: User | null;
  staffProfile: StaffProfile | null;
  authLoading: boolean;
  accountNotice: string | null;
  clearAccountNotice: () => void;
  isBootstrapInitialized: boolean | null;
  subRoles: StaffSubRole[];
  allUsers: StaffProfile[];
  isSuperAdmin: boolean;
  isAdminOrOwner: boolean;
  hasFeature: (feature: FeatureKey) => boolean;
  signIn: (email: string, password: string) => Promise<void>;
  bootstrapSuperAdmin: (input: BootstrapOwnerInput) => Promise<void>;
  createManagedUser: (input: CreateManagedUserInput) => Promise<void>;
  updateManagedUser: (
    uid: string,
    updates: UpdateManagedUserInput
  ) => Promise<void>;
  upsertSubRole: (subRole: StaffSubRole) => Promise<void>;
  deleteSubRole: (subRoleId: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication.';
    case 'permission-denied':
      return 'Permission denied. Contact your Super Admin (Owner).';
    default:
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return 'Authentication failed. Please try again.';
  }
}

function parseUserDoc(uid: string, data: Record<string, unknown>, fallbackEmail = ''): StaffProfile {
  const role: PrimaryRole =
    data.role === 'super_admin' || data.role === 'admin' ? data.role : 'staff';
  const rawCustom = data.customFeatures;
  const customFeatures = Array.isArray(rawCustom)
    ? (rawCustom.filter((f): f is FeatureKey =>
        ALL_FEATURE_KEYS.includes(f as FeatureKey)
      ) as FeatureKey[])
    : null;

  return {
    uid,
    name: typeof data.name === 'string' && data.name.trim() ? data.name : 'Store User',
    email: typeof data.email === 'string' ? data.email : fallbackEmail,
    role,
    subRoleId: typeof data.subRoleId === 'string' ? data.subRoleId : undefined,
    subRoleName:
      typeof data.subRoleName === 'string' ? data.subRoleName : undefined,
    customFeatures,
    branchName:
      typeof data.branchName === 'string' && data.branchName
        ? data.branchName
        : TRANSPORT_STORE_OPTIONS[0],
    active: data.active !== false,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [accountNotice, setAccountNotice] = useState<string | null>(null);
  const [isBootstrapInitialized, setIsBootstrapInitialized] = useState<
    boolean | null
  >(isFirebaseConfigured ? null : false);
  const [subRoles, setSubRoles] = useState<StaffSubRole[]>(DEFAULT_SUB_ROLES);
  const [allUsers, setAllUsers] = useState<StaffProfile[]>([]);
  const bootstrappingRef = useRef(false);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let mounted = true;
    getDoc(doc(db, 'system', 'bootstrap'))
      .then((snap) => {
        if (mounted) {
          setIsBootstrapInitialized(snap.exists());
        }
      })
      .catch(() => {
        if (mounted) {
          setIsBootstrapInitialized(true);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(firebaseUser);
      if (!firebaseUser) {
        setStaffProfile(null);
        setAllUsers([]);
        setAuthLoading(false);
        return;
      }

      const fallbackName =
        firebaseUser.displayName?.trim() ||
        firebaseUser.email?.split('@')[0] ||
        'Store Staff';

      unsubProfile = onSnapshot(
        doc(db, 'users', firebaseUser.uid),
        (snap) => {
          if (snap.exists()) {
            const parsed = parseUserDoc(
              firebaseUser.uid,
              snap.data(),
              firebaseUser.email ?? ''
            );
            if (!parsed.active) {
              setAccountNotice(
                'Your account has been deactivated by the Super Admin (Owner).'
              );
              setStaffProfile(null);
              firebaseSignOut(auth).catch(() => {});
            } else {
              setStaffProfile(parsed);
            }
          } else {
            if (bootstrappingRef.current) {
              return;
            }
            setStaffProfile({
              uid: firebaseUser.uid,
              name: fallbackName,
              email: firebaseUser.email ?? '',
              role: 'staff',
              subRoleId: 'sales',
              subRoleName: 'Sales Executive',
              branchName: TRANSPORT_STORE_OPTIONS[0],
              active: true,
            });
          }
          setAuthLoading(false);
        },
        () => {
          setAuthLoading(false);
        }
      );
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubAuth();
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !user || !staffProfile) return;

    const unsubSubRoles = onSnapshot(
      collection(db, 'subRoles'),
      async (snapshot) => {
        if (snapshot.empty) {
          setSubRoles(DEFAULT_SUB_ROLES);
          if (staffProfile.role === 'super_admin') {
            try {
              const batch = writeBatch(db);
              DEFAULT_SUB_ROLES.forEach((roleItem) => {
                batch.set(doc(db, 'subRoles', roleItem.id), roleItem);
              });
              await batch.commit();
            } catch {
              // Ignore write failures if rules prevent seeding
            }
          }
          return;
        }

        const loaded: StaffSubRole[] = snapshot.docs.map((d) => {
          const data = d.data();
          const features = Array.isArray(data.features)
            ? (data.features.filter((f): f is FeatureKey =>
                ALL_FEATURE_KEYS.includes(f as FeatureKey)
              ) as FeatureKey[])
            : [];
          return {
            id: d.id,
            name: typeof data.name === 'string' ? data.name : d.id,
            description:
              typeof data.description === 'string' ? data.description : '',
            features,
            isDefault: Boolean(data.isDefault),
          };
        });
        loaded.sort((a, b) => a.name.localeCompare(b.name));
        setSubRoles(loaded);
      },
      () => {
        setSubRoles(DEFAULT_SUB_ROLES);
      }
    );

    return unsubSubRoles;
  }, [user, staffProfile]);

  useEffect(() => {
    if (
      !isFirebaseConfigured ||
      !user ||
      !staffProfile ||
      (staffProfile.role !== 'super_admin' && staffProfile.role !== 'admin')
    ) {
      return;
    }

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const list = snapshot.docs.map((d) => parseUserDoc(d.id, d.data()));
        const rank: Record<PrimaryRole, number> = {
          super_admin: 0,
          admin: 1,
          staff: 2,
        };
        list.sort(
          (a, b) => rank[a.role] - rank[b.role] || a.name.localeCompare(b.name)
        );
        setAllUsers(list);
      },
      () => {
        setAllUsers([]);
      }
    );

    return unsubUsers;
  }, [user, staffProfile]);

  const isSuperAdmin = staffProfile?.role === 'super_admin';
  const isAdminOrOwner =
    staffProfile?.role === 'super_admin' || staffProfile?.role === 'admin';

  const hasFeature = useCallback(
    (feature: FeatureKey): boolean => {
      if (!staffProfile || !staffProfile.active) return false;
      if (staffProfile.role === 'super_admin') return true;

      if (Array.isArray(staffProfile.customFeatures)) {
        return staffProfile.customFeatures.includes(feature);
      }

      if (staffProfile.role === 'admin') {
        return true;
      }

      const assignedSubRole =
        subRoles.find((r) => r.id === staffProfile.subRoleId) ??
        subRoles.find((r) => r.id === 'sales') ??
        DEFAULT_SUB_ROLES[0];

      return assignedSubRole.features.includes(feature);
    },
    [staffProfile, subRoles]
  );

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isFirebaseConfigured) {
      throw new Error('Firebase config missing in .env.local.');
    }
    setAccountNotice(null);
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const bootstrapSuperAdmin = useCallback(
    async (input: BootstrapOwnerInput) => {
      if (!isFirebaseConfigured) {
        throw new Error('Firebase config missing in .env.local.');
      }
      setAccountNotice(null);
      const cleanEmail = input.email.trim();
      const cleanName = input.name.trim();

      bootstrappingRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          input.password
        );
        await updateProfile(cred.user, { displayName: cleanName });

        const batch = writeBatch(db);
        batch.set(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          name: cleanName,
          email: cleanEmail,
          role: 'super_admin',
          branchName: input.branchName,
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'system', 'bootstrap'), {
          initialized: true,
          ownerUid: cred.user.uid,
          ownerEmail: cleanEmail,
          createdAt: serverTimestamp(),
        });
        await batch.commit();

        setStaffProfile({
          uid: cred.user.uid,
          name: cleanName,
          email: cleanEmail,
          role: 'super_admin',
          branchName: input.branchName,
          active: true,
        });
        setAuthLoading(false);
        setIsBootstrapInitialized(true);
      } finally {
        bootstrappingRef.current = false;
      }
    },
    []
  );

  const createManagedUser = useCallback(
    async (input: CreateManagedUserInput) => {
      if (!user || staffProfile?.role !== 'super_admin') {
        throw new Error('Only the Super Admin (Owner) can create users.');
      }
      const cleanName = input.name.trim();
      const cleanEmail = input.email.trim();
      const chosenSubRole =
        input.role === 'staff'
          ? subRoles.find((r) => r.id === input.subRoleId) ??
            subRoles[0] ??
            DEFAULT_SUB_ROLES[0]
          : null;

      const { uid } = await createUserAuthWithoutReplacingSession(
        cleanEmail,
        input.password,
        cleanName
      );

      await setDoc(doc(db, 'users', uid), {
        uid,
        name: cleanName,
        email: cleanEmail,
        role: input.role,
        subRoleId: chosenSubRole?.id ?? null,
        subRoleName: chosenSubRole?.name ?? null,
        branchName: input.branchName,
        active: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    },
    [user, staffProfile, subRoles]
  );

  const updateManagedUser = useCallback(
    async (uid: string, updates: UpdateManagedUserInput) => {
      if (!user || staffProfile?.role !== 'super_admin') {
        throw new Error('Only the Super Admin (Owner) can modify users.');
      }
      if (uid === user.uid && updates.active === false) {
        throw new Error('You cannot deactivate your own Owner account.');
      }
      if (uid === user.uid && updates.role) {
        throw new Error('You cannot downgrade your own Owner role.');
      }

      const payload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (updates.name !== undefined) payload.name = updates.name.trim();
      if (updates.role !== undefined) payload.role = updates.role;
      if (updates.branchName !== undefined) {
        payload.branchName = updates.branchName;
      }
      if (updates.active !== undefined) payload.active = updates.active;
      if (updates.customFeatures !== undefined) {
        payload.customFeatures = updates.customFeatures;
      }

      if (updates.role === 'admin') {
        payload.subRoleId = null;
        payload.subRoleName = null;
      } else if (updates.subRoleId !== undefined) {
        const matched = subRoles.find((r) => r.id === updates.subRoleId);
        payload.subRoleId = updates.subRoleId;
        payload.subRoleName =
          updates.subRoleName ?? matched?.name ?? updates.subRoleId;
      }

      await updateDoc(doc(db, 'users', uid), payload);
    },
    [user, staffProfile, subRoles]
  );

  const upsertSubRole = useCallback(
    async (subRole: StaffSubRole) => {
      if (staffProfile?.role !== 'super_admin') {
        throw new Error('Only the Super Admin (Owner) can manage sub-roles.');
      }
      await setDoc(doc(db, 'subRoles', subRole.id), {
        id: subRole.id,
        name: subRole.name.trim(),
        description: subRole.description.trim(),
        features: subRole.features,
        isDefault: Boolean(subRole.isDefault),
        updatedAt: serverTimestamp(),
      });
    },
    [staffProfile]
  );

  const deleteSubRole = useCallback(
    async (subRoleId: string) => {
      if (staffProfile?.role !== 'super_admin') {
        throw new Error('Only the Super Admin (Owner) can delete sub-roles.');
      }
      await deleteDoc(doc(db, 'subRoles', subRoleId));
    },
    [staffProfile]
  );

  const resetPassword = useCallback(async (email: string) => {
    if (!isFirebaseConfigured) {
      throw new Error('Firebase config missing in .env.local.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setStaffProfile(null);
    setAllUsers([]);
  }, []);

  const clearAccountNotice = useCallback(() => setAccountNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      staffProfile,
      authLoading,
      accountNotice,
      clearAccountNotice,
      isBootstrapInitialized,
      subRoles,
      allUsers,
      isSuperAdmin,
      isAdminOrOwner,
      hasFeature,
      signIn,
      bootstrapSuperAdmin,
      createManagedUser,
      updateManagedUser,
      upsertSubRole,
      deleteSubRole,
      resetPassword,
      signOut,
    }),
    [
      user,
      staffProfile,
      authLoading,
      accountNotice,
      clearAccountNotice,
      isBootstrapInitialized,
      subRoles,
      allUsers,
      isSuperAdmin,
      isAdminOrOwner,
      hasFeature,
      signIn,
      bootstrapSuperAdmin,
      createManagedUser,
      updateManagedUser,
      upsertSubRole,
      deleteSubRole,
      resetPassword,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
