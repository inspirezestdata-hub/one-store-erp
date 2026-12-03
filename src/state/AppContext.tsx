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

export interface AttendanceRequestItem {
  id: string;
  employeeName: string;
  type: 'Late Punch In' | 'Break' | 'Leave';
  reason: string;
  requestedTime: string;
  status: 'Pending' | 'Ready' | 'History';
  decision?: 'Approved' | 'Rejected';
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
  punchedIn: boolean;
  punchInTime: string | null;
  togglePunchIn: () => void;

  drafts: DraftItem[];
  saveDraft: (type: string, referenceCode: string) => void;
  dismissDraft: (id: string) => void;

  billingRequests: BillingRequestItem[];
  addBillingRequest: (req: Omit<BillingRequestItem, 'id' | 'requestNumber' | 'createdAt' | 'status'>) => BillingRequestItem;

  intakes: UsedPhoneIntakeRecord[];
  addIntake: (intake: Omit<UsedPhoneIntakeRecord, 'id' | 'createdAt'>) => void;

  serviceJobs: ServiceJobRecord[];
  addServiceJob: (job: Omit<ServiceJobRecord, 'id' | 'jobNumber' | 'createdAt' | 'status'>) => ServiceJobRecord;

  attendanceProfile: AttendanceProfile;
  setAttendanceProfile: (profile: AttendanceProfile) => void;
  attendanceRequests: AttendanceRequestItem[];
  submitLatePunchRequest: (reason: string) => void;
  decideAttendanceRequest: (id: string, decision: 'Approved' | 'Rejected') => void;

  enquiries: EnquiryItem[];
  addEnquiry: (enquiry: Omit<EnquiryItem, 'id' | 'statusLabel'>) => EnquiryItem;

  stockItems: StockCatalogItem[];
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

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [punchedIn, setPunchedIn] = useState(false);
  const [punchInTime, setPunchInTime] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<DraftItem[]>(INITIAL_DRAFTS);
  const [billingRequests, setBillingRequests] = useState<BillingRequestItem[]>(
    INITIAL_BILLING_REQUESTS
  );
  const [intakes, setIntakes] = useState<UsedPhoneIntakeRecord[]>(INITIAL_INTAKES);
  const [serviceJobs, setServiceJobs] = useState<ServiceJobRecord[]>(INITIAL_SERVICE_JOBS);
  const [attendanceProfile, setAttendanceProfile] = useState<AttendanceProfile>(
    ATTENDANCE_PROFILES[0]
  );
  const [attendanceRequests, setAttendanceRequests] = useState<AttendanceRequestItem[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>(INITIAL_ENQUIRIES);
  const [stockItems, setStockItems] = useState<StockCatalogItem[]>(STOCK_CATALOG_ITEMS);
  const [recentlyViewedStockIds, setRecentlyViewedStockIds] = useState<string[]>(
    STOCK_CATALOG_ITEMS.filter((item) => item.recentlyViewed).map((item) => item.id)
  );
  const [stockRequests, setStockRequests] = useState<StockRequestItem[]>(INITIAL_STOCK_REQUESTS);
  const [customerProfiles, setCustomerProfiles] = useState<Customer360Profile[]>(
    INITIAL_CUSTOMER_360_PROFILES
  );
  const [busDispatches, setBusDispatches] = useState<BusDispatchRecord[]>([]);
  const [staffDeliveries, setStaffDeliveries] = useState<StaffDeliveryRecord[]>([]);
  const [courierDispatches, setCourierDispatches] = useState<CourierDispatchRecord[]>([]);
  const [workItems, setWorkItems] = useState<WorkItem[]>(INITIAL_WORK_ITEMS);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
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

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const togglePunchIn = () => {
    setPunchedIn((prev) => {
      const next = !prev;
      if (next) {
        const now = new Date();
        const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        setPunchInTime(formatted);
      } else {
        setPunchInTime(null);
      }
      return next;
    });
  };

  const saveDraft = (type: string, referenceCode: string) => {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setDrafts((prev) => [
      {
        id: `draft-${Date.now()}`,
        type,
        referenceCode,
        savedAt: `Today, ${formatted}`,
      },
      ...prev,
    ]);
  };

  const dismissDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const addBillingRequest = (
    req: Omit<BillingRequestItem, 'id' | 'requestNumber' | 'createdAt' | 'status'>
  ): BillingRequestItem => {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const created: BillingRequestItem = {
      ...req,
      id: `br-${Date.now()}`,
      requestNumber: `BR-${Math.floor(1050 + Math.random() * 890)}`,
      status: 'Pending Counter',
      createdAt: `Today, ${formatted}`,
    };
    setBillingRequests((prev) => [created, ...prev]);
    return created;
  };

  const addIntake = (intake: Omit<UsedPhoneIntakeRecord, 'id' | 'createdAt'>) => {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setIntakes((prev) => [
      {
        ...intake,
        id: `upi-${Date.now()}`,
        createdAt: `Today, ${formatted}`,
      },
      ...prev,
    ]);
  };

  const addServiceJob = (
    job: Omit<ServiceJobRecord, 'id' | 'jobNumber' | 'createdAt' | 'status'>
  ): ServiceJobRecord => {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const created: ServiceJobRecord = {
      ...job,
      id: `sj-${Date.now()}`,
      jobNumber: `JOB-${Math.floor(4660 + Math.random() * 330)}`,
      status: 'Awaiting acceptance',
      createdAt: `Today, ${formatted}`,
    };
    setServiceJobs((prev) => [created, ...prev]);
    return created;
  };

  const submitLatePunchRequest = (reason: string) => {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setAttendanceRequests((prev) => [
      {
        id: `att-${Date.now()}`,
        employeeName: attendanceProfile.name,
        type: 'Late Punch In',
        reason: reason.trim(),
        requestedTime: formatted,
        status: 'Pending',
      },
      ...prev,
    ]);
  };

  const decideAttendanceRequest = (id: string, decision: 'Approved' | 'Rejected') => {
    setAttendanceRequests((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (decision === 'Approved') {
          setPunchedIn(true);
          setPunchInTime(r.requestedTime);
        }
        return { ...r, status: 'History', decision };
      })
    );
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
    return created;
  };

