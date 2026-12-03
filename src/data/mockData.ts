export type QuickActionId =
  | 'new-sale'
  | 'brand-offers'
  | 'used-phone-intake'
  | 'imei-check'
  | 'service-job-entry'
  | 'customers'
  | 'enquiries'
  | 'stock'
  | 'price-list'
  | 'transport'
  | 'reports'
  | 'all-actions'
  | 'settings'
  | 'my-billing-requests'
  | 'stock-list'
  | 'cart-billing'
  | 'quotes-billing'
  | 'sales-returns'
  | 'emi-calculator'
  | string;

export interface HomeGridAction {
  id: QuickActionId;
  title: string;
  subtitle: string;
  iconName: string;
  iconSet?: 'Ionicons' | 'MaterialCommunityIcons';
  iconColor: string;
  iconBg?: string;
  featuredGreen?: boolean;
}

export interface SalesMenuItem {
  id: QuickActionId;
  title: string;
  subtitle: string;
  iconName: string;
  iconColor: string;
  iconBg: string;
}

export interface WorkItem {
  id: string;
  category: 'task' | 'follow-up' | 'reminder';
  status: 'today' | 'overdue' | 'upcoming' | 'completed';
  isTopPriority?: boolean;
  priorityNote?: string;
  badgeText?: string;
  overdueLabel?: string;
  customerOrTitle: string;
  subtitle: string;
  phone?: string;
  dateLabel: string;
  callOutcome?: string;
}

export interface DraftItem {
  id: string;
  type: string;
  referenceCode: string;
  savedAt: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  mobile: string;
  tier: string;
}

export interface AddOnItem {
  id: string;
  name: string;
  category: string;
  price: number;
}

export interface ExchangeDevice {
  model: string;
  condition: string;
  imei: string;
  value: number;
}

export interface BillingRequestItem {
  id: string;
  requestNumber: string;
  customerName: string;
  mobile: string;
  payableAmount: number;
  itemsCount: number;
  status: 'Pending Counter' | 'Approved' | 'Billed';
  createdAt: string;
}

export interface BrandChartItem {
  id: string;
  brand: string;
  title: string;
  schemeCode: string;
  validRange: string;
  isCurrent: boolean;
  fileType: 'PDF' | 'Photo';
  summary: string;
}

export interface UnitOfferDetail {
  id: string;
  category: 'EMI' | 'Buyback' | 'Upgrade' | 'Card' | 'Cashback' | 'Other';
  title: string;
  terms: string;
  benefit: string;
  isCurrent: boolean;
}

export interface OfferCatalogUnit {
  unitId: string;
  name: string;
  variant: string;
  brand: string;
  price: number;
  sampleOffers: UnitOfferDetail[];
}

export interface PhoneModelCatalogItem {
  id: string;
  model: string;
  brand: string;
}

export interface UsedPhoneIntakeRecord {
  id: string;
  mode: 'Direct Purchase' | 'Exchange';
  model: string;
  storage: string;
  imei: string;
  customerMobile: string;
  amount: number;
  kycStatus: string;
  createdAt: string;
}

export interface ServiceJobRecord {
  id: string;
  jobNumber: string;
  customerName: string;
  mobile: string;
  device: string;
  complaint: string;
  technician: string;
  status: string;
  createdAt: string;
}

export type EnquirySource =
  | 'Manual'
  | 'Walk-in'
  | 'Instagram'
  | 'Facebook'
  | 'WhatsApp'
  | 'Phone Call'
  | 'Owner Referral'
  | 'Referral'
  | 'Website'
  | 'Other';

export interface EnquiryItem {
  id: string;
  customerName: string;
  mobile: string;
  productNeed: string;
  source: EnquirySource;
  stage: 'New' | 'Qualified' | 'Follow-up' | 'Converted';
  statusLabel: string;
  timeLabel: string;
  isDemo?: boolean;
  isTeam?: boolean;
  note?: string;
  budget?: string;
  priority?: 'Low' | 'Normal' | 'High' | 'Urgent';
  followUpDate?: string;
  followUpTime?: string;
  nextAction?: string;
}

export interface AppTool {
  id: string;
  title: string;
  iconName: string;
  iconColor: string;
  frequentlyUsedRank?: number;
  description: string;
}

export interface ProductItem {
  id: string;
  sku: string;
  imei: string;
  name: string;
  brand: string;
  storage: string;
  color: string;
  price: number;
  stockCount: number;
  emiMonthly: number;
  cashbackOffer: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
}

export interface MessageItem {
  id: string;
  sender: string;
  role: string;
  preview: string;
  time: string;
  unreadCount: number;
}

export type StockCategory = 'Phones' | 'Accessories' | 'Audio' | 'Smartwatch';

export interface StockCatalogItem {
  id: string;
  unitNumber: string;
  name: string;
  brand: string;
  category: StockCategory;
  subcategory: string;
  variant: string;
  branch: string;
  isMyStore: boolean;
  isPhoneModel?: boolean;
  isUsed?: boolean;
  price: number;
  incentive: number;
  quantity: number;
  minQuantity: number;
  imei?: string;
  cashbackOffer?: string;
  emiMonthly?: number;
  iconBg?: string;
  recentlyViewed?: boolean;
}

export interface StockRequestItem {
  id: string;
  requestNumber: string;
  productId: string;
  productName: string;
  variant: string;
  branch: string;
  requestedQty: number;
  notes: string;
  status: 'Open' | 'History';
  resolution?: 'Received' | 'Cancelled';
  createdAt: string;
}

export interface PriceListVariant {
  storage: string;
  price: number | null;
}

export interface PriceListModelItem {
  id: string;
  model: string;
  brand: string;
  lastChecked: string | null;
  officialUrl: string;
  variants: PriceListVariant[];
}

export type CustomerTimelineType = 'Follow-up' | 'Warranty' | 'Device record';

export interface CustomerTimelineEntry {
  id: string;
  section: 'upcoming' | 'history';
  type: CustomerTimelineType;
  dateLabel: string;
  overdue?: boolean;
  title: string;
  subtitle: string;
  reference: string;
}

