import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as Location from 'expo-location';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  BillingRequestItem,
  BusDispatchRecord,
  CourierDispatchRecord,
  Customer360Profile,
  CustomerTimelineEntry,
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
  ServiceJobRecord,
  StaffDeliveryRecord,
  STOCK_CATALOG_ITEMS,
  StockCatalogItem,
  StockRequestItem,
  UsedPhoneIntakeRecord,
  WorkItem,
} from '../data/mockData';
import { useAuth } from '../context/AuthContext';
import { db, isFirebaseConfigured } from '../services/firebase';
import {
  BackendAttendanceRequest,
  batchMarkCollectionDocs,
  decideAttendanceRequestInBackend,
  fetchOperationalSnapshot,
  getTodayDateKey,
  patchDocument,
  persistDocument,
  receiveStockRequestTransaction,
  removeDocument,
  seedOperationalDataIfNeeded,
  stockItemsToProducts,
  stripUndefined,
  subscribeOperationalCollections,
  uploadOptionalImage,
  uploadOptionalPhotoMap,
} from '../services/firestoreBackend';

export interface CartEntry {
  product: ProductItem;
  quantity: number;
}

export interface AttendanceProfile {
  id: string;
  name: string;
  role: 'staff' | 'manager';
  label: string;
}

export type AttendanceRequestItem = BackendAttendanceRequest;

export interface IntakeExtendedInput
  extends Omit<UsedPhoneIntakeRecord, 'id' | 'createdAt'> {
  kycPhotos?: Record<string, string>;
  phonePhotos?: Record<string, string>;
  remarks?: string;
  accessories?: string[];
  batteryHealth?: string;
  condition?: string;
  idDocument?: string;
  nameOnId?: string;
  idLast4?: string;
}

export interface ServiceJobExtendedInput
  extends Omit<ServiceJobRecord, 'id' | 'jobNumber' | 'createdAt' | 'status'> {
  brand?: string;
  imei1?: string;
  imei2?: string;
  serialNumber?: string;
  receivedItems?: string[];
  visibleCondition?: string;
  devicePhotos?: Record<string, string>;
}

export const ATTENDANCE_PROFILES: AttendanceProfile[] = [
  { id: 'emp-arun', name: 'Arun Kumar', role: 'staff', label: 'Arun Kumar · staff' },
  { id: 'emp-karthik', name: 'Karthik', role: 'manager', label: 'Karthik · manager' },
];

export type ActiveModalType =
  | { type: 'notifications' }
  | { type: 'messages' }
  | { type: 'settings' }
  | { type: 'tool'; toolId: string; title: string; subtitle?: string; initialPrice?: string }
  | { type: 'new-task' }
  | { type: 'call-outcome'; workItemId: string }
  | { type: 'remind-later'; workItemId: string }
  | { type: 'unique-number' }
  | { type: 'scanned-product'; product: ProductItem }
  | { type: 'imei-check'; initialImei?: string }
  | null;

interface AppContextValue {
  backendReady: boolean;
  refreshData: () => Promise<void>;

  punchedIn: boolean;
  punchInTime: string | null;
  punchOutTime: string | null;
  togglePunchIn: () => void;

  drafts: DraftItem[];
  saveDraft: (type: string, referenceCode: string) => void;
  dismissDraft: (id: string) => void;

  billingRequests: BillingRequestItem[];
  addBillingRequest: (
    req: Omit<BillingRequestItem, 'id' | 'requestNumber' | 'createdAt' | 'status'>
  ) => BillingRequestItem;
  updateBillingRequestStatus: (
    id: string,
    status: BillingRequestItem['status']
  ) => void;

  intakes: UsedPhoneIntakeRecord[];
  addIntake: (intake: IntakeExtendedInput) => void;

  serviceJobs: ServiceJobRecord[];
  addServiceJob: (job: ServiceJobExtendedInput) => ServiceJobRecord;
  updateServiceJobStatus: (id: string, status: string) => void;

  attendanceProfile: AttendanceProfile;
  setAttendanceProfile: (profile: AttendanceProfile) => void;
  attendanceRequests: AttendanceRequestItem[];
  submitLatePunchRequest: (reason: string) => void;
  decideAttendanceRequest: (id: string, decision: 'Approved' | 'Rejected') => void;

  enquiries: EnquiryItem[];
  addEnquiry: (enquiry: Omit<EnquiryItem, 'id' | 'statusLabel'>) => EnquiryItem;
  updateEnquiryStage: (id: string, stage: EnquiryItem['stage']) => void;