  const markStockViewed = (id: string) => {
    setRecentlyViewedStockIds((prev) => [id, ...prev.filter((existing) => existing !== id)]);
  };

  const addStockRequest = (req: {
    productId: string;
    productName: string;
    variant: string;
    branch: string;
    requestedQty: number;
    notes: string;
  }): StockRequestItem => {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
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
    return created;
  };

  const markStockRequestReceived = (id: string) => {
    const target = stockRequests.find((r) => r.id === id && r.status === 'Open');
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
    setCustomerProfiles((prev) =>
      prev.map((c) =>
        c.id === customerId ? { ...c, timeline: [newEntry, ...c.timeline] } : c
      )
    );
  };

  const addBusDispatch = (
    input: Omit<BusDispatchRecord, 'id' | 'dispatchCode' | 'createdAt' | 'status'>
  ): BusDispatchRecord => {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const created: BusDispatchRecord = {
      ...input,
      id: `bus-${Date.now()}`,
      dispatchCode: `BUS-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: `Today, ${formatted}`,
      status: 'Dispatched',
    };
    setBusDispatches((prev) => [created, ...prev]);
    return created;
  };

  const addStaffDelivery = (
    input: Omit<
      StaffDeliveryRecord,
      'id' | 'trackingCode' | 'gpsStatus' | 'gpsProgress' | 'lastFixLabel' | 'createdAt'
    >
  ): StaffDeliveryRecord => {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const stamp = Date.now();
    const created: StaffDeliveryRecord = {
      ...input,
      id: `dlv-${stamp}`,
      trackingCode: `DLV-DEMO-${stamp}`,
      gpsStatus: 'Waiting / Paused',
      gpsProgress: 0,
      lastFixLabel: 'Waiting for first GPS fix',
      createdAt: `Today, ${formatted}`,
    };
    setStaffDeliveries((prev) => [created, ...prev]);
    return created;
  };

  const updateStaffDeliveryGps = (
    id: string,
    action: 'start' | 'stop' | 'move'
  ) => {
    const timeStr = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
    setStaffDeliveries((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        if (action === 'start') {
          const nextProgress = Math.max(15, d.gpsProgress);
          return {
            ...d,
            gpsStatus: 'Live · Sharing GPS',
            gpsProgress: nextProgress,
            lastFixLabel: `Live GPS fix at ${timeStr} (${nextProgress}% route)`,
          };
        }
        if (action === 'stop') {
          return {
            ...d,
            gpsStatus: 'Waiting / Paused',
            lastFixLabel: `GPS paused at ${timeStr}`,
          };
        }
        // move
        const stepped = Math.min(100, d.gpsProgress + 25);
        return {
          ...d,
          gpsStatus: stepped >= 100 ? 'Delivered' : 'Live · Sharing GPS',
          gpsProgress: stepped,
          lastFixLabel:
            stepped >= 100
              ? `Arrived at ${d.toStore} · ${timeStr}`
              : `Moved demo employee (${stepped}% to destination) · ${timeStr}`,
        };
      })
    );
  };

  const addCourierDispatch = (
    input: Omit<CourierDispatchRecord, 'id' | 'createdAt' | 'status'>
  ): CourierDispatchRecord => {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const created: CourierDispatchRecord = {
      ...input,
      id: `cour-${Date.now()}`,
      createdAt: `Today, ${formatted}`,
      status: 'Booked',
    };
    setCourierDispatches((prev) => [created, ...prev]);
    return created;
  };

  const markWorkDone = (id: string) => {
    setWorkItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: 'completed', isTopPriority: false, overdueLabel: undefined }
          : item
      )
    );
  };

  const updateCallOutcome = (id: string, outcome: string) => {
    setWorkItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, callOutcome: outcome } : item))
    );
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
  };

  const addWorkItem = (item: Omit<WorkItem, 'id'>) => {
    const newItem: WorkItem = {
      ...item,
      id: `work-${Date.now()}`,
    };
    setWorkItems((prev) => [newItem, ...prev]);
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
    () => cart.reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0),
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
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const markAllMessagesRead = () => {
    setMessages((prev) => prev.map((m) => ({ ...m, unreadCount: 0 })));
  };

  return (
    <AppContext.Provider
      value={{
        punchedIn,
        punchInTime,
        togglePunchIn,
        drafts,
        saveDraft,
        dismissDraft,
        billingRequests,
        addBillingRequest,
        intakes,
        addIntake,
        serviceJobs,
        addServiceJob,
        attendanceProfile,
        setAttendanceProfile,
        attendanceRequests,
        submitLatePunchRequest,
        decideAttendanceRequest,
        enquiries,
        addEnquiry,
        stockItems,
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
        staffDeliveries,
        addStaffDelivery,
        updateStaffDeliveryGps,
        courierDispatches,
        addCourierDispatch,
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