export interface Customer360Profile {
  id: string;
  name: string;
  mobile: string;
  whatsapp?: string;
  place?: string;
  address?: string;
  dob?: string;
  notes?: string;
  summary: string;
  isDemo?: boolean;
  confirmedSales: number;
  serviceJobs: number;
  imeiList?: string[];
  timeline: CustomerTimelineEntry[];
}

export interface BusDispatchRecord {
  id: string;
  dispatchCode: string;
  fromStore: string;
  toStore: string;
  busFrontPhotoUri?: string;
  numberPlatePhotoUri?: string;
  vehicleNumber: string;
  driverPhone: string;
  arrivalTime: string;
  createdAt: string;
  status: 'Dispatched' | 'Arrived';
}

export interface StaffDeliveryRecord {
  id: string;
  trackingCode: string;
  invoiceNumber: string;
  invoicePhotoUri?: string;
  fromStore: string;
  toStore: string;
  employeeName: string;
  employeePhone: string;
  expectedArrival: string;
  gpsStatus: 'Waiting / Paused' | 'Live · Sharing GPS' | 'Delivered';
  gpsProgress: number;
  lastFixLabel: string;
  createdAt: string;
}

export interface CourierDispatchRecord {
  id: string;
  awbNumber: string;
  partnerName: string;
  fromStore: string;
  toStore: string;
  packagesCount: number;
  createdAt: string;
  status: 'Booked' | 'In Transit';
}

export const HOME_GRID_ACTIONS: HomeGridAction[] = [
  {
    id: 'new-sale',
    title: 'New Sale',
    subtitle: 'Create an assisted bill or scan a unit',
    iconName: 'cart',
    iconColor: '#FFFFFF',
    featuredGreen: true,
  },
  {
    id: 'brand-offers',
    title: 'Brand Offers',
    subtitle: 'EMI · Upgrade · Cashback',
    iconName: 'gift',
    iconColor: '#2259DD',
    iconBg: '#E8F0FE',
  },
  {
    id: 'used-phone-intake',
    title: 'Used Phone Intake',
    subtitle: 'Purchase · Exchange · KYC',
    iconName: 'phone-portrait',
    iconColor: '#6D28D9',
    iconBg: '#F1E9FE',
  },
  {
    id: 'imei-check',
    title: 'IMEI Check',
    subtitle: 'SMS & CEIR verification',
    iconName: 'shield-checkmark',
    iconColor: '#0F7657',
    iconBg: '#E3F6EE',
  },
  {
    id: 'service-job-entry',
    title: 'Service Job Entry',
    subtitle: 'Log repair & technician',
    iconName: 'construct',
    iconColor: '#0E5A75',
    iconBg: '#E0F2FE',
  },
  {
    id: 'customers',
    title: 'Customers',
    subtitle: 'View & manage profiles',
    iconName: 'people',
    iconColor: '#2563EB',
    iconBg: '#DBEAFE',
  },
  {
    id: 'enquiries',
    title: 'Enquiries',
    subtitle: 'Follow up walk-in leads',
    iconName: 'person-add',
    iconColor: '#BE185D',
    iconBg: '#FCE7F3',
  },
  {
    id: 'stock',
    title: 'Stock',
    subtitle: 'Check store inventory',
    iconName: 'cube',
    iconColor: '#B45309',
    iconBg: '#FEF3C7',
  },
  {
    id: 'price-list',
    title: 'Price List',
    subtitle: 'Official · Flipkart · Amazon',
    iconName: 'pricetag',
    iconColor: '#4F46E5',
    iconBg: '#E0E7FF',
  },
];

export const HOME_STRIP_ACTIONS = [
  {
    id: 'transport',
    title: 'Transport',
    iconName: 'bus',
    iconColor: '#6E35B8',
  },
  {
    id: 'reports',
    title: 'Reports',
    iconName: 'stats-chart',
    iconColor: '#154F6B',
  },
  {
    id: 'all-actions',
    title: 'All Actions',
    iconName: 'grid',
    iconColor: '#1B56B5',
  },
  {
    id: 'settings',
    title: 'Settings',
    iconName: 'settings-sharp',
    iconColor: '#3A4659',
  },
];

export const SALES_MENU_ITEMS: SalesMenuItem[] = [
  {
    id: 'my-billing-requests',
    title: 'My Billing Requests',
    subtitle: 'Track requests sent to the counter',
    iconName: 'document-text',
    iconColor: '#6D28D9',
    iconBg: '#F1E9FE',
  },
  {
    id: 'stock-list',
    title: 'Stock List',
    subtitle: 'Stock list, quantities, low stock and stock requests',
    iconName: 'list',
    iconColor: '#2259DD',
    iconBg: '#E8F0FE',
  },
  {
    id: 'cart-billing',
    title: 'Cart & Billing',
    subtitle: 'Products, customer details and payment plan',
    iconName: 'cart',
    iconColor: '#0F7657',
    iconBg: '#E3F6EE',
  },
  {
    id: 'quotes-billing',
    title: 'Quotes & Billing Requests',
    subtitle: 'Saved quotations, customers and payment plans',
    iconName: 'chatbox-ellipses',
    iconColor: '#0E5A75',
    iconBg: '#E0F2FE',
  },
  {
    id: 'sales-returns',
    title: 'Sales Returns',
    subtitle: 'Invoice lookup and return requests',
    iconName: 'cube',
    iconColor: '#BE185D',
    iconBg: '#FCE7F3',
  },
  {
    id: 'emi-calculator',
    title: 'EMI Calculator',
    subtitle: 'Estimate instalments for a customer',
    iconName: 'card',
    iconColor: '#1E40AF',
    iconBg: '#DBEAFE',
  },
  {
    id: 'brand-offers',
    title: 'Brand Offers',
    subtitle: 'Brand-wise PDF / photo charts · EMI, upgrade, buyback and cashback',
    iconName: 'gift',
    iconColor: '#4F46E5',
    iconBg: '#EEF2FF',
  },
];

export const INITIAL_DRAFTS: DraftItem[] = [
  {
    id: 'draft-4654',
    type: 'Service Entry',
    referenceCode: '4654',
    savedAt: '1 Dec 2026, 4:51 pm',
  },
];

