import {
  collection,
  deleteDoc,
  doc,
  DocumentReference,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { uploadImageToStorage } from './storageService';
import {
  BillingRequestItem,
  BusDispatchRecord,
  CourierDispatchRecord,
  Customer360Profile,
  DraftItem,
  EnquiryItem,
  INITIAL_BILLING_REQUESTS,
  INITIAL_CUSTOMER_360_PROFILES,
  INITIAL_DRAFTS,
  INITIAL_ENQUIRIES,
  INITIAL_INTAKES,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_SERVICE_JOBS,
  INITIAL_STOCK_REQUESTS,
  INITIAL_WORK_ITEMS,
  MessageItem,
  NotificationItem,
  ProductItem,
  SAMPLE_PRODUCTS,
  ServiceJobRecord,
  StaffDeliveryRecord,
  STOCK_CATALOG_ITEMS,
  StockCatalogItem,
  StockRequestItem,
  UsedPhoneIntakeRecord,
  WorkItem,
} from '../data/mockData';

export interface BackendAttendanceRequest {
  id: string;
  uid?: string;
  branchId?: string;
  branchName?: string;
  dateKey?: string;
  employeeName: string;
  type: 'Late Punch In' | 'Break' | 'Leave';
  reason: string;
  requestedTime: string;
  status: 'Pending' | 'Ready' | 'History';
  decision?: 'Approved' | 'Rejected';
  reviewedByName?: string;
  createdAtMs?: number;
}

export interface BackendAttendanceLog {
  id: string;
  uid: string;
  userName: string;
  role: string;
  branchId?: string;
  branchName: string;
  dateKey: string;
  punchedIn: boolean;
  punchInTime: string | null;
  punchOutTime: string | null;
}

export interface OperationalSnapshotData {
  drafts: DraftItem[];
  billingRequests: BillingRequestItem[];
  intakes: UsedPhoneIntakeRecord[];
  serviceJobs: ServiceJobRecord[];
  attendanceRequests: BackendAttendanceRequest[];
  enquiries: EnquiryItem[];
  stockItems: StockCatalogItem[];
  stockRequests: StockRequestItem[];
  customerProfiles: Customer360Profile[];
  busDispatches: BusDispatchRecord[];
  staffDeliveries: StaffDeliveryRecord[];
  courierDispatches: CourierDispatchRecord[];
  workItems: WorkItem[];
  notifications: NotificationItem[];
  messages: MessageItem[];
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    Object.entries(value).forEach(([key, v]) => {
      if (v !== undefined) {
        out[key] = stripUndefined(v);
      }
    });
    return out as T;
  }
  return value;
}

function sortByCreatedDesc<T extends { createdAtMs?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
}

function parseCollectionDocs<T extends { id: string; createdAtMs?: number }>(
  docs: QueryDocumentSnapshot[],
  sortDesc = true
): T[] {
  const list = docs.map((d) => ({
    ...(d.data() as Omit<T, 'id'>),
    id: d.id,
  })) as T[];
  return sortDesc ? sortByCreatedDesc(list) : list;
}

let seedInFlight: Promise<void> | null = null;

export async function seedOperationalDataIfNeeded(uid: string): Promise<void> {
  if (!isFirebaseConfigured || !uid) return;
  if (seedInFlight) return seedInFlight;

  seedInFlight = (async () => {
    try {
      const seedRef = doc(db, 'system', 'seed');
      const seedSnap = await getDoc(seedRef);
      if (seedSnap.exists()) return;

      const operations: { ref: DocumentReference; data: Record<string, unknown> }[] = [];
      const baseTime = Date.now() - 100000;

      const queueCollection = <T extends { id: string }>(
        colName: string,
        items: T[]
      ) => {
        items.forEach((item, idx) => {
          operations.push({
            ref: doc(db, colName, item.id),
            data: stripUndefined({
              ...item,
              isSeeded: true,
              createdAtMs: baseTime - idx * 1000,
              updatedAt: serverTimestamp(),
            }),
          });
        });
      };

      queueCollection('customers', INITIAL_CUSTOMER_360_PROFILES);
      queueCollection('enquiries', INITIAL_ENQUIRIES);
      queueCollection('workItems', INITIAL_WORK_ITEMS);
      queueCollection('products', STOCK_CATALOG_ITEMS);
      queueCollection('billingRequests', INITIAL_BILLING_REQUESTS);
      queueCollection('stockRequests', INITIAL_STOCK_REQUESTS);
      queueCollection('usedPhoneIntakes', INITIAL_INTAKES);
      queueCollection('serviceJobs', INITIAL_SERVICE_JOBS);
      queueCollection('drafts', INITIAL_DRAFTS);
      queueCollection('notifications', INITIAL_NOTIFICATIONS);
      queueCollection('messages', INITIAL_MESSAGES);

      operations.push({
        ref: seedRef,
        data: {
          version: 1,
          seededBy: uid,
          seededAt: serverTimestamp(),
        },
      });

      const CHUNK_SIZE = 400;
      for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        operations.slice(i, i + CHUNK_SIZE).forEach((op) => {
          batch.set(op.ref, op.data, { merge: true });
        });
        await batch.commit();
      }
    } catch {
      // Offline or rule guard; local initial state remains usable until next sync
    } finally {
      seedInFlight = null;
    }
  })();

  return seedInFlight;
}

