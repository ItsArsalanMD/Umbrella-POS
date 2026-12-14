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
import axiosInstance from 'src/utils/axios';

export interface DashboardSummary {
  todaySales: number;
  todayOrdersCount: number;
  monthlySales: number;
  monthlyOrdersCount: number;
  totalSales: number;
  totalPurchases: number;
  totalProfit: number;
  lowStockCount: number;
  totalCustomers: number;
  totalProducts: number;
  salesTrend: {
    period: string;
    salesAmount: number;
    profitAmount: number;
    orderCount: number;
  }[];
  recentOrders: {
    orderId: number;
    orderNumber: string;
    orderDate: string;
    customerName: string;
    totalPayable: number;
    paymentType: string;
    paymentStatus: string;
  }[];
}

export interface SalesReportItem {
  orderId: number;
  orderNumber: string;
  orderDate: string;
  customerId: number;
  customerName: string;
  paymentType: string;
  totalPayable: number;
  paidAmount: number;
  dueAmount: number;
  totalDiscount: number;
  totalTax: number;
  profit: number;
  itemsCount: number;
}

export interface SalesReportResponse {
  totalSalesAmount: number;
  totalDiscountAmount: number;
  totalTaxAmount: number;
  totalProfitAmount: number;
  totalPaidAmount: number;
  totalDueAmount: number;
  totalOrders: number;
  orders: SalesReportItem[];
}

export interface TaxReportItem {
  orderId: number;
  orderNumber: string;
  orderDate: string;
  customerName: string;
  taxType?: string;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  vat: number;
  cess: number;
  totalTax: number;
  totalPayable: number;
}

export interface TaxReportResponse {
  totalTaxableAmount: number;
  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalVAT: number;
  totalCess: number;
  grandTotalTax: number;
  items: TaxReportItem[];
}

export interface TopProductItem {
  productId: string;
  productName: string;
  categoryName: string;
  totalQuantitySold: number;
  totalRevenue: number;
  totalProfit: number;
}

export interface ReturnReportItem {
  returnId: number;
  orderId: number;
  returnDate?: string;
  productId: string;
  productName: string;
  quantity: number;
  retailPrice: number;
  totalRefund: number;
  receivedBy: string;
  customerName: string;
  note: string;
}

export interface ReturnReportResponse {
  totalRefundAmount: number;
  totalReturnedQuantity: number;
  totalReturnRecords: number;
  items: ReturnReportItem[];
}

export interface TotalStockReportItem {
  itemCode: string;
  hsnSac: string;
  productName: string;
  category: string;
  rackNo: string;
  currentQty: number;
  costPrice: number;
  salePrice: number;
  stockValue: number;
}

export interface TotalStockReportResponse {
  totalStockQuantity: number;
  totalStockValue: number;
  totalItemsCount: number;
  items: TotalStockReportItem[];
}

export interface ExpenseReportItem {
  id: number;
  date: string;
  category: string;
  amount: number;
  remarks: string;
}

export interface ExpenseReportResponse {
  totalExpenseAmount: number;
  totalRecordsCount: number;
  items: ExpenseReportItem[];
}

export interface DayWisePurchaseReportItem {
  date: string;
  supplier: string;
  purchaseInvoiceNo: string;
  itemCode: string;
  hsn: string;
  productName: string;
  qty: number;
  rate: number;
  gstAmount: number;
  total: number;
}

export interface DayWisePurchaseReportGroup {
  date: string;
  groupTotal: number;
  groupGstTotal: number;
  items: DayWisePurchaseReportItem[];
}

export interface DayWisePurchaseReportResponse {
  totalPurchaseAmount: number;
  totalGstAmount: number;
  totalQuantity: number;
  groupedByDate: DayWisePurchaseReportGroup[];
}

export interface CustomerReportItem {
  customerId: number;
  customerName: string;
  phone?: string;
  emailAddress?: string;
  city?: string;
  gstin?: string;
  status: string;
  totalOrders: number;
  totalSales: number;
  totalPaid: number;
  totalDue: number;
  lastOrderDate?: string;
}

export interface CustomerReportResponse {
  totalCustomers: number;
  totalSalesAmount: number;
  totalPaidAmount: number;
  totalDueAmount: number;
  items: CustomerReportItem[];
}

export interface SupplierReportItem {
  supplierId: number;
  supplierName: string;
  companyName?: string;
  phone?: string;
  emailAddress?: string;
  city?: string;
  gstin?: string;
  status: string;
  totalPurchases: number;
  totalPurchaseAmount: number;
  totalPaid: number;
  totalDue: number;
  lastPurchaseDate?: string;
}

export interface SupplierReportResponse {
  totalSuppliers: number;
  totalPurchaseAmount: number;
  totalPaidAmount: number;
  totalDueAmount: number;
  items: SupplierReportItem[];
}