export const INITIAL_WORK_ITEMS: WorkItem[] = [
  {
    id: 'work-1',
    category: 'follow-up',
    status: 'overdue',
    isTopPriority: true,
    priorityNote: 'Pending work is overdue',
    badgeText: 'Follow-up',
    overdueLabel: 'Overdue · 1 day late',
    customerOrTitle: 'Arun Kumar',
    subtitle: 'iPhone 16 · Interested',
    phone: '+91 98450 22194',
    dateLabel: '30 Nov · All day',
    callOutcome: 'No outcome logged yet',
  },
  {
    id: 'work-2',
    category: 'task',
    status: 'today',
    badgeText: 'Task',
    customerOrTitle: 'Verify Samsung Z Flip6 Stock Count',
    subtitle: 'Shelf B2 · 4 units pending barcode audit',
    dateLabel: '1 Dec · 6:00 pm',
  },
  {
    id: 'work-3',
    category: 'task',
    status: 'today',
    badgeText: 'Task',
    customerOrTitle: 'Upload Service Job #4654 Photos',
    subtitle: 'Galaxy S24 Ultra · Display check',
    dateLabel: '1 Dec · 7:30 pm',
  },
];

export const SAMPLE_PRODUCTS: ProductItem[] = [
  {
    id: 'prod-1',
    sku: 'OS-IP16-128-BLK',
    imei: '358492104829104',
    name: 'Apple iPhone 16',
    brand: 'Apple',
    storage: '128 GB',
    color: 'Black',
    price: 79900,
    stockCount: 8,
    emiMonthly: 3329,
    cashbackOffer: '₹4,000 HDFC Instant Cashback + 24M No Cost EMI',
  },
  {
    id: 'prod-2',
    sku: 'OS-S24U-256-GRY',
    imei: '356910294810293',
    name: 'Samsung Galaxy S24 Ultra',
    brand: 'Samsung',
    storage: '256 GB',
    color: 'Titanium Gray',
    price: 129999,
    stockCount: 4,
    emiMonthly: 5416,
    cashbackOffer: '₹8,000 Upgrade Bonus + Zero Down Payment',
  },
  {
    id: 'prod-3',
    sku: 'OS-OP13-256-BLU',
    imei: '864201938475612',
    name: 'OnePlus 13 5G',
    brand: 'OnePlus',
    storage: '256 GB',
    color: 'Midnight Ocean',
    price: 69999,
    stockCount: 11,
    emiMonthly: 2917,
    cashbackOffer: '₹3,000 ICICI Bank Discount',
  },
];

export const ALL_APP_TOOLS: AppTool[] = [
  {
    id: 'attendance-breaks',
    title: 'Attendance & Breaks',
    iconName: 'calendar-check',
    iconColor: '#1997A8',
    frequentlyUsedRank: 1,
    description: 'Punch in/out, tea & lunch break logs, shift summary.',
  },
  {
    id: 'brand-offers',
    title: 'Brand Offers',
    iconName: 'gift-outline',
    iconColor: '#1B56B5',
    frequentlyUsedRank: 2,
    description: 'Brand-wise EMI, upgrade, buyback and instant cashback charts.',
  },
  {
    id: 'cart-billing',
    title: 'Cart & Billing',
    iconName: 'cart',
    iconColor: '#127D5C',
    frequentlyUsedRank: 3,
    description: 'Build customer cart, apply offers, and send to billing counter.',
  },
  {
    id: 'customer-360',
    title: 'Customer 360',
    iconName: 'account-sync',
    iconColor: '#1BA4B8',
    frequentlyUsedRank: 6,
    description: 'Complete purchase, service, and loyalty profile for a customer.',
  },
  {
    id: 'customer-journey',
    title: 'Customer Journey',
    iconName: 'map-marker-path',
    iconColor: '#2A7DE1',
    description: 'Track walk-in enquiry to billing & post-sale feedback.',
  },
  {
    id: 'demo-examples',
    title: 'Demo Examples',
    iconName: 'play-box-outline',
    iconColor: '#8B46E5',
    description: 'Guided product pitch demos and live feature comparisons.',
  },
  {
    id: 'emi-calculator',
    title: 'EMI Calculator',
    iconName: 'credit-card-outline',
    iconColor: '#1B4B91',
    frequentlyUsedRank: 4,
    description: 'Calculate monthly EMI, down payment, and tenure options.',
  },
  {
    id: 'enquiries',
    title: 'Enquiries',
    iconName: 'account-plus',
    iconColor: '#A31F5C',
    frequentlyUsedRank: 5,
    description: 'Log walk-in leads, phone model interest, and follow-ups.',
  },
  {
    id: 'happy-customer-posts',
    title: 'Happy Customer Posts',
    iconName: 'camera',
    iconColor: '#6E35B8',
    description: 'Capture delivery photos for store social walls.',
  },
  {
    id: 'imei-check',
    title: 'IMEI Check',
    iconName: 'barcode-scan',
    iconColor: '#1B56B5',
    frequentlyUsedRank: 7,
    description: 'Verify device authenticity via SMS and Sanchar Saathi.',
  },
  {
    id: 'incentive-tracker',
    title: 'Incentive Tracker',
    iconName: 'trophy-outline',
    iconColor: '#D48806',
    description: 'Live monthly sales targets and brand promoter payouts.',
  },
  {
    id: 'invoice-lookup',
    title: 'Invoice Lookup',
    iconName: 'file-search-outline',
    iconColor: '#154F6B',
    description: 'Search past customer invoices by mobile or IMEI.',
  },
  {
    id: 'low-stock-alerts',
    title: 'Low Stock Alerts',
    iconName: 'alert-circle-outline',
    iconColor: '#DF4448',
    description: 'Fast-moving SKUs below reorder threshold.',
  },
  {
    id: 'my-billing-requests',
    title: 'My Billing Requests',
    iconName: 'receipt-text-outline',
    iconColor: '#6E35B8',
    description: 'Track invoices sent to the billing counter.',
  },
  {
    id: 'my-work',
    title: 'My Work',
    iconName: 'checkbox-marked',
    iconColor: '#6E35B8',
    frequentlyUsedRank: 8,
    description: 'Tasks, customer follow-ups, and daily reminders.',
  },
  {
    id: 'new-sale',
    title: 'New Sale',
    iconName: 'shopping-outline',
    iconColor: '#127D5C',
    frequentlyUsedRank: 9,
    description: 'Start a new device or accessory billing flow.',
  },
  {
    id: 'price-list',
    title: 'Price List',
    iconName: 'tag-multiple-outline',
    iconColor: '#1B56B5',
    frequentlyUsedRank: 10,
    description: 'Compare Official MRP vs Flipkart & Amazon live prices.',
  },
  {
    id: 'quotes-billing',
    title: 'Quotes & Estimates',
    iconName: 'file-document-edit-outline',
    iconColor: '#2C7BE5',
    description: 'Share itemized PDF price estimates on WhatsApp.',
  },
  {
    id: 'reports',
    title: 'Reports',
    iconName: 'chart-bar',
    iconColor: '#154F6B',
    description: 'Daily store revenue, margin, and conversion metrics.',
  },
  {
    id: 'sales-returns',
    title: 'Sales Returns',
    iconName: 'package-variant-closed-remove',
    iconColor: '#E1497A',
    description: 'Initiate DOA, exchange, or credit note return requests.',
  },
  {
    id: 'scheme-sheets',
    title: 'Scheme Sheets',
    iconName: 'percent-outline',
    iconColor: '#127D5C',
    description: 'Bank card & NBFC scheme circulars for this month.',
  },
  {
    id: 'service-job-entry',
    title: 'Service Job Entry',
    iconName: 'shield-check',
    iconColor: '#154F6B',
    frequentlyUsedRank: 11,
    description: 'Log repair intake, warranty status, and customer signature.',
  },
  {
    id: 'settings',
    title: 'Settings',
    iconName: 'cog',
    iconColor: '#3A4659',
    description: 'Store preferences, printer pairing, and display options.',
  },
  {
    id: 'stock-list',
    title: 'Stock List',
    iconName: 'clipboard-list-outline',
    iconColor: '#1B56B5',
    frequentlyUsedRank: 12,
    description: 'Check live inventory across store & warehouse.',
  },
  {
    id: 'stock-transfer',
    title: 'Stock Transfer',
    iconName: 'swap-horizontal-bold',
    iconColor: '#2259DD',
    description: 'Request or receive stock from sister branches.',
  },
  {
    id: 'store-directory',
    title: 'Store Directory',
    iconName: 'storefront-outline',
    iconColor: '#154F6B',
    description: 'Branch contacts, managers, and service center addresses.',
  },
  {
    id: 'transport',
    title: 'Transport',
    iconName: 'truck-delivery-outline',
    iconColor: '#6E35B8',
    description: 'Track courier dispatches and inter-branch deliveries.',
  },
  {
    id: 'used-phone-intake',
    title: 'Used Phone Intake',
    iconName: 'cellphone-check',
    iconColor: '#1B56B5',
    description: 'Buyback grading, exchange quote, and IMEI verification.',
  },
  {
    id: 'warranty-check',
    title: 'Warranty Check',
    iconName: 'certificate-outline',
    iconColor: '#127D5C',
    description: 'Verify OEM activation date and extended care coverage.',
  },
];

