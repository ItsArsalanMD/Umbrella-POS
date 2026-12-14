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

const isValidCompanyId = (id?: string | number | null): boolean => {
  if (id === undefined || id === null) return false;
  const str = String(id).trim();
  if (
    !str ||
    str === '0' ||
    str === 'null' ||
    str === 'undefined' ||
    str === 'NaN' ||
    str === 'All'
  ) {
    return false;
  }
  const num = Number(str);
  return !Number.isNaN(num) && num > 0;
};

const getStoredCompanyId = (companyId?: string | number | null): string | number => {
  if (isValidCompanyId(companyId)) {
    return companyId!;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = localStorage.getItem('companyId');
    if (isValidCompanyId(stored)) return stored!;
  }
  return 1;
};

export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/Auth/login',
    REGISTER: '/api/Auth/register',
    LOGOUT: '/api/Auth/logout',
    REFRESH: '/api/Auth/refresh-token',
    ME: '/api/Auth/me',
    FORGOT_PASSWORD_VERIFY_EMAIL: '/api/Auth/forgot-password/verify-email',
    FORGOT_PASSWORD_RESET: '/api/Auth/forgot-password/reset-password',
  },
  DASHBOARD: {
    SUMMARY: '/api/reports/dashboard-summary',
  },
  POS: {
    BOOTSTRAP: '/api/Pos/bootstrap',
    HELD_CARTS: '/api/Pos/held-carts',
    HELD_CART_DELETE: (id: string | number) => `/api/Pos/held-carts/${id}`,
    RECALL_HELD_CART: (id: string | number) => `/api/Pos/held-carts/${id}/recall`,
  },
  QUOTATION: {
    LIST: '/api/Quotations',
    DETAILS: (id: string | number) => `/api/Quotations/${id}`,
    CREATE: '/api/Quotations',
    UPDATE: (id: string | number) => `/api/Quotations/${id}`,
    DELETE: (id: string | number) => `/api/Quotations/${id}`,
    CONVERT_TO_ORDER: (id: string | number) => `/api/Quotations/${id}/convert-to-order`,
  },
  ZATCA: {
    VALIDATE_PROFILE: '/api/zatca/validate-profile',
    ISSUE: '/api/zatca/issue',
    DOCS: '/api/zatca/docs',
    DOC_BY_ID: (idOrUuid: string) => `/api/zatca/docs/${encodeURIComponent(idOrUuid)}`,
    DOC_BY_ORDER: (orderId: string | number) => `/api/zatca/docs/by-order/${orderId}`,
    DOC_BY_ORDER_NUMBER: (orderNumber: string) =>
      `/api/zatca/order-number/${encodeURIComponent(orderNumber)}`,
    DOC_XML: (idOrUuid: string) => `/api/zatca/docs/${encodeURIComponent(idOrUuid)}/xml`,
    REPORT: (idOrUuid: string) => `/api/zatca/docs/${encodeURIComponent(idOrUuid)}/report`,
    VERIFY_CHAIN: '/api/zatca/verify-chain',
    QR_PREVIEW: '/api/zatca/qr-preview',
  },
  ACCOUNTING: {
    SUMMARY: '/api/accounting/summary',
    DASHBOARD: '/api/accounting/summary',
    ACCOUNT_GROUPS: '/api/accounting/account-groups',
    ACCOUNTS: '/api/accounting/accounts',
    ACCOUNT_BY_ID: (id: string) => `/api/accounting/accounts/${id}`,
    JOURNALS: '/api/accounting/journals',
    JOURNAL_BY_ID: (id: string) => `/api/accounting/journals/${id}`,
    REVERSE_JOURNAL: (id: string) => `/api/accounting/journals/${id}/reverse`,
    AGING: '/api/accounting/aging',
    TRIAL_BALANCE: '/api/accounting/reports/trial-balance',
    PROFIT_AND_LOSS: '/api/accounting/reports/profit-and-loss',
    BALANCE_SHEET: '/api/accounting/reports/balance-sheet',
    VAT_RETURN: '/api/accounting/reports/vat-return',
    PERIODS: '/api/accounting/periods',
    CLOSE_PERIOD: (id: string) => `/api/accounting/periods/${id}/close`,
    REOPEN_PERIOD: (id: string) => `/api/accounting/periods/${id}/reopen`,
    BANK_LINES: '/api/accounting/bank-lines',
    BANK_AUTO_MATCH: '/api/accounting/bank-lines/auto-match',
    BANK_MATCH: (id: string) => `/api/accounting/bank-lines/${id}/match`,
    OUTBOX: '/api/accounting/outbox',
    OUTBOX_DRAIN: '/api/accounting/outbox/drain',
  },
  LICENSE: {
    STATUS: '/api/License/status',
    ACTIVATE: '/api/License/activate',
    GENERATE: '/api/License/generate',
    RENEW: '/api/License/renew',
    INSTALLATIONS: '/api/License/installations',
    DEACTIVATE_INSTALLATION: (installationId: string) =>
      `/api/License/installations/${encodeURIComponent(installationId)}/deactivate`,
    HEARTBEAT: '/api/License/heartbeat',
  },
  USER: {
    LIST: (companyId: string | number) => `/api/Users/${companyId}`,
    DETAILS: (id: string | number, companyId: string | number) => `/api/Users/${id}/${companyId}`,
    CREATE: (companyId: string | number) => `/api/Users/${companyId}`,
    UPDATE: (id: string | number, companyId: string | number) => `/api/Users/${id}/${companyId}`,
    DELETE: (id: string | number, companyId: string | number) => `/api/Users/${id}/${companyId}`,
    ASSIGNABLE_ROLES: '/api/Users/assignable-roles',
    ASSIGNABLE_COMPANIES: '/api/Users/assignable-companies',
    CURRENT_COMPANY: '/api/Users/current-company',
    ASSIGN_ROLE: '/api/Users/assign-role',
    PROFILE: '/api/user/profile',
    UPDATE_PROFILE: '/api/user/update',
  },
  ROLE: {
    LIST: '/api/Users/assignable-roles',
    LIST_ALL: '/api/roles',
    DETAILS: (id: string | number) => `/api/roles/${id}`,
    CREATE: '/api/roles/create',
    CREATE_V2: '/api/roles',
    UPDATE: (id: string | number) => `/api/roles/${id}`,
    DELETE: (id: string | number) => `/api/roles/${id}`,
    ASSIGN: '/api/roles/assign',
    UPDATE_PERMISSIONS: (id: string | number) => `/api/roles/${id}/permissions`,
    PERMISSIONS_CATALOG: '/api/roles/permissions-catalog',
  },
  COMPANY: {
    LIST: '/api/companies',
    CREATE: '/api/companies',
    DETAILS: (id: string | number) => `/api/companies/${id}`,
    UPDATE: (id: string | number) => `/api/companies/${id}`,
    DELETE: (id: string | number) => `/api/companies/${id}`,
    TAX_PROFILE: (id: string | number) => `/api/companies/${id}`,
    UPDATE_CURRENCY: (id: string | number) => `/api/companies/${id}/currency`,
  },
  CUSTOMER: {
    LIST: (companyId?: string | number | null) =>
      `/api/Customers/${getStoredCompanyId(companyId)}`,
    WALK_IN: (companyId?: string | number | null) =>
      `/api/Customers/walk-in/${getStoredCompanyId(companyId)}`,
    DETAILS: (id: string | number, companyId?: string | number | null) =>
      `/api/Customers/${id}/${getStoredCompanyId(companyId)}`,
    CREATE: (companyId?: string | number | null) =>
      `/api/Customers/${getStoredCompanyId(companyId)}`,
    UPDATE: (id: string | number, companyId?: string | number | null) =>
      `/api/Customers/${id}/${getStoredCompanyId(companyId)}`,
    DELETE: (id: string | number, companyId?: string | number | null) =>
      `/api/Customers/${id}/${getStoredCompanyId(companyId)}`,
  },
  SUPPLIER: {
    LIST: (companyId?: string | number | null) =>
      `/api/Suppliers/${getStoredCompanyId(companyId)}`,
    DETAILS: (id: string | number, companyId?: string | number | null) =>
      `/api/Suppliers/${id}/${getStoredCompanyId(companyId)}`,
    CREATE: (companyId?: string | number | null) =>
      `/api/Suppliers/${getStoredCompanyId(companyId)}`,
    UPDATE: (id: string | number, companyId?: string | number | null) =>
      `/api/Suppliers/${id}/${getStoredCompanyId(companyId)}`,
    DELETE: (id: string | number, companyId?: string | number | null) =>
      `/api/Suppliers/${id}/${getStoredCompanyId(companyId)}`,
  },
  STOCK: {
    LIST: (companyId?: string | number | null) =>
      `/api/Stocks/${getStoredCompanyId(companyId)}`,
    DETAILS: (productId: string | number, companyId?: string | number | null) =>
      `/api/Stocks/${productId}/${getStoredCompanyId(companyId)}`,
    CREATE: (companyId?: string | number | null) =>
      `/api/Stocks/${getStoredCompanyId(companyId)}`,
    UPDATE: (productId: string | number, companyId?: string | number | null) =>
      `/api/Stocks/${productId}/${getStoredCompanyId(companyId)}`,
    DELETE: (productId: string | number, companyId?: string | number | null) =>
      `/api/Stocks/${productId}/${getStoredCompanyId(companyId)}`,
    LOW_STOCK: (companyId?: string | number | null) =>
      `/api/Stocks/low-stock/${getStoredCompanyId(companyId)}`,
    EXPIRED: (companyId?: string | number | null) =>
      `/api/Stocks/expired/${getStoredCompanyId(companyId)}`,
    EXPIRING: (companyId?: string | number | null) =>
      `/api/Stocks/expiring/${getStoredCompanyId(companyId)}`,
    BULK_IMPORT: (companyId?: string | number | null) =>
      `/api/Stocks/bulk-import/${getStoredCompanyId(companyId)}`,
    LOOKUP: '/api/Stocks/lookup',
    STANDARD_UNITS: '/api/Stocks/standard-units',
    FALLBACK_PRODUCTS: '/api/products',
  },
  CATEGORY: {
    LIST: (companyId?: string | number | null) =>
      `/api/Categories/${getStoredCompanyId(companyId)}`,
    DETAILS: (id: string | number, companyId?: string | number | null) =>
      `/api/Categories/${id}/${getStoredCompanyId(companyId)}`,
    CREATE: (companyId?: string | number | null) =>
      `/api/Categories/${getStoredCompanyId(companyId)}`,
    UPDATE: (id: string | number, companyId?: string | number | null) =>
      `/api/Categories/${id}/${getStoredCompanyId(companyId)}`,
    DELETE: (id: string | number, companyId?: string | number | null) =>
      `/api/Categories/${id}/${getStoredCompanyId(companyId)}`,
  },
  BARCODE: {
    GENERATE: '/api/Barcode/generate',
    LABEL_DATA: '/api/Barcode/label-data',
  },
  PURCHASE: {
    LIST: (companyId?: string | number | null) =>
      `/api/Purchases/${getStoredCompanyId(companyId)}`,
    DETAILS: (id: string | number, companyId?: string | number | null) =>
      `/api/Purchases/${id}/${getStoredCompanyId(companyId)}`,
    CREATE: (companyId?: string | number | null) =>
      `/api/Purchases/${getStoredCompanyId(companyId)}`,
    UPDATE: (id: string | number, companyId?: string | number | null) =>
      `/api/Purchases/${id}/${getStoredCompanyId(companyId)}`,
    DELETE: (id: string | number, companyId?: string | number | null) =>
      `/api/Purchases/${id}/${getStoredCompanyId(companyId)}`,
    PRODUCT_LOOKUP: (productId: string | number, companyId?: string | number | null) =>
      `/api/Purchases/product-lookup/${productId}/${getStoredCompanyId(companyId)}`,
  },
  ORDER: {
    LIST: (companyId?: string | number | null) =>
      `/api/Orders/${getStoredCompanyId(companyId)}`,
    LIST_QUERY: '/api/orders',
    DETAILS: (id: string | number, companyId?: string | number | null) =>
      `/api/Orders/${id}/${getStoredCompanyId(companyId)}`,
    CREATE: (companyId?: string | number | null) =>
      `/api/Orders/${getStoredCompanyId(companyId)}`,
    UPDATE: (id: string | number, companyId?: string | number | null) =>
      `/api/Orders/${id}/${getStoredCompanyId(companyId)}`,
    DELETE: (id: string | number, companyId?: string | number | null) =>
      `/api/Orders/${id}/${getStoredCompanyId(companyId)}`,
    DEBIT_NOTE: (id: string | number) => `/api/orders/${id}/debit-note`,
    UPDATE_STATUS: (id: string | number) => `/api/orders/${id}/status`,
    KPIS: '/api/orders/kpis',
    EXPORT: '/api/orders/export',
  },
  RETURN: {
    LIST: (companyId?: string | number | null) =>
      `/api/ReturnItems/${getStoredCompanyId(companyId)}`,
    DETAILS: (id: string | number, companyId?: string | number | null) =>
      `/api/ReturnItems/${id}/${getStoredCompanyId(companyId)}`,
    CREATE: (companyId?: string | number | null) =>
      `/api/ReturnItems/${getStoredCompanyId(companyId)}`,
    BATCH: (companyId?: string | number | null) =>
      `/api/ReturnItems/batch/${getStoredCompanyId(companyId)}`,
    DELETE: (id: string | number, companyId?: string | number | null) =>
      `/api/ReturnItems/${id}/${getStoredCompanyId(companyId)}`,
    BY_ORDER: (orderId: string | number, companyId?: string | number | null) =>
      `/api/ReturnItems/byorder/${orderId}/${getStoredCompanyId(companyId)}`,
  },
  EXPENSE: {
    LIST: (companyId?: string | number | null) =>
      `/api/Expenses/${getStoredCompanyId(companyId)}`,
    CATEGORIES: (genCode: string, companyId?: string | number | null) =>
      `/api/GeneralMaster/code/${genCode}?companyId=${getStoredCompanyId(companyId)}&includeInactive=false`,
    DETAILS: (id: string | number, companyId?: string | number | null) =>
      `/api/Expenses/${id}/${getStoredCompanyId(companyId)}`,
    CREATE: (companyId?: string | number | null) =>
      `/api/Expenses/${getStoredCompanyId(companyId)}`,
    UPDATE: (id: string | number, companyId?: string | number | null) =>
      `/api/Expenses/${id}/${getStoredCompanyId(companyId)}`,
    DELETE: (id: string | number, companyId?: string | number | null) =>
      `/api/Expenses/${id}/${getStoredCompanyId(companyId)}`,
    ATTACHMENT: (id: string | number, companyId?: string | number | null) =>
      `/api/Expenses/${id}/attachment/${getStoredCompanyId(companyId)}`,
  },
  REPORT: {
    DASHBOARD_SUMMARY: '/api/reports/dashboard-summary',
    DASHBOARD: '/api/reports/dashboard',
    DASHBOARD_EXPORT: '/api/reports/dashboard/export',
    SALES: '/api/reports/sales',
    CUSTOMER: '/api/reports/customer-report',
    SUPPLIER: '/api/reports/supplier-report',
    TAX: '/api/reports/tax',
    TOTAL_STOCK: '/api/reports/total-stock',
    EXPENSE: '/api/reports/expense-report',
    DAYWISE_PURCHASE: '/api/reports/daywise-purchases',
    TOP_PRODUCTS: '/api/reports/top-products',
    RETURNS: '/api/reports/returns',
  },
  TERMINAL: {
    GET_ALL: (companyId?: string | number | null) =>
      `/api/TerminalLocations/${getStoredCompanyId(companyId)}`,
    CREATE_OR_UPDATE: (companyId?: string | number | null) =>
      `/api/TerminalLocations/${getStoredCompanyId(companyId)}`,
    DETAILS: (id: string | number, companyId?: string | number | null) =>
      `/api/TerminalLocations/${id}/${getStoredCompanyId(companyId)}`,
    UPDATE: (id: string | number, companyId?: string | number | null) =>
      `/api/TerminalLocations/${id}/${getStoredCompanyId(companyId)}`,
    DELETE: (id: string | number, companyId?: string | number | null) =>
      `/api/TerminalLocations/${id}/${getStoredCompanyId(companyId)}`,
  },
  CASHIER_SHIFT: {
    LIST: (companyId?: string | number | null) =>
      `/api/CashierShifts/${getStoredCompanyId(companyId)}`,
    ACTIVE: (companyId?: string | number | null) =>
      `/api/CashierShifts/active/${getStoredCompanyId(companyId)}`,
    START: (companyId?: string | number | null) =>
      `/api/CashierShifts/start/${getStoredCompanyId(companyId)}`,
    END: (companyId?: string | number | null) =>
      `/api/CashierShifts/end/${getStoredCompanyId(companyId)}`,
    DETAILS: (id: string | number, companyId?: string | number | null) =>
      `/api/CashierShifts/${id}/${getStoredCompanyId(companyId)}`,
  },
  DATABASE_BACKUP: {
    INFO: '/api/DatabaseBackup/info',
    DOWNLOAD: '/api/DatabaseBackup/download',
    EXPORT_JSON: '/api/DatabaseBackup/export-json',
  },
  UPLOAD: {
    IMAGE: '/api/Upload',
  },
  STORE: {
    GET: (companyId: string | number) => `/api/Stores/${getStoredCompanyId(companyId)}`,
    CREATE: '/api/Stores',
    UPDATE: '/api/Stores',
    DELETE: (companyId: string | number) => `/api/Stores/${getStoredCompanyId(companyId)}`,
    CHECK_SUBDOMAIN: '/api/Stores/check-subdomain',
    BY_SUBDOMAIN: (subdomain: string) => `/api/Stores/subdomain/${encodeURIComponent(subdomain)}`,
    PUBLISH: (companyId: string | number) => `/api/Stores/${getStoredCompanyId(companyId)}/publish`,
  },
  STORE_CATEGORY: {
    BY_STORE: (storeId: string | number) => `/api/StoreCategories/store/${storeId}`,
    DETAILS: (id: string | number) => `/api/StoreCategories/${id}`,
    CREATE: '/api/StoreCategories',
    UPDATE: (id: string | number) => `/api/StoreCategories/${id}`,
    DELETE: (id: string | number) => `/api/StoreCategories/${id}`,
    SUBCATEGORIES: (categoryId: string | number) =>
      `/api/StoreCategories/${categoryId}/subcategories`,
    SUBCATEGORY_DETAILS: (id: string | number) => `/api/StoreCategories/subcategories/${id}`,
    CREATE_SUBCATEGORY: '/api/StoreCategories/subcategories',
    UPDATE_SUBCATEGORY: (id: string | number) => `/api/StoreCategories/subcategories/${id}`,
    DELETE_SUBCATEGORY: (id: string | number) => `/api/StoreCategories/subcategories/${id}`,
  },
  STORE_PRODUCT: {
    BY_STORE: (storeId: string | number) => `/api/StoreProducts/store/${storeId}`,
    DETAILS: (id: string | number) => `/api/StoreProducts/${id}`,
    BY_SLUG: (storeId: string | number, slug: string) =>
      `/api/StoreProducts/store/${storeId}/slug/${encodeURIComponent(slug)}`,
    CREATE: '/api/StoreProducts',
    UPDATE: (id: string | number) => `/api/StoreProducts/${id}`,
    DELETE: (id: string | number) => `/api/StoreProducts/${id}`,
    TOGGLE_PUBLISH: (id: string | number) => `/api/StoreProducts/${id}/toggle-publish`,
    TOGGLE_FEATURED: (id: string | number) => `/api/StoreProducts/${id}/toggle-featured`,
    UPLOAD_IMAGE: (id: string | number) => `/api/StoreProducts/${id}/images/upload`,
    ADD_IMAGE: (id: string | number) => `/api/StoreProducts/${id}/images`,
    DELETE_IMAGE: (id: string | number, imageId: string | number) =>
      `/api/StoreProducts/${id}/images/${imageId}`,
    REORDER_IMAGES: (id: string | number) => `/api/StoreProducts/${id}/images/reorder`,
  },
};
