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
  getDocs,
  onSnapshot,
  QueryDocumentSnapshot,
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

export interface StoreBranch {
  id: string;
  name: string;
  isDefault?: boolean;
  code?: string;
  phone?: string;
  email?: string;
  managerName?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  latitude?: number | null;
  longitude?: number | null;
  openingHours?: string;
  notes?: string;
}

export interface BranchDetailsInput {
  name: string;
  code?: string;
  phone?: string;
  email?: string;
  managerName?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  latitude?: number | null;
  longitude?: number | null;
  openingHours?: string;
  notes?: string;
}

export type UpdateBranchInput = Partial<BranchDetailsInput>;

export interface StaffProfile {
  uid: string;
  name: string;
  email: string;
  role: PrimaryRole;
  subRoleId?: string;
  subRoleName?: string;
  subRoleIds?: string[];
  subRoleNames?: string[];
  customFeatures?: FeatureKey[] | null;
  branchId?: string;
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
  subRoleIds?: string[];
  branchId?: string;
  branchName: string;
}

export interface UpdateManagedUserInput {
  name?: string;
  role?: 'admin' | 'staff';
  subRoleId?: string;
  subRoleIds?: string[];
  subRoleName?: string;
  branchId?: string;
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
  branches: StoreBranch[];
  branchNames: string[];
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
  createBranch: (input: string | BranchDetailsInput) => Promise<StoreBranch>;
  updateBranch: (
    branchId: string,
    updates: UpdateBranchInput
  ) => Promise<StoreBranch>;
  renameBranch: (branchId: string, newName: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshSession: () => Promise<void>;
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

function slugifyBranchId(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `branch-${Date.now()}`;
}

const DEFAULT_BRANCHES: StoreBranch[] = TRANSPORT_STORE_OPTIONS.map((name) => ({
  id: slugifyBranchId(name),
  name,
  isDefault: true,
}));

function parseUserDoc(uid: string, data: Record<string, unknown>, fallbackEmail = ''): StaffProfile {
  const role: PrimaryRole =
    data.role === 'super_admin' || data.role === 'admin' ? data.role : 'staff';
  const rawCustom = data.customFeatures;
  const customFeatures = Array.isArray(rawCustom)
    ? (rawCustom.filter((f): f is FeatureKey =>
        ALL_FEATURE_KEYS.includes(f as FeatureKey)
      ) as FeatureKey[])
    : null;

  const rawIds = Array.isArray(data.subRoleIds)
    ? data.subRoleIds.filter(
        (id): id is string => typeof id === 'string' && id.trim().length > 0
      )
    : [];
  const legacyId =
    typeof data.subRoleId === 'string' && data.subRoleId.trim().length > 0
      ? data.subRoleId
      : undefined;
  const subRoleIds =
    rawIds.length > 0 ? Array.from(new Set(rawIds)) : legacyId ? [legacyId] : [];

  const rawNames = Array.isArray(data.subRoleNames)
    ? data.subRoleNames.filter(
        (n): n is string => typeof n === 'string' && n.trim().length > 0
      )
    : [];
  const legacyName =
    typeof data.subRoleName === 'string' && data.subRoleName.trim().length > 0
      ? data.subRoleName
      : undefined;
  const subRoleNames =
    rawNames.length > 0
      ? rawNames
      : legacyName
        ? [legacyName]
        : [];

  const branchName =
    typeof data.branchName === 'string' && data.branchName
      ? data.branchName
      : TRANSPORT_STORE_OPTIONS[0];
  const branchId =
    typeof data.branchId === 'string' && data.branchId.trim()
      ? data.branchId.trim()
      : slugifyBranchId(branchName);

  return {
    uid,
    name: typeof data.name === 'string' && data.name.trim() ? data.name : 'Store User',
    email: typeof data.email === 'string' ? data.email : fallbackEmail,
    role,
    subRoleId: subRoleIds[0] ?? legacyId,
    subRoleName:
      subRoleNames.length > 0 ? subRoleNames.join(' · ') : legacyName,
    subRoleIds: subRoleIds.length > 0 ? subRoleIds : undefined,
    subRoleNames: subRoleNames.length > 0 ? subRoleNames : undefined,
    customFeatures,
    branchId,
    branchName,
    active: data.active !== false,
  };
}

function optionalTrimmedString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function optionalCoordinate(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function branchToFirestoreDoc(branch: StoreBranch): Record<string, unknown> {
  return {
    id: branch.id,
    name: branch.name,
    isDefault: Boolean(branch.isDefault),
    code: branch.code ?? null,
    phone: branch.phone ?? null,
    email: branch.email ?? null,
    managerName: branch.managerName ?? null,
    addressLine1: branch.addressLine1 ?? null,
    addressLine2: branch.addressLine2 ?? null,
    city: branch.city ?? null,
    state: branch.state ?? null,
    postalCode: branch.postalCode ?? null,
    latitude: optionalCoordinate(branch.latitude),
    longitude: optionalCoordinate(branch.longitude),
    openingHours: branch.openingHours ?? null,
    notes: branch.notes ?? null,
  };
}

function parseBranchesDocs(docs: QueryDocumentSnapshot[]): StoreBranch[] {
  const loaded: StoreBranch[] = docs
    .map((d) => {
      const data = d.data();
      const name = typeof data.name === 'string' ? data.name.trim() : d.id;
      return {
        id: d.id,
        name: name || d.id,
        isDefault: Boolean(data.isDefault),
        code: optionalTrimmedString(data.code),
        phone: optionalTrimmedString(data.phone),
        email: optionalTrimmedString(data.email),
        managerName: optionalTrimmedString(data.managerName),
        addressLine1: optionalTrimmedString(data.addressLine1),
        addressLine2: optionalTrimmedString(data.addressLine2),
        city: optionalTrimmedString(data.city),
        state: optionalTrimmedString(data.state),
        postalCode: optionalTrimmedString(data.postalCode),
        latitude: optionalCoordinate(data.latitude),
        longitude: optionalCoordinate(data.longitude),
        openingHours: optionalTrimmedString(data.openingHours),
        notes: optionalTrimmedString(data.notes),
      };
    })
    .filter((b) => b.name.length > 0);
  loaded.sort((a, b) => a.name.localeCompare(b.name));
  return loaded;
}

function resolveProfileBranch(
  profile: StaffProfile,
  branches: StoreBranch[]
): StaffProfile {
  const matched =
    (profile.branchId
      ? branches.find((b) => b.id === profile.branchId)
      : undefined) ??
    branches.find((b) => b.id === slugifyBranchId(profile.branchName));

  if (!matched) return profile;
  if (profile.branchId === matched.id && profile.branchName === matched.name) {
    return profile;
  }
  return {
    ...profile,
    branchId: matched.id,
    branchName: matched.name,
  };
}

function resolveBranchSelection(
  branches: StoreBranch[],
  branchName?: string,
  branchId?: string
): StoreBranch {
  const cleanName = branchName?.trim();
  const matched =
    (branchId ? branches.find((b) => b.id === branchId) : undefined) ??
    (cleanName
      ? branches.find((b) => b.name.toLowerCase() === cleanName.toLowerCase()) ??
        branches.find((b) => b.id === slugifyBranchId(cleanName))
      : undefined);

  if (matched) return matched;
  if (cleanName) {
    return {
      id: branchId || slugifyBranchId(cleanName),
      name: cleanName,
    };
  }
  return branches[0] ?? DEFAULT_BRANCHES[0];
}

function resolveChosenSubRoles(
  subRoleIds: string[] | undefined,
  subRoleId: string | undefined,
  availableSubRoles: StaffSubRole[]
): StaffSubRole[] {
  const pool = availableSubRoles.length > 0 ? availableSubRoles : DEFAULT_SUB_ROLES;
  const requestedIds = Array.from(
    new Set(
      subRoleIds && subRoleIds.length > 0
        ? subRoleIds
        : subRoleId
          ? [subRoleId]
          : []
    )
  );
  const matched = requestedIds
    .map((id) => pool.find((r) => r.id === id))
    .filter((r): r is StaffSubRole => Boolean(r));
  return matched.length > 0 ? matched : [pool[0]];
}

function parseSubRolesDocs(docs: QueryDocumentSnapshot[]): StaffSubRole[] {
  const loaded: StaffSubRole[] = docs.map((d) => {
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
  return loaded;
}

function parseUsersDocs(docs: QueryDocumentSnapshot[]): StaffProfile[] {
  const list = docs.map((d) => parseUserDoc(d.id, d.data()));
  const rank: Record<PrimaryRole, number> = {
    super_admin: 0,
    admin: 1,
    staff: 2,
  };
  list.sort(
    (a, b) => rank[a.role] - rank[b.role] || a.name.localeCompare(b.name)
  );
  return list;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [rawStaffProfile, setRawStaffProfile] = useState<StaffProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [accountNotice, setAccountNotice] = useState<string | null>(null);
  const [isBootstrapInitialized, setIsBootstrapInitialized] = useState<
    boolean | null
  >(isFirebaseConfigured ? null : false);
  const [subRoles, setSubRoles] = useState<StaffSubRole[]>(DEFAULT_SUB_ROLES);
  const [branches, setBranches] = useState<StoreBranch[]>(DEFAULT_BRANCHES);
  const [rawAllUsers, setRawAllUsers] = useState<StaffProfile[]>([]);
  const bootstrappingRef = useRef(false);

  const staffProfile = useMemo(
    () => (rawStaffProfile ? resolveProfileBranch(rawStaffProfile, branches) : null),
    [rawStaffProfile, branches]
  );

  const allUsers = useMemo(
    () => rawAllUsers.map((u) => resolveProfileBranch(u, branches)),
    [rawAllUsers, branches]
  );

  const branchNames = useMemo(
    () => branches.map((b) => b.name),
    [branches]
  );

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
        setRawStaffProfile(null);
        setRawAllUsers([]);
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
              setRawStaffProfile(null);
              firebaseSignOut(auth).catch(() => {});
            } else {
              setRawStaffProfile(parsed);
            }
          } else {
            if (bootstrappingRef.current) {
              return;
            }
            setRawStaffProfile({
              uid: firebaseUser.uid,
              name: fallbackName,
              email: firebaseUser.email ?? '',
              role: 'staff',
              subRoleId: 'sales',
              subRoleName: 'Sales Executive',
              subRoleIds: ['sales'],
              subRoleNames: ['Sales Executive'],
              branchId: DEFAULT_BRANCHES[0].id,
              branchName: DEFAULT_BRANCHES[0].name,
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

  const rawProfileRole = rawStaffProfile?.role;
  const rawProfileUid = rawStaffProfile?.uid;

  useEffect(() => {
    if (!isFirebaseConfigured || !user || !rawProfileUid) return;

    const unsubSubRoles = onSnapshot(
      collection(db, 'subRoles'),
      async (snapshot) => {
        if (snapshot.empty) {
          setSubRoles(DEFAULT_SUB_ROLES);
          if (rawProfileRole === 'super_admin') {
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

        setSubRoles(parseSubRolesDocs(snapshot.docs));
      },
      () => {
        setSubRoles(DEFAULT_SUB_ROLES);
      }
    );

    const unsubBranches = onSnapshot(
      collection(db, 'branches'),
      async (snapshot) => {
        if (snapshot.empty) {
          setBranches(DEFAULT_BRANCHES);
          if (rawProfileRole === 'super_admin' || rawProfileRole === 'admin') {
            try {
              const batch = writeBatch(db);
              DEFAULT_BRANCHES.forEach((branchItem) => {
                batch.set(doc(db, 'branches', branchItem.id), branchItem);
              });
              await batch.commit();
            } catch {
              // Ignore write failures if rules prevent seeding
            }
          }
          return;
        }

        setBranches(parseBranchesDocs(snapshot.docs));
      },
      () => {
        setBranches(DEFAULT_BRANCHES);
      }
    );

    return () => {
      unsubSubRoles();
      unsubBranches();
    };
  }, [user, rawProfileUid, rawProfileRole]);

  useEffect(() => {
    if (
      !isFirebaseConfigured ||
      !user ||
      !rawProfileUid ||
      (rawProfileRole !== 'super_admin' && rawProfileRole !== 'admin')
    ) {
      return;
    }

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        setRawAllUsers(parseUsersDocs(snapshot.docs));
      },
      () => {
        setRawAllUsers([]);
      }
    );

    return unsubUsers;
  }, [user, rawProfileUid, rawProfileRole]);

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

      const assignedIds =
        staffProfile.subRoleIds && staffProfile.subRoleIds.length > 0
          ? staffProfile.subRoleIds
          : staffProfile.subRoleId
            ? [staffProfile.subRoleId]
            : ['sales'];

      const matchedSubRoles = assignedIds
        .map((id) => subRoles.find((r) => r.id === id))
        .filter((r): r is StaffSubRole => Boolean(r));

      const effectiveRoles =
        matchedSubRoles.length > 0
          ? matchedSubRoles
          : [subRoles.find((r) => r.id === 'sales') ?? DEFAULT_SUB_ROLES[0]];

      return effectiveRoles.some((sr) => sr.features.includes(feature));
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

        const chosenBranch = resolveBranchSelection(branches, input.branchName);
        const batch = writeBatch(db);
        batch.set(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          name: cleanName,
          email: cleanEmail,
          role: 'super_admin',
          branchId: chosenBranch.id,
          branchName: chosenBranch.name,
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
        DEFAULT_BRANCHES.forEach((branchItem) => {
          batch.set(doc(db, 'branches', branchItem.id), branchItem);
        });
        if (!DEFAULT_BRANCHES.some((b) => b.id === chosenBranch.id)) {
          batch.set(doc(db, 'branches', chosenBranch.id), chosenBranch);
        }
        await batch.commit();

        setRawStaffProfile({
          uid: cred.user.uid,
          name: cleanName,
          email: cleanEmail,
          role: 'super_admin',
          branchId: chosenBranch.id,
          branchName: chosenBranch.name,
          active: true,
        });
        setAuthLoading(false);
        setIsBootstrapInitialized(true);
      } finally {
        bootstrappingRef.current = false;
      }
    },
    [branches]
  );

  const createManagedUser = useCallback(
    async (input: CreateManagedUserInput) => {
      if (!user || staffProfile?.role !== 'super_admin') {
        throw new Error('Only the Super Admin (Owner) can create users.');
      }
      const cleanName = input.name.trim();
      const cleanEmail = input.email.trim();
      const chosenSubRoles =
        input.role === 'staff'
          ? resolveChosenSubRoles(input.subRoleIds, input.subRoleId, subRoles)
          : [];
      const chosenBranch = resolveBranchSelection(
        branches,
        input.branchName,
        input.branchId
      );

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
        subRoleId: chosenSubRoles[0]?.id ?? null,
        subRoleName:
          chosenSubRoles.length > 0
            ? chosenSubRoles.map((r) => r.name).join(' · ')
            : null,
        subRoleIds: chosenSubRoles.map((r) => r.id),
        subRoleNames: chosenSubRoles.map((r) => r.name),
        branchId: chosenBranch.id,
        branchName: chosenBranch.name,
        active: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    },
    [user, staffProfile, subRoles, branches]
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
      if (updates.branchName !== undefined || updates.branchId !== undefined) {
        const chosenBranch = resolveBranchSelection(
          branches,
          updates.branchName,
          updates.branchId
        );
        payload.branchId = chosenBranch.id;
        payload.branchName = chosenBranch.name;
      }
      if (updates.active !== undefined) payload.active = updates.active;
      if (updates.customFeatures !== undefined) {
        payload.customFeatures = updates.customFeatures;
      }

      if (updates.role === 'admin') {
        payload.subRoleId = null;
        payload.subRoleName = null;
        payload.subRoleIds = [];
        payload.subRoleNames = [];
      } else if (
        updates.subRoleIds !== undefined ||
        updates.subRoleId !== undefined
      ) {
        const chosenSubRoles = resolveChosenSubRoles(
          updates.subRoleIds,
          updates.subRoleId,
          subRoles
        );
        payload.subRoleId = chosenSubRoles[0]?.id ?? null;
        payload.subRoleName =
          updates.subRoleName ?? chosenSubRoles.map((r) => r.name).join(' · ');
        payload.subRoleIds = chosenSubRoles.map((r) => r.id);
        payload.subRoleNames = chosenSubRoles.map((r) => r.name);
      }

      await updateDoc(doc(db, 'users', uid), payload);
    },
    [user, staffProfile, subRoles, branches]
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

  const createBranch = useCallback(
    async (input: string | BranchDetailsInput): Promise<StoreBranch> => {
      if (!isAdminOrOwner) {
        throw new Error(
          'Only Branch Managers (Admin) or the Owner can create branches.'
        );
      }
      const details: BranchDetailsInput =
        typeof input === 'string' ? { name: input } : input;
      const cleanName = details.name.trim();
      if (!cleanName) {
        throw new Error('Please enter a branch name.');
      }
      if (
        branches.some(
          (b) => b.name.trim().toLowerCase() === cleanName.toLowerCase()
        )
      ) {
        throw new Error('A branch with this name already exists.');
      }

      let branchId = slugifyBranchId(cleanName);
      if (branches.some((b) => b.id === branchId)) {
        branchId = `${branchId}-${Date.now().toString(36).slice(-4)}`;
      }

      const newBranch: StoreBranch = {
        id: branchId,
        name: cleanName,
        isDefault: false,
        code: optionalTrimmedString(details.code),
        phone: optionalTrimmedString(details.phone),
        email: optionalTrimmedString(details.email),
        managerName: optionalTrimmedString(details.managerName),
        addressLine1: optionalTrimmedString(details.addressLine1),
        addressLine2: optionalTrimmedString(details.addressLine2),
        city: optionalTrimmedString(details.city),
        state: optionalTrimmedString(details.state),
        postalCode: optionalTrimmedString(details.postalCode),
        latitude: optionalCoordinate(details.latitude),
        longitude: optionalCoordinate(details.longitude),
        openingHours: optionalTrimmedString(details.openingHours),
        notes: optionalTrimmedString(details.notes),
      };

      await setDoc(doc(db, 'branches', branchId), {
        ...branchToFirestoreDoc(newBranch),
        updatedAt: serverTimestamp(),
      });

      setBranches((prev) => {
        if (prev.some((b) => b.id === newBranch.id)) return prev;
        const next = [...prev, newBranch];
        next.sort((a, b) => a.name.localeCompare(b.name));
        return next;
      });

      return newBranch;
    },
    [isAdminOrOwner, branches]
  );

  const updateBranch = useCallback(
    async (
      branchId: string,
      updates: UpdateBranchInput
    ): Promise<StoreBranch> => {
      if (!isAdminOrOwner) {
        throw new Error(
          'Only Branch Managers (Admin) or the Owner can update branch details.'
        );
      }

      const target = branches.find((b) => b.id === branchId);
      if (!target) {
        throw new Error('Selected branch could not be found.');
      }

      const nextName =
        updates.name !== undefined ? updates.name.trim() : target.name;
      if (!nextName) {
        throw new Error('Please enter a branch name.');
      }

      const duplicate = branches.some(
        (b) =>
          b.id !== branchId &&
          b.name.trim().toLowerCase() === nextName.toLowerCase()
      );
      if (duplicate) {
        throw new Error('Another branch already uses this name.');
      }

      const resolveField = (
        nextVal: string | undefined,
        prevVal: string | undefined
      ): string | undefined =>
        nextVal !== undefined ? optionalTrimmedString(nextVal) : prevVal;

      const updatedBranch: StoreBranch = {
        id: branchId,
        name: nextName,
        isDefault: Boolean(target.isDefault),
        code: resolveField(updates.code, target.code),
        phone: resolveField(updates.phone, target.phone),
        email: resolveField(updates.email, target.email),
        managerName: resolveField(updates.managerName, target.managerName),
        addressLine1: resolveField(updates.addressLine1, target.addressLine1),
        addressLine2: resolveField(updates.addressLine2, target.addressLine2),
        city: resolveField(updates.city, target.city),
        state: resolveField(updates.state, target.state),
        postalCode: resolveField(updates.postalCode, target.postalCode),
        latitude:
          updates.latitude !== undefined
            ? optionalCoordinate(updates.latitude)
            : optionalCoordinate(target.latitude),
        longitude:
          updates.longitude !== undefined
            ? optionalCoordinate(updates.longitude)
            : optionalCoordinate(target.longitude),
        openingHours: resolveField(updates.openingHours, target.openingHours),
        notes: resolveField(updates.notes, target.notes),
      };

      await setDoc(
        doc(db, 'branches', branchId),
        {
          ...branchToFirestoreDoc(updatedBranch),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      if (nextName !== target.name && isSuperAdmin) {
        const usersToSync = rawAllUsers.filter(
          (u) => u.branchId === branchId || u.branchName === target.name
        );
        if (usersToSync.length > 0) {
          const batch = writeBatch(db);
          usersToSync.forEach((u) => {
            batch.update(doc(db, 'users', u.uid), {
              branchId,
              branchName: nextName,
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit().catch(() => {});
        }
      }

      setBranches((prev) => {
        const next = prev.map((b) => (b.id === branchId ? updatedBranch : b));
        next.sort((a, b) => a.name.localeCompare(b.name));
        return next;
      });

      return updatedBranch;
    },
    [isAdminOrOwner, isSuperAdmin, branches, rawAllUsers]
  );

  const renameBranch = useCallback(
    async (branchId: string, newName: string) => {
      await updateBranch(branchId, { name: newName });
    },
    [updateBranch]
  );

  const resetPassword = useCallback(async (email: string) => {
    if (!isFirebaseConfigured) {
      throw new Error('Firebase config missing in .env.local.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const refreshSession = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    try {
      if (!user) {
        const bootstrapSnap = await getDoc(doc(db, 'system', 'bootstrap'));
        setIsBootstrapInitialized(bootstrapSnap.exists());
        return;
      }

      const [profileSnap, subRolesSnap, branchesSnap] = await Promise.all([
        getDoc(doc(db, 'users', user.uid)),
        getDocs(collection(db, 'subRoles')),
        getDocs(collection(db, 'branches')),
      ]);

      let activeRole: PrimaryRole | undefined = rawProfileRole;
      if (profileSnap.exists()) {
        const parsed = parseUserDoc(
          user.uid,
          profileSnap.data(),
          user.email ?? ''
        );
        if (!parsed.active) {
          setAccountNotice(
            'Your account has been deactivated by the Super Admin (Owner).'
          );
          setRawStaffProfile(null);
          await firebaseSignOut(auth).catch(() => {});
          return;
        }
        setRawStaffProfile(parsed);
        activeRole = parsed.role;
      }

      if (!subRolesSnap.empty) {
        setSubRoles(parseSubRolesDocs(subRolesSnap.docs));
      }

      if (!branchesSnap.empty) {
        setBranches(parseBranchesDocs(branchesSnap.docs));
      }

      if (activeRole === 'super_admin' || activeRole === 'admin') {
        const usersSnap = await getDocs(collection(db, 'users'));
        setRawAllUsers(parseUsersDocs(usersSnap.docs));
      }
    } catch {
      // Offline / transient network errors keep cached session intact
    }
  }, [user, rawProfileRole]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setRawStaffProfile(null);
    setRawAllUsers([]);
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
      branches,
      branchNames,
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
      createBranch,
      updateBranch,
      renameBranch,
      resetPassword,
      refreshSession,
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
      branches,
      branchNames,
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
      createBranch,
      updateBranch,
      renameBranch,
      resetPassword,
      refreshSession,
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