export const SAMPLE_CUSTOMERS: CustomerRecord[] = [
  { id: 'c1', name: 'Arun Kumar', mobile: '9845022194', tier: 'Gold Member' },
  { id: 'c2', name: 'Priya Nair', mobile: '9895114208', tier: 'Repeat Buyer' },
  { id: 'c3', name: 'Rahul Menon', mobile: '9447088312', tier: 'New Customer' },
];

export const SAMPLE_ADDONS: AddOnItem[] = [
  { id: 'ao-1', name: 'Spigen Ultra Hybrid Case', category: 'Case', price: 1499 },
  { id: 'ao-2', name: '9H Edge-to-Edge Tempered Glass', category: 'Glass', price: 699 },
  { id: 'ao-3', name: 'Apple 20W USB-C Power Adapter', category: 'Charger', price: 1900 },
  { id: 'ao-4', name: 'OneCare 1-Year Screen Protection', category: 'Care', price: 2499 },
];

export const INITIAL_BILLING_REQUESTS: BillingRequestItem[] = [
  {
    id: 'br-1',
    requestNumber: 'BR-1042',
    customerName: 'Priya Nair',
    mobile: '9895114208',
    payableAmount: 75900,
    itemsCount: 1,
    status: 'Approved',
    createdAt: 'Today, 3:40 pm',
  },
];

export const SAMPLE_BRAND_CHARTS: BrandChartItem[] = [
  {
    id: 'bc-1',
    brand: 'Apple',
    title: 'Apple iPhone 16 Series · Dec 2026 Offer Chart',
    schemeCode: '8/0 · 12/0 · HDFC',
    validRange: '1 Dec – 31 Dec 2026',
    isCurrent: true,
    fileType: 'PDF',
    summary: '₹4,000 HDFC instant discount, 8/0 & 12/0 NBFC EMI, up to ₹6,000 exchange bonus.',
  },
  {
    id: 'bc-2',
    brand: 'Samsung',
    title: 'Samsung Flagship & A-Series Cashback Sheet',
    schemeCode: '6/0 · 9/0 · ICICI/SBI',
    validRange: '1 Dec – 15 Dec 2026',
    isCurrent: true,
    fileType: 'Photo',
    summary: '₹8,000 upgrade bonus on S24 Ultra, zero down payment 6/0 scheme on Bajaj & Pine Labs.',
  },
  {
    id: 'bc-3',
    brand: 'OnePlus',
    title: 'OnePlus 13 Winter Festival Scheme Circular',
    schemeCode: '8/0 · 10/0 · Instant Bank',
    validRange: '15 Nov – 30 Nov 2026',
    isCurrent: false,
    fileType: 'PDF',
    summary: 'Expired Nov scheme: ₹3,000 ICICI card discount + bundled Buds offer.',
  },
];