export const reportService = {
  getDashboardSummary: async (companyId?: number | string | null): Promise<DashboardSummary> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const params = currentCompId ? { companyId: currentCompId } : undefined;
    const response = await axiosInstance.get('/api/reports/dashboard-summary', { params });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getSalesReport: async (params?: {
    companyId?: number | string | null;
    startDate?: string;
    endDate?: string;
    customerId?: number;
    paymentType?: string;
    period?: 'monthly' | 'quarterly' | 'yearly';
  }): Promise<SalesReportResponse> => {
    const currentCompId = params?.companyId ?? localStorage.getItem('companyId');
    const finalParams = {
      ...params,
      ...(currentCompId ? { companyId: currentCompId } : {}),
    };
    const response = await axiosInstance.get('/api/reports/sales', { params: finalParams });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getTaxReport: async (params?: {
    companyId?: number | string | null;
    startDate?: string;
    endDate?: string;
  }): Promise<TaxReportResponse> => {
    const currentCompId = params?.companyId ?? localStorage.getItem('companyId');
    const finalParams = {
      ...params,
      ...(currentCompId ? { companyId: currentCompId } : {}),
    };
    const response = await axiosInstance.get('/api/reports/tax', { params: finalParams });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getTopProducts: async (params?: {
    companyId?: number | string | null;
    limit?: number;
    order?: 'asc' | 'desc';
    period?: 'monthly' | 'quarterly' | 'yearly' | 'custom';
    startDate?: string;
    endDate?: string;
    sortBy?: 'quantity' | 'revenue' | 'profit';
  }): Promise<TopProductItem[]> => {
    const currentCompId = params?.companyId ?? localStorage.getItem('companyId');
    const finalParams = {
      ...params,
      ...(currentCompId ? { companyId: currentCompId } : {}),
    };
    const response = await axiosInstance.get('/api/reports/top-products', { params: finalParams });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getReturnsReport: async (params?: {
    companyId?: number | string | null;
    startDate?: string;
    endDate?: string;
  }): Promise<ReturnReportResponse> => {
    const currentCompId = params?.companyId ?? localStorage.getItem('companyId');
    const finalParams = {
      ...params,
      ...(currentCompId ? { companyId: currentCompId } : {}),
    };
    const response = await axiosInstance.get('/api/reports/returns', { params: finalParams });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getTotalStockReport: async (params?: {
    companyId?: number | string | null;
    categoryId?: number;
    lowStockOnly?: boolean;
  }): Promise<TotalStockReportResponse> => {
    const currentCompId = params?.companyId ?? localStorage.getItem('companyId');
    const finalParams = {
      ...params,
      ...(currentCompId ? { companyId: currentCompId } : {}),
    };
    const response = await axiosInstance.get('/api/reports/total-stock', { params: finalParams });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getExpenseReport: async (params?: {
    companyId?: number | string | null;
    startDate?: string;
    endDate?: string;
    category?: string;
  }): Promise<ExpenseReportResponse> => {
    const currentCompId = params?.companyId ?? localStorage.getItem('companyId');
    const finalParams = {
      ...params,
      ...(currentCompId ? { companyId: currentCompId } : {}),
    };
    const response = await axiosInstance.get('/api/reports/expense-report', { params: finalParams });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getDayWisePurchaseReport: async (params?: {
    companyId?: number | string | null;
    startDate?: string;
    endDate?: string;
    supplierId?: number;
  }): Promise<DayWisePurchaseReportResponse> => {
    const currentCompId = params?.companyId ?? localStorage.getItem('companyId');
    const finalParams = {
      ...params,
      ...(currentCompId ? { companyId: currentCompId } : {}),
    };
    const response = await axiosInstance.get('/api/reports/daywise-purchases', { params: finalParams });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getCustomerReport: async (params?: {
    companyId?: number | string | null;
    startDate?: string;
    endDate?: string;
    customerId?: number;
    hasDueOnly?: boolean;
    search?: string;
  }): Promise<CustomerReportResponse> => {
    const currentCompId = params?.companyId ?? localStorage.getItem('companyId');
    const finalParams = {
      ...params,
      ...(currentCompId ? { companyId: currentCompId } : {}),
    };
    const response = await axiosInstance.get('/api/reports/customer-report', { params: finalParams });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getSupplierReport: async (params?: {
    companyId?: number | string | null;
    startDate?: string;
    endDate?: string;
    supplierId?: number;
    hasDueOnly?: boolean;
    search?: string;
  }): Promise<SupplierReportResponse> => {
    const currentCompId = params?.companyId ?? localStorage.getItem('companyId');
    const finalParams = {
      ...params,
      ...(currentCompId ? { companyId: currentCompId } : {}),
    };
    const response = await axiosInstance.get('/api/reports/supplier-report', { params: finalParams });
    return response.data?.data ?? response.data?.result ?? response.data;
  },
};