  stockItems: StockCatalogItem[];
  storeProducts: ProductItem[];
  recentlyViewedStockIds: string[];
  markStockViewed: (id: string) => void;
  stockRequests: StockRequestItem[];
  addStockRequest: (req: {
    productId: string;
    productName: string;
    variant: string;
    branch: string;
    requestedQty: number;
    notes: string;
  }) => StockRequestItem;
  markStockRequestReceived: (id: string) => void;

  customerProfiles: Customer360Profile[];
  addCustomerProfile: (input: {
    name: string;
    mobile: string;
    whatsapp?: string;
    place?: string;
    address?: string;
    dob?: string;
    notes?: string;
  }) => Customer360Profile;
  addCustomerTimelineEntry: (
    customerId: string,
    entry: Omit<CustomerTimelineEntry, 'id'>
  ) => void;

  busDispatches: BusDispatchRecord[];
  addBusDispatch: (
    input: Omit<BusDispatchRecord, 'id' | 'dispatchCode' | 'createdAt' | 'status'>
  ) => BusDispatchRecord;
  markBusDispatchArrived: (id: string) => void;

  staffDeliveries: StaffDeliveryRecord[];
  addStaffDelivery: (
    input: Omit<
      StaffDeliveryRecord,
      'id' | 'trackingCode' | 'gpsStatus' | 'gpsProgress' | 'lastFixLabel' | 'createdAt'
    >
  ) => StaffDeliveryRecord;
  updateStaffDeliveryGps: (
    id: string,
    action: 'start' | 'stop' | 'move'
  ) => void;

  courierDispatches: CourierDispatchRecord[];
  addCourierDispatch: (
    input: Omit<CourierDispatchRecord, 'id' | 'createdAt' | 'status'>
  ) => CourierDispatchRecord;
  updateCourierStatus: (
    id: string,
    status: CourierDispatchRecord['status']
  ) => void;

  workItems: WorkItem[];
  markWorkDone: (id: string) => void;
  updateCallOutcome: (id: string, outcome: string) => void;
  rescheduleWork: (id: string, newDateLabel: string) => void;
  addWorkItem: (item: Omit<WorkItem, 'id'>) => void;

  cart: CartEntry[];
  addToCart: (product: ProductItem) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartTotal: number;

  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markAllNotificationsRead: () => void;

  messages: MessageItem[];
  unreadMessagesCount: number;
  markAllMessagesRead: () => void;

  activeModal: ActiveModalType;
  openModal: (modal: ActiveModalType) => void;
  closeModal: () => void;