export const OFFER_CATALOG_UNITS: OfferCatalogUnit[] = [
  {
    unitId: 'UNIT-02041',
    name: 'iPhone 16',
    variant: '128GB · Black',
    brand: 'Apple',
    price: 54999,
    sampleOffers: [
      {
        id: 'uo-1',
        category: 'EMI',
        title: '8/0 No-Cost EMI · Bajaj & HDFC',
        terms: '8 instalments, 0 down payment on eligible cards',
        benefit: '₹6,875/mo',
        isCurrent: true,
      },
      {
        id: 'uo-2',
        category: 'Card',
        title: 'HDFC Credit Card Instant Discount',
        terms: 'Valid on full swipe & 6M/9M EMI',
        benefit: '₹4,000 off',
        isCurrent: true,
      },
      {
        id: 'uo-3',
        category: 'Buyback',
        title: 'Guaranteed Trade-in Value',
        terms: 'Up to ₹22,000 for iPhone 13/14 in good grade',
        benefit: 'Up to ₹22,000',
        isCurrent: true,
      },
      {
        id: 'uo-4',
        category: 'Upgrade',
        title: 'Apple Store Upgrade Bonus',
        terms: 'Additional bonus over evaluated phone value',
        benefit: '+ ₹5,000',
        isCurrent: true,
      },
      {
        id: 'uo-5',
        category: 'Cashback',
        title: 'Festive UPI Cashback',
        terms: 'Expired 30 Nov 2026',
        benefit: '₹1,500',
        isCurrent: false,
      },
    ],
  },
  {
    unitId: 'UNIT-02042',
    name: 'iPhone 16',
    variant: '256GB · Black',
    brand: 'Apple',
    price: 64999,
    sampleOffers: [
      {
        id: 'uo-6',
        category: 'EMI',
        title: '12/0 Zero Down Payment EMI',
        terms: '12 months tenure · Paperless KYC',
        benefit: '₹5,417/mo',
        isCurrent: true,
      },
      {
        id: 'uo-7',
        category: 'Card',
        title: 'HDFC & ICICI Instant Cashback',
        terms: 'Once per card per month',
        benefit: '₹4,000 off',
        isCurrent: true,
      },
    ],
  },
  {
    unitId: 'UNIT-01482',
    name: 'iPhone 14 Pro',
    variant: '256GB · Deep Purple',
    brand: 'Apple',
    price: 89999,
    sampleOffers: [
      {
        id: 'uo-8',
        category: 'Buyback',
        title: 'Certified Refurbish Exchange',
        terms: 'Valid with IMEI check',
        benefit: 'Up to ₹25,000',
        isCurrent: true,
      },
    ],
  },
  {
    unitId: 'UNIT-02861',
    name: '20W USB-C Charger',
    variant: 'White · USB-C',
    brand: 'Apple',
    price: 1900,
    sampleOffers: [
      {
        id: 'uo-9',
        category: 'Other',
        title: 'Bundle Add-on Price',
        terms: 'With any iPhone billing',
        benefit: '₹300 off',
        isCurrent: true,
      },
    ],
  },
  {
    unitId: 'UNIT-02862',
    name: 'Protective Case',
    variant: 'Black · iPhone 16',
    brand: 'Spigen',
    price: 1499,
    sampleOffers: [
      {
        id: 'uo-10',
        category: 'Other',
        title: 'Case + Glass Combo Offer',
        terms: 'Save 15% when bundled',
        benefit: '15% off',
        isCurrent: true,
      },
    ],
  },
  {
    unitId: 'UNIT-03112',
    name: 'Wireless Earbuds',
    variant: 'White · Bluetooth',
    brand: 'OnePlus',
    price: 4999,
    sampleOffers: [
      {
        id: 'uo-11',
        category: 'Cashback',
        title: 'Accessory Bundle Cashback',
        terms: 'With smartphone purchase',
        benefit: '₹500 off',
        isCurrent: true,
      },
    ],
  },
  {
    unitId: 'UNIT-03204',
    name: 'Smartwatch',
    variant: '44mm · Midnight',
    brand: 'Samsung',
    price: 24999,
    sampleOffers: [
      {
        id: 'uo-12',
        category: 'EMI',
        title: '6/0 No-Cost EMI',
        terms: '6 equal monthly instalments',
        benefit: '₹4,167/mo',
        isCurrent: true,
      },
    ],
  },
];

export const PHONE_MODELS_CATALOG: PhoneModelCatalogItem[] = [
  { id: 'pm-1', model: 'Alcatel 1', brand: 'Alcatel' },
  { id: 'pm-2', model: 'Alcatel 1 SE Lite', brand: 'Alcatel' },
  { id: 'pm-3', model: 'Alcatel 1A', brand: 'Alcatel' },
  { id: 'pm-4', model: 'Alcatel 1B', brand: 'Alcatel' },
  { id: 'pm-5', model: 'Alcatel 1C', brand: 'Alcatel' },
  { id: 'pm-6', model: 'Alcatel 1E', brand: 'Alcatel' },
  { id: 'pm-7', model: 'Alcatel 1L', brand: 'Alcatel' },
  { id: 'pm-8', model: 'Alcatel 1L PLUS', brand: 'Alcatel' },
  { id: 'pm-9', model: 'Apple iPhone 16', brand: 'Apple' },
  { id: 'pm-10', model: 'Apple iPhone 15 Pro', brand: 'Apple' },
  { id: 'pm-11', model: 'Apple iPhone 14 Pro', brand: 'Apple' },
  { id: 'pm-12', model: 'Apple iPhone 13', brand: 'Apple' },
  { id: 'pm-13', model: 'Samsung Galaxy S24 Ultra', brand: 'Samsung' },
  { id: 'pm-14', model: 'Samsung Galaxy Z Flip6', brand: 'Samsung' },
  { id: 'pm-15', model: 'OnePlus 13 5G', brand: 'OnePlus' },
  { id: 'pm-16', model: 'Xiaomi 14', brand: 'Xiaomi' },
  { id: 'pm-17', model: 'Google Pixel 10 Pro', brand: 'Google' },
  { id: 'pm-18', model: 'Google Pixel 9', brand: 'Google' },
];

export const INITIAL_SERVICE_JOBS: ServiceJobRecord[] = [
  {
    id: 'sj-4654',
    jobNumber: 'JOB-4654',
    customerName: 'Karthik Nair',
    mobile: '9847011234',
    device: 'Samsung Galaxy S24 Ultra',
    complaint: 'Display touch flicker near bottom edge',
    technician: 'Demo · Technician Arun',
    status: 'Awaiting acceptance',
    createdAt: '1 Dec 2026, 4:51 pm',
  },
];