export async function uploadOptionalImage(
  uri: string | undefined,
  storagePath: string
): Promise<string | undefined> {
  if (!uri) return undefined;
  if (
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    !isFirebaseConfigured
  ) {
    return uri;
  }
  try {
    return await uploadImageToStorage(uri, storagePath);
  } catch {
    return uri;
  }
}

export async function uploadOptionalPhotoMap(
  photos: Record<string, string> | undefined,
  baseDir: string
): Promise<Record<string, string> | undefined> {
  if (!photos) return undefined;
  const entries = Object.entries(photos).filter(([, uri]) => Boolean(uri));
  if (entries.length === 0) return undefined;

  const uploaded: Record<string, string> = {};
  await Promise.all(
    entries.map(async ([slot, uri]) => {
      const safeSlot = slot.replace(/[^a-zA-Z0-9_-]/g, '_');
      const result = await uploadOptionalImage(uri, `${baseDir}/${safeSlot}.jpg`);
      if (result) {
        uploaded[slot] = result;
      }
    })
  );
  return uploaded;
}

export function subscribeOperationalCollections(
  uid: string,
  callbacks: {
    onDrafts: (items: DraftItem[]) => void;
    onBillingRequests: (items: BillingRequestItem[]) => void;
    onIntakes: (items: UsedPhoneIntakeRecord[]) => void;
    onServiceJobs: (items: ServiceJobRecord[]) => void;
    onAttendanceRequests: (items: BackendAttendanceRequest[]) => void;
    onEnquiries: (items: EnquiryItem[]) => void;
    onStockItems: (items: StockCatalogItem[]) => void;
    onStockRequests: (items: StockRequestItem[]) => void;
    onCustomers: (items: Customer360Profile[]) => void;
    onBusDispatches: (items: BusDispatchRecord[]) => void;
    onStaffDeliveries: (items: StaffDeliveryRecord[]) => void;
    onCourierDispatches: (items: CourierDispatchRecord[]) => void;
    onWorkItems: (items: WorkItem[]) => void;
    onNotifications: (items: NotificationItem[]) => void;
    onMessages: (items: MessageItem[]) => void;
    onTodayAttendanceLog: (log: BackendAttendanceLog | null) => void;
    onSyncError?: () => void;
  }
): () => void {
  if (!isFirebaseConfigured || !uid) {
    return () => {};
  }

  const todayKey = getTodayDateKey();
  const safeErr = () => {
    callbacks.onSyncError?.();
  };

  const unsubs: (() => void)[] = [
    onSnapshot(
      collection(db, 'drafts'),
      (snap) => {
        const docs = parseCollectionDocs<DraftItem & { createdAtMs?: number }>(
          snap.docs
        );
        callbacks.onDrafts(docs);
      },
      safeErr
    ),
    onSnapshot(
      collection(db, 'billingRequests'),
      (snap) => callbacks.onBillingRequests(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'usedPhoneIntakes'),
      (snap) => callbacks.onIntakes(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'serviceJobs'),
      (snap) => callbacks.onServiceJobs(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'attendanceRequests'),
      (snap) => callbacks.onAttendanceRequests(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'enquiries'),
      (snap) => callbacks.onEnquiries(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'products'),
      (snap) => {
        if (!snap.empty) {
          const loaded = parseCollectionDocs<
            StockCatalogItem & { createdAtMs?: number }
          >(snap.docs, false);
          loaded.sort((a, b) => a.name.localeCompare(b.name));
          callbacks.onStockItems(loaded);
        }
      },
      safeErr
    ),
    onSnapshot(
      collection(db, 'stockRequests'),
      (snap) => callbacks.onStockRequests(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'customers'),
      (snap) => callbacks.onCustomers(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'busDispatches'),
      (snap) => callbacks.onBusDispatches(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'staffDeliveries'),
      (snap) => callbacks.onStaffDeliveries(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'courierDispatches'),
      (snap) => callbacks.onCourierDispatches(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'workItems'),
      (snap) => callbacks.onWorkItems(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'notifications'),
      (snap) => callbacks.onNotifications(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      collection(db, 'messages'),
      (snap) => callbacks.onMessages(parseCollectionDocs(snap.docs)),
      safeErr
    ),
    onSnapshot(
      doc(db, 'attendanceLogs', `${uid}_${todayKey}`),
      (snap) => {
        if (!snap.exists()) {
          callbacks.onTodayAttendanceLog(null);
          return;
        }
        const data = snap.data();
        callbacks.onTodayAttendanceLog({
          id: snap.id,
          uid: typeof data.uid === 'string' ? data.uid : uid,
          userName: typeof data.userName === 'string' ? data.userName : '',
          role: typeof data.role === 'string' ? data.role : 'staff',
          branchId:
            typeof data.branchId === 'string' ? data.branchId : undefined,
          branchName:
            typeof data.branchName === 'string' ? data.branchName : '',
          dateKey: typeof data.dateKey === 'string' ? data.dateKey : todayKey,
          punchedIn: Boolean(data.punchedIn),
          punchInTime:
            typeof data.punchInTime === 'string' ? data.punchInTime : null,
          punchOutTime:
            typeof data.punchOutTime === 'string' ? data.punchOutTime : null,
        });
      },
      safeErr
    ),
  ];

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function fetchOperationalSnapshot(
  uid: string
): Promise<Partial<OperationalSnapshotData>> {
  if (!isFirebaseConfigured || !uid) return {};

  const [
    draftsSnap,
    billingSnap,
    intakesSnap,
    jobsSnap,
    attReqSnap,
    enqSnap,
    productsSnap,
    stockReqSnap,
    custSnap,
    busSnap,
    dlvSnap,
    courSnap,
    workSnap,
    notifSnap,
    msgSnap,
  ] = await Promise.all([
    getDocs(collection(db, 'drafts')),
    getDocs(collection(db, 'billingRequests')),
    getDocs(collection(db, 'usedPhoneIntakes')),
    getDocs(collection(db, 'serviceJobs')),
    getDocs(collection(db, 'attendanceRequests')),
    getDocs(collection(db, 'enquiries')),
    getDocs(collection(db, 'products')),
    getDocs(collection(db, 'stockRequests')),
    getDocs(collection(db, 'customers')),
    getDocs(collection(db, 'busDispatches')),
    getDocs(collection(db, 'staffDeliveries')),
    getDocs(collection(db, 'courierDispatches')),
    getDocs(collection(db, 'workItems')),
    getDocs(collection(db, 'notifications')),
    getDocs(collection(db, 'messages')),
  ]);

  const stockLoaded = productsSnap.empty
    ? undefined
    : parseCollectionDocs<StockCatalogItem & { createdAtMs?: number }>(
        productsSnap.docs,
        false
      ).sort((a, b) => a.name.localeCompare(b.name));

  return {
    drafts: parseCollectionDocs(draftsSnap.docs),
    billingRequests: parseCollectionDocs(billingSnap.docs),
    intakes: parseCollectionDocs(intakesSnap.docs),
    serviceJobs: parseCollectionDocs(jobsSnap.docs),
    attendanceRequests: parseCollectionDocs(attReqSnap.docs),
    enquiries: parseCollectionDocs(enqSnap.docs),
    stockItems: stockLoaded,
    stockRequests: parseCollectionDocs(stockReqSnap.docs),
    customerProfiles: parseCollectionDocs(custSnap.docs),
    busDispatches: parseCollectionDocs(busSnap.docs),
    staffDeliveries: parseCollectionDocs(dlvSnap.docs),
    courierDispatches: parseCollectionDocs(courSnap.docs),
    workItems: parseCollectionDocs(workSnap.docs),
    notifications: parseCollectionDocs(notifSnap.docs),
    messages: parseCollectionDocs(msgSnap.docs),
  };
}

export async function persistDocument(
  collectionName: string,
  id: string,
  payload: Record<string, unknown>,
  meta?: { uid?: string; userName?: string; branchId?: string; branchName?: string }
): Promise<void> {
  if (!isFirebaseConfigured) return;
  await setDoc(
    doc(db, collectionName, id),
    stripUndefined({
      ...payload,
      id,
      ...(meta?.uid ? { createdByUid: meta.uid } : {}),
      ...(meta?.userName ? { createdByName: meta.userName } : {}),
      ...(meta?.branchId ? { branchId: meta.branchId } : {}),
      ...(meta?.branchName ? { branchName: meta.branchName } : {}),
      createdAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    }),
    { merge: true }
  );
}

export async function patchDocument(
  collectionName: string,
  id: string,
  updates: Record<string, unknown>
): Promise<void> {
  if (!isFirebaseConfigured) return;
  await updateDoc(
    doc(db, collectionName, id),
    stripUndefined({
      ...updates,
      updatedAt: serverTimestamp(),
    })
  );
}

export async function removeDocument(
  collectionName: string,
  id: string
): Promise<void> {
  if (!isFirebaseConfigured) return;
  await deleteDoc(doc(db, collectionName, id));
}

export async function receiveStockRequestTransaction(
  request: StockRequestItem
): Promise<void> {
  if (!isFirebaseConfigured) return;
  const batch = writeBatch(db);
  batch.update(doc(db, 'stockRequests', request.id), {
    status: 'History',
    resolution: 'Received',
    receivedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(db, 'products', request.productId),
    {
      quantity: increment(request.requestedQty),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  await batch.commit();
}

export async function decideAttendanceRequestInBackend(
  req: BackendAttendanceRequest,
  decision: 'Approved' | 'Rejected',
  reviewer: { uid?: string; name?: string }
): Promise<void> {
  if (!isFirebaseConfigured) return;
  const batch = writeBatch(db);
  batch.update(
    doc(db, 'attendanceRequests', req.id),
    stripUndefined({
      status: 'History',
      decision,
      reviewedByUid: reviewer.uid,
      reviewedByName: reviewer.name,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  if (decision === 'Approved' && req.uid) {
    const dateKey = req.dateKey || getTodayDateKey();
    batch.set(
      doc(db, 'attendanceLogs', `${req.uid}_${dateKey}`),
      stripUndefined({
        id: `${req.uid}_${dateKey}`,
        uid: req.uid,
        userName: req.employeeName,
        branchId: req.branchId,
        branchName: req.branchName,
        dateKey,
        punchedIn: true,
        punchInTime: req.requestedTime,
        punchOutTime: null,
        updatedAt: serverTimestamp(),
      }),
      { merge: true }
    );
  }
  await batch.commit();
}

export async function batchMarkCollectionDocs(
  collectionName: string,
  ids: string[],
  updates: Record<string, unknown>
): Promise<void> {
  if (!isFirebaseConfigured || ids.length === 0) return;
  const batch = writeBatch(db);
  const cleanUpdates = stripUndefined({
    ...updates,
    updatedAt: serverTimestamp(),
  });
  ids.forEach((id) => {
    batch.update(doc(db, collectionName, id), cleanUpdates);
  });
  await batch.commit();
}

export function stockItemsToProducts(stockItems: StockCatalogItem[]): ProductItem[] {
  const byId = new Map<string, ProductItem>();

  stockItems.forEach((item) => {
    const matchingSample = SAMPLE_PRODUCTS.find(
      (p) => p.sku === item.unitNumber || p.name === item.name
    );
    byId.set(item.id, {
      id: item.id,
      sku: item.unitNumber,
      imei: item.imei ?? matchingSample?.imei ?? item.unitNumber,
      name: item.name,
      brand: item.brand,
      storage: item.variant,
      color: matchingSample?.color ?? item.subcategory,
      price: item.price,
      stockCount: item.quantity,
      emiMonthly:
        item.emiMonthly ??
        matchingSample?.emiMonthly ??
        Math.max(199, Math.round(item.price / 12)),
      cashbackOffer:
        item.cashbackOffer ??
        matchingSample?.cashbackOffer ??
        'Eligible for store card & EMI offers',
    });
  });

  if (byId.size === 0) {
    return SAMPLE_PRODUCTS;
  }
  return Array.from(byId.values());
}