  toast: ToastState | null;
  showToast: (message: string, tone?: ToastTone) => void;
  dismissToast: () => void;
}

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function formatShortTimeNow(): string {
  return new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user, staffProfile } = useAuth();
  const activeUid = user?.uid ?? '';
  const activeProfileFlag = Boolean(staffProfile?.active);

  const [backendReady, setBackendReady] = useState(false);
  const [punchedIn, setPunchedIn] = useState(false);
  const [punchInTime, setPunchInTime] = useState<string | null>(null);
  const [punchOutTime, setPunchOutTime] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<DraftItem[]>(INITIAL_DRAFTS);
  const [billingRequests, setBillingRequests] = useState<BillingRequestItem[]>(
    INITIAL_BILLING_REQUESTS
  );
  const [intakes, setIntakes] =
    useState<UsedPhoneIntakeRecord[]>(INITIAL_INTAKES);
  const [serviceJobs, setServiceJobs] =
    useState<ServiceJobRecord[]>(INITIAL_SERVICE_JOBS);
  const [attendanceProfile, setAttendanceProfile] = useState<AttendanceProfile>(
    ATTENDANCE_PROFILES[0]
  );
  const [attendanceRequests, setAttendanceRequests] = useState<
    AttendanceRequestItem[]
  >([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>(INITIAL_ENQUIRIES);
  const [stockItems, setStockItems] =
    useState<StockCatalogItem[]>(STOCK_CATALOG_ITEMS);
  const [recentlyViewedStockIds, setRecentlyViewedStockIds] = useState<string[]>(
    STOCK_CATALOG_ITEMS.filter((item) => item.recentlyViewed).map(
      (item) => item.id
    )
  );
  const [stockRequests, setStockRequests] =
    useState<StockRequestItem[]>(INITIAL_STOCK_REQUESTS);
  const [customerProfiles, setCustomerProfiles] = useState<
    Customer360Profile[]
  >(INITIAL_CUSTOMER_360_PROFILES);
  const [busDispatches, setBusDispatches] = useState<BusDispatchRecord[]>([]);
  const [staffDeliveries, setStaffDeliveries] = useState<StaffDeliveryRecord[]>(
    []
  );
  const [courierDispatches, setCourierDispatches] = useState<
    CourierDispatchRecord[]
  >([]);
  const [workItems, setWorkItems] = useState<WorkItem[]>(INITIAL_WORK_ITEMS);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [messages, setMessages] = useState<MessageItem[]>(INITIAL_MESSAGES);
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 2800);
    },
    []
  );

  // Sync live attendanceProfile label with signed-in staffProfile when signed in
  const effectiveEmployeeName =
    staffProfile?.name?.trim() || attendanceProfile.name;

  useEffect(() => {
    if (!isFirebaseConfigured || !activeUid || !activeProfileFlag) {
      return;
    }

    let cancelled = false;
    let unsub: (() => void) | null = null;

    seedOperationalDataIfNeeded(activeUid).finally(() => {
      if (cancelled) return;
      unsub = subscribeOperationalCollections(activeUid, {
        onDrafts: setDrafts,
        onBillingRequests: setBillingRequests,
        onIntakes: setIntakes,
        onServiceJobs: setServiceJobs,
        onAttendanceRequests: setAttendanceRequests,
        onEnquiries: setEnquiries,
        onStockItems: setStockItems,
        onStockRequests: setStockRequests,
        onCustomers: setCustomerProfiles,
        onBusDispatches: setBusDispatches,
        onStaffDeliveries: setStaffDeliveries,
        onCourierDispatches: setCourierDispatches,
        onWorkItems: setWorkItems,
        onNotifications: setNotifications,
        onMessages: setMessages,
        onTodayAttendanceLog: (log) => {
          if (!log) {
            setPunchedIn(false);
            setPunchInTime(null);
            setPunchOutTime(null);
            return;
          }
          setPunchedIn(log.punchedIn);
          setPunchInTime(log.punchInTime);
          setPunchOutTime(log.punchOutTime);
        },
      });
      setBackendReady(true);
    });

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [activeUid, activeProfileFlag]);

  const refreshData = useCallback(async () => {
    if (!isFirebaseConfigured || !activeUid || !activeProfileFlag) return;
    try {
      const snap = await fetchOperationalSnapshot(activeUid);
      if (snap.drafts) setDrafts(snap.drafts);
      if (snap.billingRequests) setBillingRequests(snap.billingRequests);
      if (snap.intakes) setIntakes(snap.intakes);
      if (snap.serviceJobs) setServiceJobs(snap.serviceJobs);
      if (snap.attendanceRequests) {
        setAttendanceRequests(snap.attendanceRequests);
      }
      if (snap.enquiries) setEnquiries(snap.enquiries);
      if (snap.stockItems) setStockItems(snap.stockItems);
      if (snap.stockRequests) setStockRequests(snap.stockRequests);
      if (snap.customerProfiles) setCustomerProfiles(snap.customerProfiles);
      if (snap.busDispatches) setBusDispatches(snap.busDispatches);
      if (snap.staffDeliveries) setStaffDeliveries(snap.staffDeliveries);
      if (snap.courierDispatches) setCourierDispatches(snap.courierDispatches);
      if (snap.workItems) setWorkItems(snap.workItems);
      if (snap.notifications) setNotifications(snap.notifications);
      if (snap.messages) setMessages(snap.messages);
    } catch {
      // Offline / transient network errors keep cached live state intact
    }
  }, [activeUid, activeProfileFlag]);

  const storeProducts = useMemo(
    () => stockItemsToProducts(stockItems),
    [stockItems]
  );

  const metaPayload = useMemo(
    () => ({
      uid: activeUid || undefined,
      userName: staffProfile?.name,
      branchId: staffProfile?.branchId,
      branchName: staffProfile?.branchName,
    }),
    [activeUid, staffProfile]
  );

  const reportWriteFailure = useCallback(() => {
    showToast('Cloud sync failed. Check network or permissions.', 'warning');
  }, [showToast]);

  const pushNotification = useCallback(
    (title: string, body: string) => {
      const id = `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const item: NotificationItem = {
        id,
        title,
        body,
        time: 'Just now',
        unread: true,
      };
      setNotifications((prev) => [item, ...prev]);
      if (isFirebaseConfigured && activeUid) {
        void persistDocument('notifications', id, { ...item }, metaPayload).catch(
          () => {}
        );
      }
    },
    [activeUid, metaPayload]
  );

  const togglePunchIn = () => {
    const formatted = formatShortTimeNow();
    const next = !punchedIn;
    const nextPunchIn = next ? formatted : punchInTime;
    const nextPunchOut = next ? null : formatted;

    setPunchedIn(next);
    setPunchInTime(nextPunchIn);
    setPunchOutTime(nextPunchOut);

    if (isFirebaseConfigured && activeUid) {
      const dateKey = getTodayDateKey();
      const logId = `${activeUid}_${dateKey}`;
      void setDoc(
        doc(db, 'attendanceLogs', logId),
        stripUndefined({
          id: logId,
          uid: activeUid,
          userName: effectiveEmployeeName,
          role: staffProfile?.role ?? 'staff',
          branchId: staffProfile?.branchId,
          branchName: staffProfile?.branchName ?? 'One Store · Kottarakkara',
          dateKey,
          punchedIn: next,
          punchInTime: nextPunchIn,
          punchOutTime: nextPunchOut,
          updatedAt: serverTimestamp(),
        }),
        { merge: true }
      ).catch(reportWriteFailure);
    }
  };

  const saveDraft = (type: string, referenceCode: string) => {
    const formatted = formatShortTimeNow();
    const created: DraftItem = {
      id: `draft-${Date.now()}`,
      type,
      referenceCode,
      savedAt: `Today, ${formatted}`,
    };
    setDrafts((prev) => [created, ...prev]);
    if (isFirebaseConfigured && activeUid) {
      void persistDocument('drafts', created.id, { ...created }, metaPayload).catch(
        reportWriteFailure
      );
    }
  };

  const dismissDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    if (isFirebaseConfigured && activeUid) {
      void removeDocument('drafts', id).catch(reportWriteFailure);
    }
  };

  const addBillingRequest = (
    req: Omit<BillingRequestItem, 'id' | 'requestNumber' | 'createdAt' | 'status'>
  ): BillingRequestItem => {
    const formatted = formatShortTimeNow();
    const created: BillingRequestItem = {
      ...req,
      id: `br-${Date.now()}`,
      requestNumber: `BR-${Math.floor(1050 + Math.random() * 890)}`,
      status: 'Pending Counter',
      createdAt: `Today, ${formatted}`,
    };
    setBillingRequests((prev) => [created, ...prev]);

    if (isFirebaseConfigured && activeUid) {
      void persistDocument(
        'billingRequests',
        created.id,
        { ...created },
        metaPayload
      ).catch(reportWriteFailure);

      pushNotification(
        `Billing request ${created.requestNumber}`,
        `${created.customerName} · ₹${created.payableAmount.toLocaleString('en-IN')} queued at counter`
      );
    }
    return created;
  };

  const updateBillingRequestStatus = (
    id: string,
    status: BillingRequestItem['status']
  ) => {
    setBillingRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    if (isFirebaseConfigured && activeUid) {
      void patchDocument('billingRequests', id, { status }).catch(
        reportWriteFailure
      );
    }
  };

  const addIntake = (intake: IntakeExtendedInput) => {
    const formatted = formatShortTimeNow();
    const id = `upi-${Date.now()}`;
    const record: UsedPhoneIntakeRecord = {
      id,
      mode: intake.mode,
      model: intake.model,
      storage: intake.storage,
      imei: intake.imei,
      customerMobile: intake.customerMobile,
      amount: intake.amount,
      kycStatus: intake.kycStatus,
      createdAt: `Today, ${formatted}`,
    };
    setIntakes((prev) => [record, ...prev]);

    if (isFirebaseConfigured && activeUid) {
      void (async () => {
        try {
          const [kycPhotoUrls, phonePhotoUrls] = await Promise.all([
            uploadOptionalPhotoMap(intake.kycPhotos, `intakes/${id}/kyc`),
            uploadOptionalPhotoMap(intake.phonePhotos, `intakes/${id}/phone`),
          ]);
          await persistDocument(
            'usedPhoneIntakes',
            id,
            {
              ...record,
              remarks: intake.remarks,
              accessories: intake.accessories,
              batteryHealth: intake.batteryHealth,
              condition: intake.condition,
              idDocument: intake.idDocument,
              nameOnId: intake.nameOnId,
              idLast4: intake.idLast4,
              kycPhotoUrls,
              phonePhotoUrls,
            },
            metaPayload
          );
        } catch {
          reportWriteFailure();
        }
      })();
    }
  };

  const addServiceJob = (job: ServiceJobExtendedInput): ServiceJobRecord => {
    const formatted = formatShortTimeNow();
    const id = `sj-${Date.now()}`;
    const created: ServiceJobRecord = {
      id,
      jobNumber: `JOB-${Math.floor(4660 + Math.random() * 330)}`,
      customerName: job.customerName,
      mobile: job.mobile,
      device: job.device,
      complaint: job.complaint,
      technician: job.technician,
      status: 'Awaiting acceptance',
      createdAt: `Today, ${formatted}`,
    };
    setServiceJobs((prev) => [created, ...prev]);

    if (isFirebaseConfigured && activeUid) {
      void (async () => {
        try {
          const devicePhotoUrls = await uploadOptionalPhotoMap(
            job.devicePhotos,
            `serviceJobs/${id}`
          );
          await persistDocument(
            'serviceJobs',
            id,
            {
              ...created,
              brand: job.brand,
              imei1: job.imei1,
              imei2: job.imei2,
              serialNumber: job.serialNumber,
              receivedItems: job.receivedItems,
              visibleCondition: job.visibleCondition,
              devicePhotoUrls,
            },
            metaPayload
          );
          pushNotification(
            `New Service Job ${created.jobNumber}`,
            `${created.device} · ${created.customerName} assigned to ${created.technician}`
          );
        } catch {
          reportWriteFailure();
        }
      })();
    }
    return created;
  };

  const updateServiceJobStatus = (id: string, status: string) => {
    setServiceJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status } : j))
    );
    if (isFirebaseConfigured && activeUid) {
      void patchDocument('serviceJobs', id, { status }).catch(
        reportWriteFailure
      );
    }
  };

  const submitLatePunchRequest = (reason: string) => {
    const formatted = formatShortTimeNow();
    const dateKey = getTodayDateKey();
    const created: AttendanceRequestItem = {
      id: `att-${Date.now()}`,
      uid: activeUid || undefined,
      branchId: staffProfile?.branchId,
      branchName: staffProfile?.branchName,
      dateKey,
      employeeName: effectiveEmployeeName,
      type: 'Late Punch In',
      reason: reason.trim(),
      requestedTime: formatted,
      status: 'Pending',
      createdAtMs: Date.now(),
    };
    setAttendanceRequests((prev) => [created, ...prev]);

    if (isFirebaseConfigured && activeUid) {
      void persistDocument(
        'attendanceRequests',
        created.id,
        { ...created },
        metaPayload
      ).catch(reportWriteFailure);
      pushNotification(
        'Late Punch In request',
        `${created.employeeName} requested punch in at ${formatted}`
      );
    }
  };

  const decideAttendanceRequest = (
    id: string,
    decision: 'Approved' | 'Rejected'
  ) => {
    const target = attendanceRequests.find((r) => r.id === id);
    setAttendanceRequests((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (
          decision === 'Approved' &&
          (!r.uid || r.uid === activeUid)
        ) {
          setPunchedIn(true);
          setPunchInTime(r.requestedTime);
          setPunchOutTime(null);
        }
        return { ...r, status: 'History', decision };
      })
    );

    if (isFirebaseConfigured && activeUid && target) {
      void decideAttendanceRequestInBackend(target, decision, {
        uid: activeUid,
        name: staffProfile?.name ?? 'Manager',
      }).catch(reportWriteFailure);
    }
  };

  const addEnquiry = (
    enquiry: Omit<EnquiryItem, 'id' | 'statusLabel'>
  ): EnquiryItem => {
    const created: EnquiryItem = {
      ...enquiry,
      id: `enq-${Date.now()}`,
      statusLabel: 'Today',
    };
    setEnquiries((prev) => [created, ...prev]);
    if (isFirebaseConfigured && activeUid) {
      void persistDocument(
        'enquiries',
        created.id,
        { ...created },
        metaPayload
      ).catch(reportWriteFailure);
    }
    return created;
  };

  const updateEnquiryStage = (id: string, stage: EnquiryItem['stage']) => {
    setEnquiries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, stage } : e))
    );
    if (isFirebaseConfigured && activeUid) {
      void patchDocument('enquiries', id, { stage }).catch(reportWriteFailure);
    }
  };

  const markStockViewed = (id: string) => {
    setRecentlyViewedStockIds((prev) => [
      id,
      ...prev.filter((existing) => existing !== id),
    ]);
  };

  const addStockRequest = (req: {
    productId: string;
    productName: string;
    variant: string;
    branch: string;
    requestedQty: number;
    notes: string;
  }): StockRequestItem => {
    const formatted = formatShortTimeNow();
    const created: StockRequestItem = {
      id: `sr-${Date.now()}`,
      requestNumber: `SR-${Math.floor(1000 + Math.random() * 9000)}`,
      productId: req.productId,
      productName: req.productName,
      variant: req.variant,
      branch: req.branch,
      requestedQty: req.requestedQty,
      notes: req.notes.trim(),
      status: 'Open',
      createdAt: `Today, ${formatted}`,
    };
    setStockRequests((prev) => [created, ...prev]);

    if (isFirebaseConfigured && activeUid) {
      void persistDocument(
        'stockRequests',
        created.id,
        { ...created },
        metaPayload
      ).catch(reportWriteFailure);
      pushNotification(
        `Stock Request ${created.requestNumber}`,
        `${created.requestedQty}x ${created.productName} requested for ${created.branch}`
      );
    }
    return created;
  };

  const markStockRequestReceived = (id: string) => {
    const target = stockRequests.find(
      (r) => r.id === id && r.status === 'Open'
    );
    setStockRequests((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: 'History', resolution: 'Received' } : r
      )
    );
    if (target) {
      setStockItems((prev) =>
        prev.map((item) =>
          item.id === target.productId
            ? { ...item, quantity: item.quantity + target.requestedQty }
            : item
        )
      );
      if (isFirebaseConfigured && activeUid) {
        void receiveStockRequestTransaction(target).catch(reportWriteFailure);
      }
    }
  };

  const addCustomerProfile = (input: {
    name: string;
    mobile: string;
    whatsapp?: string;
    place?: string;
    address?: string;
    dob?: string;
    notes?: string;
  }): Customer360Profile => {
    const cleanName = input.name.trim();
    const cleanNotes = input.notes?.trim();
    const created: Customer360Profile = {
      id: `cust-${Date.now()}`,
      name: cleanName,
      mobile: input.mobile.trim(),
      whatsapp: input.whatsapp?.trim() || input.mobile.trim(),
      place: input.place?.trim() || undefined,
      address: input.address?.trim() || undefined,
      dob: input.dob?.trim() || undefined,
      notes: cleanNotes || undefined,
      summary: cleanNotes
        ? cleanNotes
        : input.place?.trim()
          ? `Store customer · ${input.place.trim()}`
          : 'Store customer profile',
      isDemo: false,
      confirmedSales: 0,
      serviceJobs: 0,
      imeiList: [],
      timeline: [],
    };
    setCustomerProfiles((prev) => [created, ...prev]);
    if (isFirebaseConfigured && activeUid) {
      void persistDocument(
        'customers',
        created.id,
        { ...created },
        metaPayload
      ).catch(reportWriteFailure);
    }
    return created;
  };

  const addCustomerTimelineEntry = (
    customerId: string,
    entry: Omit<CustomerTimelineEntry, 'id'>
  ) => {
    const newEntry: CustomerTimelineEntry = {
      ...entry,
      id: `tl-${Date.now()}`,
    };
    let nextTimeline: CustomerTimelineEntry[] = [newEntry];
    setCustomerProfiles((prev) =>
      prev.map((c) => {
        if (c.id !== customerId) return c;
        nextTimeline = [newEntry, ...c.timeline];
        return { ...c, timeline: nextTimeline };
      })
    );

    if (isFirebaseConfigured && activeUid) {
      void patchDocument('customers', customerId, {
        timeline: nextTimeline,
      }).catch(reportWriteFailure);
    }
  };

  const addBusDispatch = (
    input: Omit<BusDispatchRecord, 'id' | 'dispatchCode' | 'createdAt' | 'status'>
  ): BusDispatchRecord => {
    const formatted = formatShortTimeNow();
    const id = `bus-${Date.now()}`;
    const created: BusDispatchRecord = {
      ...input,
      id,
      dispatchCode: `BUS-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: `Today, ${formatted}`,
      status: 'Dispatched',
    };
    setBusDispatches((prev) => [created, ...prev]);

    if (isFirebaseConfigured && activeUid) {
      void (async () => {
        try {
          const [frontUrl, plateUrl] = await Promise.all([
            uploadOptionalImage(
              input.busFrontPhotoUri,
              `dispatches/${id}/front.jpg`
            ),
            uploadOptionalImage(
              input.numberPlatePhotoUri,
              `dispatches/${id}/plate.jpg`
            ),
          ]);
          await persistDocument(
            'busDispatches',
            id,
            {
              ...created,
              busFrontPhotoUri: frontUrl,
              numberPlatePhotoUri: plateUrl,
            },
            metaPayload
          );
        } catch {
          reportWriteFailure();
        }
      })();
    }
    return created;
  };

  const markBusDispatchArrived = (id: string) => {
    setBusDispatches((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: 'Arrived' } : d))
    );
    if (isFirebaseConfigured && activeUid) {
      void patchDocument('busDispatches', id, { status: 'Arrived' }).catch(
        reportWriteFailure
      );
    }
  };

  const addStaffDelivery = (
    input: Omit<
      StaffDeliveryRecord,
      'id' | 'trackingCode' | 'gpsStatus' | 'gpsProgress' | 'lastFixLabel' | 'createdAt'
    >
  ): StaffDeliveryRecord => {
    const formatted = formatShortTimeNow();
    const stamp = Date.now();
    const id = `dlv-${stamp}`;
    const created: StaffDeliveryRecord = {
      ...input,
      id,
      trackingCode: `DLV-${stamp.toString().slice(-6)}`,
      gpsStatus: 'Waiting / Paused',
      gpsProgress: 0,
      lastFixLabel: 'Waiting for first GPS fix',
      createdAt: `Today, ${formatted}`,
    };
    setStaffDeliveries((prev) => [created, ...prev]);

    if (isFirebaseConfigured && activeUid) {
      void (async () => {
        try {
          const invoicePhotoUrl = await uploadOptionalImage(
            input.invoicePhotoUri,
            `deliveries/${id}/invoice.jpg`
          );
          await persistDocument(
            'staffDeliveries',
            id,
            {
              ...created,
              invoicePhotoUri: invoicePhotoUrl,
            },
            metaPayload
          );
        } catch {
          reportWriteFailure();
        }
      })();
    }
    return created;
  };

  const updateStaffDeliveryGps = (
    id: string,
    action: 'start' | 'stop' | 'move'
  ) => {
    const timeStr = formatShortTimeNow();
    let updatedPatch: Partial<StaffDeliveryRecord> = {};

    setStaffDeliveries((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        if (action === 'start') {
          const nextProgress = Math.max(15, d.gpsProgress);
          updatedPatch = {
            gpsStatus: 'Live · Sharing GPS',
            gpsProgress: nextProgress,
            lastFixLabel: `Live GPS fix at ${timeStr} (${nextProgress}% route)`,
          };
          return { ...d, ...updatedPatch };
        }
        if (action === 'stop') {
          updatedPatch = {
            gpsStatus: 'Waiting / Paused',
            lastFixLabel: `GPS paused at ${timeStr}`,
          };
          return { ...d, ...updatedPatch };
        }
        const stepped = Math.min(100, d.gpsProgress + 25);
        updatedPatch = {
          gpsStatus: stepped >= 100 ? 'Delivered' : 'Live · Sharing GPS',
          gpsProgress: stepped,
          lastFixLabel:
            stepped >= 100
              ? `Arrived at ${d.toStore} · ${timeStr}`
              : `In transit (${stepped}% to destination) · ${timeStr}`,
        };
        return { ...d, ...updatedPatch };
      })
    );

    if (isFirebaseConfigured && activeUid) {
      void (async () => {
        let extraCoords: Record<string, number> = {};
        if (action !== 'stop') {
          try {
            const perm = await Location.getForegroundPermissionsAsync();
            if (perm.status === 'granted') {
              const pos = await Location.getLastKnownPositionAsync();
              if (pos) {
                extraCoords = {
                  latitude: Number(pos.coords.latitude.toFixed(6)),
                  longitude: Number(pos.coords.longitude.toFixed(6)),
                };
              }
            }
          } catch {
            // Optional live coordinates best-effort only
          }
        }
        await patchDocument('staffDeliveries', id, {
          ...updatedPatch,
          ...extraCoords,
        }).catch(reportWriteFailure);
      })();
    }
  };

  const addCourierDispatch = (
    input: Omit<CourierDispatchRecord, 'id' | 'createdAt' | 'status'>
  ): CourierDispatchRecord => {
    const formatted = formatShortTimeNow();
    const created: CourierDispatchRecord = {
      ...input,
      id: `cour-${Date.now()}`,
      createdAt: `Today, ${formatted}`,
      status: 'Booked',
    };
    setCourierDispatches((prev) => [created, ...prev]);

    if (isFirebaseConfigured && activeUid) {
      void persistDocument(
        'courierDispatches',
        created.id,
        { ...created },
        metaPayload
      ).catch(reportWriteFailure);
    }
    return created;
  };

  const updateCourierStatus = (
    id: string,
    status: CourierDispatchRecord['status']
  ) => {
    setCourierDispatches((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c))
    );
    if (isFirebaseConfigured && activeUid) {
      void patchDocument('courierDispatches', id, { status }).catch(
        reportWriteFailure
      );
    }
  };

  const markWorkDone = (id: string) => {
    setWorkItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'completed',
              isTopPriority: false,
              overdueLabel: undefined,
            }
          : item
      )
    );
    if (isFirebaseConfigured && activeUid) {
      void patchDocument('workItems', id, {
        status: 'completed',
        isTopPriority: false,
        overdueLabel: null,
      }).catch(reportWriteFailure);
    }
  };

  const updateCallOutcome = (id: string, outcome: string) => {
    setWorkItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, callOutcome: outcome } : item
      )
    );
    if (isFirebaseConfigured && activeUid) {
      void patchDocument('workItems', id, { callOutcome: outcome }).catch(
        reportWriteFailure
      );
    }
  };

  const rescheduleWork = (id: string, newDateLabel: string) => {
    setWorkItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'upcoming',
              overdueLabel: undefined,
              isTopPriority: false,
              dateLabel: newDateLabel,
            }
          : item
      )
    );
    if (isFirebaseConfigured && activeUid) {
      void patchDocument('workItems', id, {
        status: 'upcoming',
        overdueLabel: null,
        isTopPriority: false,
        dateLabel: newDateLabel,
      }).catch(reportWriteFailure);
    }
  };

  const addWorkItem = (item: Omit<WorkItem, 'id'>) => {
    const newItem: WorkItem = {
      ...item,
      id: `work-${Date.now()}`,
    };
    setWorkItems((prev) => [newItem, ...prev]);
    if (isFirebaseConfigured && activeUid) {
      void persistDocument(
        'workItems',
        newItem.id,
        { ...newItem },
        metaPayload
      ).catch(reportWriteFailure);
    }
  };

  const addToCart = (product: ProductItem) => {
    setCart((prev) => {
      const existing = prev.find((entry) => entry.product.id === product.id);
      if (existing) {
        return prev.map((entry) =>
          entry.product.id === product.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.product.id === productId
            ? { ...entry, quantity: entry.quantity - 1 }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const clearCart = () => setCart([]);

  const cartTotal = useMemo(
    () =>
      cart.reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0),
    [cart]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const unreadMessagesCount = useMemo(
    () => messages.reduce((sum, m) => sum + m.unreadCount, 0),
    [messages]
  );

  const markAllNotificationsRead = () => {
    const unreadIds = notifications.filter((n) => n.unread).map((n) => n.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (isFirebaseConfigured && activeUid && unreadIds.length > 0) {
      void batchMarkCollectionDocs('notifications', unreadIds, {
        unread: false,
      }).catch(() => {});
    }
  };

  const markAllMessagesRead = () => {
    const unreadIds = messages.filter((m) => m.unreadCount > 0).map((m) => m.id);
    setMessages((prev) => prev.map((m) => ({ ...m, unreadCount: 0 })));
    if (isFirebaseConfigured && activeUid && unreadIds.length > 0) {
      void batchMarkCollectionDocs('messages', unreadIds, {
        unreadCount: 0,
      }).catch(() => {});
    }
  };

  return (
    <AppContext.Provider
      value={{
        backendReady,
        refreshData,
        punchedIn,
        punchInTime,
        punchOutTime,
        togglePunchIn,
        drafts,
        saveDraft,
        dismissDraft,
        billingRequests,
        addBillingRequest,
        updateBillingRequestStatus,
        intakes,
        addIntake,
        serviceJobs,
        addServiceJob,
        updateServiceJobStatus,
        attendanceProfile,
        setAttendanceProfile,
        attendanceRequests,
        submitLatePunchRequest,
        decideAttendanceRequest,
        enquiries,
        addEnquiry,
        updateEnquiryStage,
        stockItems,
        storeProducts,
        recentlyViewedStockIds,
        markStockViewed,
        stockRequests,
        addStockRequest,
        markStockRequestReceived,
        customerProfiles,
        addCustomerProfile,
        addCustomerTimelineEntry,
        busDispatches,
        addBusDispatch,
        markBusDispatchArrived,
        staffDeliveries,
        addStaffDelivery,
        updateStaffDeliveryGps,
        courierDispatches,
        addCourierDispatch,
        updateCourierStatus,
        workItems,
        markWorkDone,
        updateCallOutcome,
        rescheduleWork,
        addWorkItem,
        cart,
        addToCart,
        removeFromCart,
        clearCart,
        cartTotal,
        notifications,
        unreadNotificationsCount,
        markAllNotificationsRead,
        messages,
        unreadMessagesCount,
        markAllMessagesRead,
        activeModal,
        openModal: setActiveModal,
        closeModal: () => setActiveModal(null),
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppProvider');
  }
  return ctx;
}