export const SERVICE_TECHNICIANS = [
  {
    id: 'tech-arun',
    name: 'Demo · Technician Arun',
    openJobs: 0,
    note: 'No recorded skill match · 0 open jobs · Attendance not recorded',
  },
  {
    id: 'tech-priya',
    name: 'Demo · Technician Priya',
    openJobs: 0,
    note: 'Display & battery specialist · 0 open jobs · Attendance not recorded',
  },
];

export const INITIAL_INTAKES: UsedPhoneIntakeRecord[] = [
  {
    id: 'upi-1',
    mode: 'Direct Purchase',
    model: 'Apple iPhone 13',
    storage: '128 GB',
    imei: '354810294810291',
    customerMobile: '9845022194',
    amount: 22000,
    kycStatus: 'Staff compared · Pending',
    createdAt: 'Yesterday, 6:15 pm',
  },
];

export const ENQUIRY_SOURCES: EnquirySource[] = [
  'Manual',
  'Walk-in',
  'Instagram',
  'Facebook',
  'WhatsApp',
  'Phone Call',
  'Owner Referral',
  'Referral',
  'Website',
  'Other',
];

export const INITIAL_ENQUIRIES: EnquiryItem[] = [
  {
    id: 'enq-1',
    customerName: 'Arun Kumar',
    mobile: '9800000001',
    productNeed: 'iPhone 16',
    source: 'Walk-in',
    stage: 'Qualified',
    statusLabel: 'Overdue',
    timeLabel: '11:00 AM',
    isDemo: true,
    note: 'Interested in 128GB Black · HDFC EMI',
  },
  {
    id: 'enq-2',
    customerName: 'Demo · Facebook Enquiry',
    mobile: '9800000002',
    productNeed: 'iPhone 16',
    source: 'Facebook',
    stage: 'New',
    statusLabel: 'Overdue',
    timeLabel: '11:00 AM',
    isDemo: true,
    note: "Call to confirm the customer's requirement",
  },
  {
    id: 'enq-3',
    customerName: 'Priya Nair',
    mobile: '9895114208',
    productNeed: 'Samsung Galaxy S24 Ultra',
    source: 'WhatsApp',
    stage: 'Follow-up',
    statusLabel: 'Today',
    timeLabel: '4:30 PM',
    isTeam: true,
    note: 'Requested exchange quote for S22 Ultra',
  },
  {
    id: 'enq-4',
    customerName: 'Rahul Menon',
    mobile: '9447088312',
    productNeed: 'OnePlus 13 5G',
    source: 'Instagram',
    stage: 'Qualified',
    statusLabel: 'Today',
    timeLabel: '6:00 PM',
    isTeam: true,
    note: 'Visiting store after office hours',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    title: 'Overdue Follow-up: Arun Kumar',
    body: 'Interested in iPhone 16 (128 GB). Scheduled for 30 Nov, 5:30 am.',
    time: '1h ago',
    unread: true,
  },
  {
    id: 'n2',
    title: 'New HDFC Cashback Circular',
    body: '₹4,000 instant discount updated for iPhone 16 series.',
    time: '3h ago',
    unread: true,
  },
  {
    id: 'n3',
    title: 'Billing Request #BR-1042 Approved',
    body: 'Counter 2 marked payment verified for Priya Nair.',
    time: 'Yesterday',
    unread: true,
  },
];

export const INITIAL_MESSAGES: MessageItem[] = [
  {
    id: 'm1',
    sender: 'Store Manager · Karthik',
    role: 'Branch Lead',
    preview: 'Please close Arun Kumar follow-up before 6 pm closing.',
    time: '4:42 pm',
    unreadCount: 4,
  },
  {
    id: 'm2',
    sender: 'Billing Counter 1',
    role: 'Cashier',
    preview: 'Invoice INV-8821 printed and handed over.',
    time: '3:15 pm',
    unreadCount: 6,
  },
  {
    id: 'm3',
    sender: 'Warehouse Dispatch',
    role: 'Stock Team',
    preview: '10 units of OnePlus 13 5G arriving at 5:30 pm.',
    time: '1:10 pm',
    unreadCount: 4,
  },
];

