import { Iconify } from 'src/components/iconify';

/*
 * Project: Umbrella-POS
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 *
 * Unauthorized copying, distribution, or modification of this file
 * is strictly prohibited.
 *
 * Developed by: Umbrella Intelligence Private Limited
 * Date: 2026-04-15
 */
import { PERMISSION_KEYS } from 'src/auth/auth-service';

// ----------------------------------------------------------------------

const icon = (name: string) => <Iconify width={22} icon={name} />;

export type NavChildItem = {
  title: string;
  path: string;
  permission?: string | string[];
  roles?: string[];
};

export type NavItem = {
  subheader?: string;
  title: string;
  path: string;
  icon?: React.ReactNode;
  info?: React.ReactNode;
  permission?: string | string[];
  roles?: string[];
  children?: NavChildItem[];
};

export const navData: NavItem[] = [
  // ── WORKSPACE ────────────────────────────────────────────────────────
  {
    subheader: 'WORKSPACE',
    title: 'Dashboard',
    path: '/dashboard',
    icon: icon('solar:widget-2-bold-duotone'),
  },
  {
    title: 'POS Register',
    path: '/orders/create',
    icon: icon('solar:cart-check-bold-duotone'),
    permission: PERMISSION_KEYS.POS_SELL,
  },
  {
    title: 'Quotations',
    path: '/orders/quotations',
    icon: icon('solar:document-text-bold-duotone'),
    permission: PERMISSION_KEYS.POS_SELL,
  },
  {
    title: 'Orders & Invoices',
    path: '/dashboard/order/manage',
    icon: icon('solar:bill-list-bold-duotone'),
    permission: PERMISSION_KEYS.POS_SELL,
  },
  {
    title: 'Return Items',
    path: '/dashboard/order/returns',
    icon: icon('solar:rewind-back-bold-duotone'),
    permission: PERMISSION_KEYS.POS_REFUND,
  },

  // ── INVENTORY & PURCHASES ────────────────────────────────────────────
  {
    subheader: 'INVENTORY & PURCHASES',
    title: 'Stocks',
    path: '/dashboard/stocks',
    icon: icon('solar:box-bold-duotone'),
    permission: PERMISSION_KEYS.INVENTORY_MANAGE,
    children: [
      {
        title: 'Stock List',
        path: '/dashboard/products',
        permission: PERMISSION_KEYS.INVENTORY_MANAGE,
      },
      {
        title: 'Category',
        path: '/dashboard/stocks/category',
        permission: PERMISSION_KEYS.INVENTORY_MANAGE,
      },
      {
        title: 'Item Alert',
        path: '/dashboard/stocks/item-alert',
        permission: PERMISSION_KEYS.INVENTORY_MANAGE,
      },
      {
        title: 'Create Item Label',
        path: '/dashboard/stocks/create-label',
        permission: PERMISSION_KEYS.INVENTORY_MANAGE,
      },
    ],
  },
  {
    title: 'Purchases',
    path: '/purchase',
    icon: icon('solar:cart-large-2-bold-duotone'),
    permission: PERMISSION_KEYS.PURCHASE_MANAGE,
    children: [
      {
        title: 'Manage Purchase',
        path: '/purchase/manage',
        permission: PERMISSION_KEYS.PURCHASE_MANAGE,
      },
      {
        title: 'Create Purchase',
        path: '/purchase/create',
        permission: PERMISSION_KEYS.PURCHASE_MANAGE,
      },
      {
        title: 'Day-wise Purchase Report',
        path: '/dashboard/reports/daywise-purchase',
        permission: PERMISSION_KEYS.PURCHASE_MANAGE,
      },
    ],
  },
  {
    title: 'Suppliers',
    path: '/suppliers',
    icon: icon('solar:delivery-bold-duotone'),
    permission: PERMISSION_KEYS.SUPPLIER_MANAGE,
    children: [
      {
        title: 'Supplier List',
        path: '/suppliers',
        permission: PERMISSION_KEYS.SUPPLIER_MANAGE,
      },
      {
        title: 'Add Supplier',
        path: '/suppliers/add',
        permission: PERMISSION_KEYS.SUPPLIER_MANAGE,
      },
    ],
  },

  // ── SALES & FINANCE ──────────────────────────────────────────────────
  {
    subheader: 'SALES & FINANCE',
    title: 'Customers',
    path: '/dashboard/customer',
    icon: icon('solar:users-group-rounded-bold-duotone'),
    permission: PERMISSION_KEYS.CUSTOMER_MANAGE,
    children: [
      {
        title: 'Manage Customer',
        path: '/dashboard/customer/manage',
        permission: PERMISSION_KEYS.CUSTOMER_MANAGE,
      },
      {
        title: 'Add Customer',
        path: '/dashboard/customer/add',
        permission: PERMISSION_KEYS.CUSTOMER_MANAGE,
      },
    ],
  },
  {
    title: 'Expenses',
    path: '/dashboard/expenses',
    icon: icon('solar:wallet-money-bold-duotone'),
    permission: PERMISSION_KEYS.EXPENSE_MANAGE,
  },
  {
    title: 'Accounting & GL',
    path: '/accounting',
    icon: icon('solar:buildings-2-bold-duotone'),
    permission: [PERMISSION_KEYS.ACCOUNTING_MANAGE, PERMISSION_KEYS.ADMIN_ORG],
  },
  {
    title: 'Reports',
    path: '/dashboard/reports',
    icon: icon('solar:chart-2-bold-duotone'),
    permission: [
      PERMISSION_KEYS.ADMIN_ORG,
      PERMISSION_KEYS.POS_SELL,
      PERMISSION_KEYS.INVENTORY_MANAGE,
      PERMISSION_KEYS.EXPENSE_MANAGE,
    ],
    children: [
      {
        title: 'Sales Report',
        path: '/dashboard/reports/sales',
        permission: [PERMISSION_KEYS.ADMIN_ORG, PERMISSION_KEYS.POS_SELL],
      },
      {
        title: 'Customer Report',
        path: '/dashboard/reports/customer',
        permission: [PERMISSION_KEYS.ADMIN_ORG, PERMISSION_KEYS.CUSTOMER_MANAGE],
      },
      {
        title: 'Supplier Report',
        path: '/dashboard/reports/supplier',
        permission: [PERMISSION_KEYS.ADMIN_ORG, PERMISSION_KEYS.SUPPLIER_MANAGE],
      },
      {
        title: 'VAT / Tax Report',
        path: '/dashboard/reports/tax',
        permission: [PERMISSION_KEYS.ADMIN_ORG, PERMISSION_KEYS.POS_SELL],
      },
      {
        title: 'Total Stock Report',
        path: '/dashboard/reports/stock',
        permission: [PERMISSION_KEYS.ADMIN_ORG, PERMISSION_KEYS.INVENTORY_MANAGE],
      },
      {
        title: 'Expense Report',
        path: '/dashboard/reports/expense',
        permission: [PERMISSION_KEYS.ADMIN_ORG, PERMISSION_KEYS.EXPENSE_MANAGE],
      },
      {
        title: 'Day-wise Purchase Report',
        path: '/dashboard/reports/daywise-purchase',
        permission: [PERMISSION_KEYS.ADMIN_ORG, PERMISSION_KEYS.PURCHASE_MANAGE],
      },
      {
        title: 'Top Selling Products',
        path: '/dashboard/reports/top-sales',
        permission: [PERMISSION_KEYS.ADMIN_ORG, PERMISSION_KEYS.POS_SELL],
      },
      {
        title: 'Sales Returns',
        path: '/dashboard/reports/return',
        permission: [PERMISSION_KEYS.ADMIN_ORG, PERMISSION_KEYS.POS_REFUND],
      },
    ],
  },

  // ── SYSTEM & SETTINGS ────────────────────────────────────────────────
  {
    subheader: 'SYSTEM & SETTINGS',
    title: 'Administration',
    path: '/administration',
    icon: icon('solar:shield-user-bold-duotone'),
    permission: [
      PERMISSION_KEYS.ADMIN_USERS,
      PERMISSION_KEYS.ADMIN_ROLES,
      PERMISSION_KEYS.ADMIN_ORG,
      PERMISSION_KEYS.ADMIN_LICENSE,
    ],
    children: [
      {
        title: 'User Management',
        path: '/administration/users',
        permission: PERMISSION_KEYS.ADMIN_USERS,
      },
      {
        title: 'Roles & Permissions',
        path: '/administration/roles',
        permission: PERMISSION_KEYS.ADMIN_ROLES,
      },
      {
        title: 'Company Master',
        path: '/administration/company-master',
        permission: PERMISSION_KEYS.ADMIN_ORG,
      },
      {
        title: 'License & Activation',
        path: '/administration/license',
        permission: PERMISSION_KEYS.ADMIN_LICENSE,
      },
      {
        title: 'Terminal Settings',
        path: '/dashboard/settings/terminal',
        permission: PERMISSION_KEYS.ADMIN_ORG,
      },
      {
        title: 'Terminal List',
        path: '/dashboard/settings/terminal-list',
        permission: PERMISSION_KEYS.ADMIN_ORG,
      },
      {
        title: 'Cashier Shifts',
        path: '/dashboard/settings/cashier-shifts',
        permission: PERMISSION_KEYS.ADMIN_ORG,
      },
      {
        title: 'General Master',
        path: '/administration/general-master',
        permission: PERMISSION_KEYS.ADMIN_ORG,
      },
      {
        title: 'Database Backup',
        path: '/dashboard/database-backup',
        permission: PERMISSION_KEYS.ADMIN_ORG,
      },
    ],
  },
  {
    title: 'Store',
    path: '/dashboard/store/categories',
    icon: icon('solar:shop-2-bold-duotone'),
    permission: [PERMISSION_KEYS.STORE_MANAGE, PERMISSION_KEYS.ADMIN_ORG],
    children: [
      {
        title: 'Store Launcher',
        path: '/administration/store-launcher',
        permission: [PERMISSION_KEYS.STORE_MANAGE, PERMISSION_KEYS.ADMIN_ORG],
      },
      {
        title: 'Store Categories',
        path: '/dashboard/store/categories',
        permission: [PERMISSION_KEYS.STORE_MANAGE, PERMISSION_KEYS.ADMIN_ORG],
      },
      {
        title: 'Store Products',
        path: '/dashboard/store/products',
        permission: [PERMISSION_KEYS.STORE_MANAGE, PERMISSION_KEYS.ADMIN_ORG],
      },
    ],
  },
  {
    title: 'Offline Data',
    path: '/dashboard/offline',
    icon: icon('solar:cloud-cross-bold-duotone'),
  },
  {
    title: 'About',
    path: '/dashboard/about',
    icon: icon('solar:info-circle-bold-duotone'),
  },
];
