export type PrimaryRole = 'super_admin' | 'admin' | 'staff';

export type FeatureKey =
  | 'assisted_billing'
  | 'sales_returns'
  | 'stock_check'
  | 'emi_calculator'
  | 'smart_scan'
  | 'my_work'
  | 'enquiries'
  | 'customers'
  | 'attendance'
  | 'offers_pricing'
  | 'used_phone_intake'
  | 'service_job'
  | 'stock_movement'
  | 'reports_incentives';

export interface FeatureDefinition {
  key: FeatureKey;
  label: string;
  description: string;
  group:
    | 'Sales & Billing'
    | 'Work & Customers'
    | 'Inventory & Service'
    | 'Operations';
}

export const FEATURE_DEFINITIONS: FeatureDefinition[] = [
  {
    key: 'assisted_billing',
    label: 'Assisted Billing & Cart',
    description: 'Create assisted sales bills, quotes, billing requests & invoice lookup',
    group: 'Sales & Billing',
  },
  {
    key: 'sales_returns',
    label: 'Sales Returns',
    description: 'Process DOA, exchanges, and customer credit notes',
    group: 'Sales & Billing',
  },
  {
    key: 'emi_calculator',
    label: 'EMI Calculator',
    description: 'Estimate monthly instalments, down payments, and repayment charts',
    group: 'Sales & Billing',
  },
  {
    key: 'offers_pricing',
    label: 'Offers & Price List',
    description: 'View Brand Offers, Scheme Sheets, Store Offers & Price List',
    group: 'Sales & Billing',
  },
  {
    key: 'smart_scan',
    label: 'Smart Camera Scan',
    description: 'Use camera scanner for IMEI, serials, and SKU barcodes',
    group: 'Sales & Billing',
  },
  {
    key: 'my_work',
    label: 'My Work & Tasks',
    description: 'Access tasks, call outcome logging, and reminders',
    group: 'Work & Customers',
  },
  {
    key: 'enquiries',
    label: 'Enquiries & Leads',
    description: 'View walk-in leads, create new enquiries & demo pitches',
    group: 'Work & Customers',
  },
  {
    key: 'customers',
    label: 'Customer 360',
    description: 'View customer history, add customers & Happy Customer posts',
    group: 'Work & Customers',
  },
  {
    key: 'stock_check',
    label: 'Stock Check & Transfers',
    description: 'Search multi-branch stock levels, low-stock alerts & stock requests',
    group: 'Inventory & Service',
  },
  {
    key: 'used_phone_intake',
    label: 'Used Phone Intake & IMEI',
    description: 'Direct purchase, trade-in KYC verification, IMEI & warranty checks',
    group: 'Inventory & Service',
  },
  {
    key: 'service_job',
    label: 'Service Job Entry',
    description: 'Log device repairs, photos, and technician assignments',
    group: 'Inventory & Service',
  },
  {
    key: 'stock_movement',
    label: 'Stock Movement & Delivery',
    description: 'Private bus dispatches, staff deliveries, GPS tracking & couriers',
    group: 'Operations',
  },
  {
    key: 'attendance',
    label: 'Attendance & Breaks',
    description: 'Punch in/out, break usage tracker & late punch requests',
    group: 'Operations',
  },
  {
    key: 'reports_incentives',
    label: 'Reports & Incentives',
    description: 'View store revenue reports, incentive tracker & store directory',
    group: 'Operations',
  },
];

export const ALL_FEATURE_KEYS: FeatureKey[] = FEATURE_DEFINITIONS.map(
  (f) => f.key
);

export interface StaffSubRole {
  id: string;
  name: string;
  description: string;
  features: FeatureKey[];
  isDefault?: boolean;
}

export const DEFAULT_SUB_ROLES: StaffSubRole[] = [
  {
    id: 'sales',
    name: 'Sales Executive',
    description: 'Assisted billing, stock lookup, leads, offers & customers',
    features: [
      'assisted_billing',
      'stock_check',
      'emi_calculator',
      'smart_scan',
      'my_work',
      'enquiries',
      'customers',
      'attendance',
      'offers_pricing',
      'used_phone_intake',
    ],
    isDefault: true,
  },
  {
    id: 'cashier',
    name: 'Cashier',
    description: 'Billing desk, sales returns, EMI & customer receipts',
    features: [
      'assisted_billing',
      'sales_returns',
      'emi_calculator',
      'smart_scan',
      'customers',
      'attendance',
      'offers_pricing',
    ],
    isDefault: true,
  },
  {
    id: 'technician',
    name: 'Technician',
    description: 'Service job repairs, used phone KYC checks & stock lookup',
    features: [
      'service_job',
      'used_phone_intake',
      'stock_check',
      'smart_scan',
      'customers',
      'attendance',
    ],
    isDefault: true,
  },
  {
    id: 'delivery',
    name: 'Logistics & Stock',
    description: 'Inter-branch transfers, private bus & GPS delivery tracking',
    features: ['stock_check', 'stock_movement', 'smart_scan', 'attendance'],
    isDefault: true,
  },
];

export const TOOL_FEATURE_MAP: Record<string, FeatureKey> = {
  // Sales & billing
  'new-sale': 'assisted_billing',
  'cart-billing': 'assisted_billing',
  'my-billing-requests': 'assisted_billing',
  'quotes-billing': 'assisted_billing',
  'invoice-lookup': 'assisted_billing',
  'sales-returns': 'sales_returns',
  'emi-calculator': 'emi_calculator',

  // Offers & pricing
  'brand-offers': 'offers_pricing',
  'price-list': 'offers_pricing',
  'scheme-sheets': 'offers_pricing',

  // Stock & inventory
  stock: 'stock_check',
  'stock-list': 'stock_check',
  'low-stock-alerts': 'stock_check',
  'stock-transfer': 'stock_check',

  // Used phone & IMEI & Service
  'used-phone-intake': 'used_phone_intake',
  'imei-check': 'used_phone_intake',
  'warranty-check': 'used_phone_intake',
  'service-job-entry': 'service_job',

  // Work & Customers
  'my-work': 'my_work',
  enquiries: 'enquiries',
  'demo-examples': 'enquiries',
  customers: 'customers',
  'customer-360': 'customers',
  'customer-journey': 'customers',
  'happy-customer-posts': 'customers',

  // Operations
  'attendance-breaks': 'attendance',
  transport: 'stock_movement',
  reports: 'reports_incentives',
  'incentive-tracker': 'reports_incentives',
  'store-directory': 'reports_incentives',
};

export function isToolPermitted(
  toolId: string,
  hasFeature: (feature: FeatureKey) => boolean
): boolean {
  if (toolId === 'settings' || toolId === 'all-actions') {
    return true;
  }
  const feature = TOOL_FEATURE_MAP[toolId];
  if (!feature) return true;
  return hasFeature(feature);
}

export function getPrimaryRoleLabel(role: PrimaryRole): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin · Owner';
    case 'admin':
      return 'Admin · Branch Manager';
    default:
      return 'Staff';
  }
}