export const STOCK_CATALOG_ITEMS: StockCatalogItem[] = [
  {
    id: 'stk-iphone16-128',
    unitNumber: 'UNIT-02851',
    name: 'iPhone 16',
    brand: 'Apple',
    category: 'Phones',
    subcategory: 'Phones › New',
    variant: '128GB · Black',
    branch: 'One Store · Kottarakkara',
    isMyStore: true,
    isPhoneModel: true,
    price: 54999,
    incentive: 850,
    quantity: 1,
    minQuantity: 3,
    imei: '358219044110281',
    cashbackOffer: '₹4,000 Instant HDFC',
    emiMonthly: 2292,
    iconBg: '#1E293B',
    recentlyViewed: true,
  },
  {
    id: 'stk-iphone16-256',
    unitNumber: 'UNIT-02852',
    name: 'iPhone 16',
    brand: 'Apple',
    category: 'Phones',
    subcategory: 'Phones › New',
    variant: '256GB · Teal',
    branch: 'One Store · Kottarakkara',
    isMyStore: true,
    isPhoneModel: true,
    price: 64999,
    incentive: 1000,
    quantity: 1,
    minQuantity: 3,
    imei: '358219044110282',
    cashbackOffer: '₹4,000 Instant HDFC',
    emiMonthly: 2708,
    iconBg: '#0F766E',
  },
  {
    id: 'stk-iphone14pro-256',
    unitNumber: 'UNIT-02853',
    name: 'iPhone 14 Pro',
    brand: 'Apple',
    category: 'Phones',
    subcategory: 'Used Phones › Used',
    variant: '256GB · Deep Purple',
    branch: 'One Store · Kottarakkara',
    isMyStore: true,
    isPhoneModel: true,
    isUsed: true,
    price: 45999,
    incentive: 750,
    quantity: 1,
    minQuantity: 2,
    imei: '352910448112903',
    cashbackOffer: 'Verified Pre-owned',
    emiMonthly: 1917,
    iconBg: '#5B21B6',
    recentlyViewed: true,
  },
  {
    id: 'stk-charger-20w',
    unitNumber: 'UNIT-02861',
    name: '20W USB-C Charger',
    brand: 'Apple',
    category: 'Accessories',
    subcategory: 'Accessories › Chargers',
    variant: 'White · USB-C',
    branch: 'One Store · Kottarakkara',
    isMyStore: true,
    price: 999,
    incentive: 80,
    quantity: 1,
    minQuantity: 3,
    cashbackOffer: 'Bundle discount ₹150',
    emiMonthly: 0,
    iconBg: '#F1F5F9',
    recentlyViewed: true,
  },
  {
    id: 'stk-case-magsafe',
    unitNumber: 'UNIT-02862',
    name: 'Protective Case',
    brand: 'Spigen',
    category: 'Accessories',
    subcategory: 'Accessories › Pouches',
    variant: 'MagSafe Clear · Silicone',
    branch: 'One Store · Kottarakkara',
    isMyStore: true,
    price: 699,
    incentive: 60,
    quantity: 1,
    minQuantity: 4,
    cashbackOffer: '10% with phone bill',
    emiMonthly: 0,
    iconBg: '#E2E8F0',
  },
  {
    id: 'stk-earbuds-anc',
    unitNumber: 'UNIT-02863',
    name: 'Wireless Earbuds',
    brand: 'OnePlus',
    category: 'Audio',
    subcategory: 'Audio › Earbuds',
    variant: 'Matte Black · ANC',
    branch: 'One Store · Kottarakkara',
    isMyStore: true,
    price: 2499,
    incentive: 180,
    quantity: 1,
    minQuantity: 3,
    cashbackOffer: 'Flat ₹200 Instant',
    emiMonthly: 0,
    iconBg: '#1E293B',
  },
  {
    id: 'stk-watch-amoled',
    unitNumber: 'UNIT-02864',
    name: 'Smartwatch',
    brand: 'Noise',
    category: 'Smartwatch',
    subcategory: 'Smartwatch › Wearables',
    variant: 'Jet Black · AMOLED',
    branch: 'One Store · Kottarakkara',
    isMyStore: true,
    price: 3499,
    incentive: 240,
    quantity: 1,
    minQuantity: 3,
    cashbackOffer: 'No-cost UPI Pay Later',
    emiMonthly: 0,
    iconBg: '#0F172A',
  },
  {
    id: 'stk-kollam-s25',
    unitNumber: 'UNIT-03110',
    name: 'Galaxy S25 Ultra',
    brand: 'Samsung',
    category: 'Phones',
    subcategory: 'Phones › New',
    variant: '256GB · Titanium Gray',
    branch: 'One Store · Kollam',
    isMyStore: false,
    isPhoneModel: true,
    price: 118999,
    incentive: 1400,
    quantity: 3,
    minQuantity: 2,
    imei: '356091882710011',
    cashbackOffer: '₹8,000 Upgrade Bonus',
    emiMonthly: 4958,
    iconBg: '#334155',
  },
  {
    id: 'stk-tvm-glass',
    unitNumber: 'UNIT-03402',
    name: 'Tempered Glass 9H',
    brand: 'Belkin',
    category: 'Accessories',
    subcategory: 'Accessories › Screen Guard',
    variant: 'Clear · Edge-to-Edge',
    branch: 'One Store · Trivandrum',
    isMyStore: false,
    price: 499,
    incentive: 50,
    quantity: 0,
    minQuantity: 5,
    cashbackOffer: 'Free installation',
    emiMonthly: 0,
    iconBg: '#E0F2FE',
  },
];

export const INITIAL_STOCK_REQUESTS: StockRequestItem[] = [];

export const DEMO_STOCK_SEARCH_CHIPS = [
  'iPhone 16',
  '20W USB-C Charger',
  'iPhone 14 Pro',
  'Wireless Earbuds',
];

export const PRICE_LIST_BRANDS = [
  'All brands',
  'Samsung',
  'Apple',
  'vivo',
  'OPPO',
  'iQOO',
  'Xiaomi',
  'realme',
  'Pixel',
];

export const INITIAL_PRICE_LIST_MODELS: PriceListModelItem[] = [
  {
    id: 'pl-s26-ultra',
    model: 'Galaxy S26 Ultra',
    brand: 'Samsung',
    lastChecked: '01 Dec, 04:10 pm',
    officialUrl: 'https://www.samsung.com/in/smartphones/galaxy-s/',
    variants: [
      { storage: '256 GB', price: 154999 },
      { storage: '512 GB', price: 174999 },
    ],
  },
  {
    id: 'pl-s26-plus',
    model: 'Galaxy S26+',
    brand: 'Samsung',
    lastChecked: '01 Dec, 04:11 pm',
    officialUrl: 'https://www.samsung.com/in/smartphones/galaxy-s/',
    variants: [{ storage: '256 GB', price: 134999 }],
  },
  {
    id: 'pl-s26',
    model: 'Galaxy S26',
    brand: 'Samsung',
    lastChecked: null,
    officialUrl: 'https://www.samsung.com/in/smartphones/galaxy-s/',
    variants: [
      { storage: '128 GB', price: null },
      { storage: '256 GB', price: null },
    ],
  },
  {
    id: 'pl-z-fold8-ultra',
    model: 'Galaxy Z Fold8 Ultra',
    brand: 'Samsung',
    lastChecked: null,
    officialUrl: 'https://www.samsung.com/in/smartphones/galaxy-z/',
    variants: [{ storage: '512 GB', price: null }],
  },
  {
    id: 'pl-z-fold8',
    model: 'Galaxy Z Fold8',
    brand: 'Samsung',
    lastChecked: null,
    officialUrl: 'https://www.samsung.com/in/smartphones/galaxy-z/',
    variants: [
      { storage: '256 GB', price: null },
      { storage: '512 GB', price: null },
    ],
  },
  {
    id: 'pl-iphone-16',
    model: 'iPhone 16',
    brand: 'Apple',
    lastChecked: '02 Dec, 09:15 am',
    officialUrl: 'https://www.apple.com/in/iphone-16/',
    variants: [
      { storage: '128 GB', price: 79900 },
      { storage: '256 GB', price: 89900 },
    ],
  },
  {
    id: 'pl-iphone-16-pro',
    model: 'iPhone 16 Pro',
    brand: 'Apple',
    lastChecked: '02 Dec, 09:16 am',
    officialUrl: 'https://www.apple.com/in/iphone-16-pro/',
    variants: [
      { storage: '128 GB', price: 119900 },
      { storage: '256 GB', price: 129900 },
    ],
  },
  {
    id: 'pl-vivo-x200-pro',
    model: 'vivo X200 Pro',
    brand: 'vivo',
    lastChecked: '01 Dec, 05:20 pm',
    officialUrl: 'https://www.vivo.com/in/products',
    variants: [{ storage: '512 GB', price: 94999 }],
  },
  {
    id: 'pl-oppo-find-x8',
    model: 'OPPO Find X8 Pro',
    brand: 'OPPO',
    lastChecked: '01 Dec, 03:45 pm',
    officialUrl: 'https://www.oppo.com/in/smartphones/',
    variants: [{ storage: '512 GB', price: 99999 }],
  },
  {
    id: 'pl-iqoo-13',
    model: 'iQOO 13 5G',
    brand: 'iQOO',
    lastChecked: '02 Dec, 09:10 am',
    officialUrl: 'https://www.iqoo.com/in/products',
    variants: [
      { storage: '256 GB', price: 54999 },
      { storage: '512 GB', price: 59999 },
    ],
  },
  {
    id: 'pl-xiaomi-15',
    model: 'Xiaomi 15 Ultra',
    brand: 'Xiaomi',
    lastChecked: null,
    officialUrl: 'https://www.mi.com/in/smartphones/',
    variants: [{ storage: '512 GB', price: null }],
  },
  {
    id: 'pl-realme-gt7',
    model: 'realme GT 7 Pro',
    brand: 'realme',
    lastChecked: '01 Dec, 06:00 pm',
    officialUrl: 'https://www.realme.com/in/',
    variants: [
      { storage: '256 GB', price: 59999 },
      { storage: '512 GB', price: 65999 },
    ],
  },
  {
    id: 'pl-pixel-9-pro',
    model: 'Pixel 9 Pro',
    brand: 'Pixel',
    lastChecked: '01 Dec, 02:30 pm',
    officialUrl: 'https://store.google.com/in/',
    variants: [{ storage: '256 GB', price: 109999 }],
  },
];

