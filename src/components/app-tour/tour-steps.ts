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
 * Date: 2026-12-14
 */

import { PERMISSION_KEYS } from 'src/auth/auth-service';

// ----------------------------------------------------------------------

export type TourPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export type TourStep = {
  id: string;
  category: string;
  title: string;
  description: string;
  highlights?: string[];
  route?: string;
  target?: string;
  fallbackTarget?: string;
  placement?: TourPlacement;
  permission?: string | string[];
};

export const APP_TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    category: 'Getting Started',
    title: 'Welcome to Umbrella POS',
    description:
      'Let’s take a quick interactive walkthrough of how Umbrella POS works—from ringing up sales at the register to tracking inventory, purchases, and financial reports.',
    highlights: [
      'Use Next / Back or your keyboard arrow keys (← →) to step through',
      'Press Esc anytime to pause or exit the tour',
      'Replay this tour anytime from the Guided Tour icon in the top bar',
    ],
    route: '/dashboard',
    placement: 'center',
  },
  {
    id: 'sidebar-nav',
    category: 'Navigation',
    title: 'Main Navigation Sidebar',
    description:
      'All modules are organized into four clear sections: Workspace (POS & Orders), Inventory & Purchases, Sales & Finance, and System & Settings.',
    highlights: [
      'Click the arrow button in the top-left to collapse or expand the sidebar',
      'Use Alt + 1 through Alt + 0 to jump directly to major modules',
    ],
    route: '/dashboard',
    target: '[data-tour="sidebar-nav"]',
    fallbackTarget: '[data-tour="mobile-menu-btn"]',
    placement: 'right',
  },
  {
    id: 'header-tools',
    category: 'Quick Tools',
    title: 'Header Utilities & Shortcuts',
    description:
      'Your top bar keeps essential tools one click away across every screen.',
    highlights: [
      'Offline Indicator shows live sync status with the server',
      'Global Search (Ctrl + K) & Keyboard Shortcuts (?) speed up daily work',
      'Notifications & Account menu let you switch profiles or sign out',
    ],
    route: '/dashboard',
    target: '[data-tour="header-tools"]',
    placement: 'bottom',
  },
  {
    id: 'dashboard-controls',
    category: 'Workspace',
    title: 'Operations & Business Dashboard',
    description:
      'Monitor real-time revenue, profit margins, tender breakdowns, and low-stock alerts at a glance.',
    highlights: [
      'Switch between Admin Executive View and Cashier Shift View',
      'Filter by Today, Last 7 Days, This Month, or a custom date range',
      'Export CSV reports or launch the POS Register with one click',
    ],
    route: '/dashboard',
    target: '[data-tour="dashboard-controls"]',
    placement: 'bottom',
  },
  {
    id: 'pos-register-header',
    category: 'POS Register',
    title: 'POS Register & Checkout',
    description:
      'Built for fast counter billing with barcode auto-add, ZATCA Phase 2 compliance, and instant thermal/A4 receipt printing.',
    highlights: [
      'Supports both Retail Simplified (0200000) and Corporate B2B (0100000) invoices',
      'Press F8 to Hold an active cart and F9 to Recall it later',
    ],
    route: '/orders/create',
    target: '[data-tour="pos-register-header"]',
    placement: 'bottom',
    permission: PERMISSION_KEYS.POS_SELL,
  },
  {
    id: 'pos-register-tabs',
    category: 'POS Register',
    title: 'Multi-Tab Customer Sessions',
    description:
      'Serve multiple walk-in or B2B customers in parallel without losing anyone’s cart.',
    highlights: [
      'Open new order tabs with the + button and switch freely between them',
      'Use F2 to focus barcode/item search and Ctrl + Enter to complete checkout',
    ],
    route: '/orders/create',
    target: '[data-tour="pos-register-tabs"]',
    placement: 'bottom',
    permission: PERMISSION_KEYS.POS_SELL,
  },
  {
    id: 'orders-manage',
    category: 'Sales & Orders',
    title: 'Orders, Quotations & Returns',
    description:
      'Review completed sales, convert price quotations into invoices, or process customer returns and credit notes.',
    highlights: [
      'Search invoices by number, customer, date, or payment method',
      'Reprint thermal receipts or A4 tax invoices anytime',
    ],
    route: '/dashboard/order/manage',
    target: '[data-tour="orders-kpis"]',
    placement: 'bottom',
    permission: PERMISSION_KEYS.POS_SELL,
  },
  {
    id: 'inventory-stocks',
    category: 'Inventory',
    title: 'Stock List, Alerts & Labels',
    description:
      'Keep your product catalog, barcodes, pricing, and stock quantities accurate across every category.',
    highlights: [
      'Monitor low-stock items under Item Alert before you run out',
      'Generate and print custom barcode labels directly from Create Item Label',
    ],
    route: '/dashboard/products',
    target: '[data-tour="stocks-header"]',
    placement: 'bottom',
    permission: PERMISSION_KEYS.INVENTORY_MANAGE,
  },
  {
    id: 'purchases',
    category: 'Purchases',
    title: 'Supplier Purchases & Replenishment',
    description:
      'Record incoming supplier bills to automatically update stock levels and track cost of goods.',
    highlights: [
      'Create new purchase orders and link them to registered suppliers',
      'Track day-wise purchase totals and supplier balances',
    ],
    route: '/purchase/manage',
    target: '[data-tour="purchases-toolbar"]',
    placement: 'bottom',
    permission: PERMISSION_KEYS.PURCHASE_MANAGE,
  },
  {
    id: 'reports',
    category: 'Analytics',
    title: 'Business, VAT & Stock Reports',
    description:
      'Make data-driven decisions with dedicated reports for Sales, VAT/Tax, Top Selling Products, Expenses, and Stock Valuation.',
    highlights: [
      'Filter by date range, cashier, customer, or supplier',
      'Print or export financial summaries for bookkeeping',
    ],
    route: '/dashboard/reports/sales',
    target: '[data-tour="reports-kpis"]',
    placement: 'bottom',
    permission: [
      PERMISSION_KEYS.ADMIN_ORG,
      PERMISSION_KEYS.POS_SELL,
      PERMISSION_KEYS.INVENTORY_MANAGE,
      PERMISSION_KEYS.EXPENSE_MANAGE,
    ],
  },
  {
    id: 'complete',
    category: 'All Set',
    title: 'You’re Ready to Start!',
    description:
      'That covers the core workflow of Umbrella POS. Jump into the POS Register to make your first sale, or explore any module from the sidebar.',
    highlights: [
      'Click the Guided Tour icon in the top bar whenever you want a refresher',
      'Press ? anytime to view all keyboard shortcuts',
    ],
    route: '/dashboard',
    placement: 'center',
  },
];