export const INITIAL_CUSTOMER_360_PROFILES: Customer360Profile[] = [
  {
    id: 'cust-arun',
    name: 'Arun Kumar',
    mobile: '9800000001',
    whatsapp: '9800000001',
    place: 'Kottarakkara',
    summary: 'Sample customer · Interested in an iPhone',
    isDemo: true,
    confirmedSales: 0,
    serviceJobs: 0,
    imeiList: ['352910448112903', 'DEV-SAMPLE-1', 'DEV-SAMPLE-3'],
    timeline: [
      {
        id: 'tl-1',
        section: 'upcoming',
        type: 'Follow-up',
        dateLabel: '30 Nov 2026, 11:00 am',
        overdue: true,
        title: 'iPhone 16',
        subtitle: 'Contact customer',
        reference: 'lead-1/next · Scheduled',
      },
      {
        id: 'tl-2',
        section: 'upcoming',
        type: 'Warranty',
        dateLabel: '14 Dec 2026, 5:30 am',
        title: 'iPhone 14 Pro',
        subtitle: 'Demo warranty expiry',
        reference: 'DEV-SAMPLE-1/warranty · Recorded expiry',
      },
      {
        id: 'tl-3',
        section: 'history',
        type: 'Warranty',
        dateLabel: '12 Nov 2026, 5:30 am',
        title: 'Wireless Earbuds',
        subtitle: 'Demo warranty expiry',
        reference: 'DEV-SAMPLE-3/warranty · Recorded expiry',
      },
      {
        id: 'tl-4',
        section: 'history',
        type: 'Device record',
        dateLabel: '2 Jan 2026, 5:30 am',
        title: 'iPhone 14 Pro',
        subtitle: 'Demo device record',
        reference: 'DEV-SAMPLE-1 · Recorded',
      },
      {
        id: 'tl-5',
        section: 'history',
        type: 'Device record',
        dateLabel: '2 Oct 2025, 5:30 am',
        title: 'Wireless Earbuds',
        subtitle: 'Demo device record',
        reference: 'DEV-SAMPLE-3 · Recorded',
      },
      {
        id: 'tl-6',
        section: 'history',
        type: 'Follow-up',
        dateLabel: 'Date not recorded',
        title: 'iPhone 16',
        subtitle: 'Sample lead',
        reference: 'lead-1 · Interested',
      },
    ],
  },
  {
    id: 'cust-sneha',
    name: 'Sneha Nair',
    mobile: '9800000002',
    whatsapp: '9800000002',
    place: 'Kollam',
    summary: 'Sample customer · Repeat accessories & audio buyer',
    isDemo: true,
    confirmedSales: 1,
    serviceJobs: 0,
    imeiList: ['356091882710022', 'DEV-SAMPLE-2'],
    timeline: [
      {
        id: 'tl-s1',
        section: 'upcoming',
        type: 'Warranty',
        dateLabel: '20 Jan 2027, 10:00 am',
        title: 'OnePlus 13 5G',
        subtitle: 'Demo warranty expiry',
        reference: 'DEV-SAMPLE-2/warranty · Recorded expiry',
      },
      {
        id: 'tl-s2',
        section: 'history',
        type: 'Device record',
        dateLabel: '18 Nov 2026, 4:15 pm',
        title: 'OnePlus 13 5G',
        subtitle: 'Demo device record',
        reference: 'DEV-SAMPLE-2 · Recorded',
      },
    ],
  },
];

export const TRANSPORT_STORE_OPTIONS = [
  'One Store · Kottarakkara',
  'IQ Store · Kollam',
  'Dubai Digitals',
  'Dubai Signature',
];

export const DELIVERY_EMPLOYEES = [
  { id: 'emp-arun', name: 'Arun Kumar', phone: '9800007001' },
  { id: 'emp-karthik', name: 'Karthik', phone: '9800007002' },
  { id: 'emp-suresh', name: 'Suresh Babu', phone: '9800007003' },
];

export const TRANSPORT_TIME_PRESETS = [
  '02/12/2026, 12:14',
  '02/12/2026, 12:16',
  '02/12/2026, 14:30',
  '02/12/2026, 17:00',
];
