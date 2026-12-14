/*
 * Project: Umbrella-POS
 * Dashboard Report & Shift Telemetry Contracts (matching ReportDtos.cs)
 */

export interface DashboardShiftSummaryDto {
  shiftId?: number | null;
  cashierId: number;
  cashierName: string;
  status: string;
  shiftStart?: string | null;
  shiftEnd?: string | null;
  openingFloat: number;
  cashSales: number;
  cardSales: number;
  otherSales: number;
  totalSales: number;
  cashRefunds: number;
  refundsCount: number;
  cashExpenses: number;
  expectedCashInDrawer: number;
  orderCount: number;
}

export interface DashboardDailySaleDto {
  date: string;
  dateLabel: string;
  grossSales: number;
  netSales: number;
  cogs: number;
  orderCount: number;
}

export interface DashboardTenderBreakdownDto {
  tender: string;
  amount: number;
  count: number;
  percentage: number;
}

export interface DashboardTopProductDto {
  rank: number;
  productId: string;
  productName: string;
  categoryName: string;
  quantitySold: number;
  totalRevenue: number;
  cogs: number;
  profit: number;
  currentStock: number;
}

export interface DashboardCategoryShareDto {
  categoryName: string;
  quantitySold: number;
  totalRevenue: number;
  percentage: number;
}

export interface DashboardCashierPerformanceDto {
  cashierId?: number | null;
  cashierName: string;
  orderCount: number;
  totalSales: number;
  averageBasket: number;
  cashAmount: number;
  cardAmount: number;
}

export interface DashboardStockAlertDto {
  productId: string;
  barcode?: string | null;
  productName: string;
  categoryName: string;
  quantity: number;
  reorderLevel: number;
  unit: string;
  retailPrice: number;
  alertStatus: string;
}

export interface DashboardStockSearchItemDto {
  productId: string;
  barcode?: string | null;
  productName: string;
  categoryName: string;
  quantity: number;
  unit: string;
  costPrice: number;
  retailPrice: number;
  vatRate: number;
  isTaxExempt: boolean;
}

export interface DashboardRecentOrderDto {
  orderId: number;
  orderNumber: string;
  orderDate: string;
  customerName: string;
  cashierName: string;
  totalPayable: number;
  paymentType: string;
  paymentStatus: string;
  orderStatus: string;
  documentType: string;
}

export interface DashboardReportDto {
  companyId: number;
  mode: 'admin' | 'cashier' | string;
  canViewAdminMode: boolean;
  preset: string;
  fromDate: string;
  toDate: string;
  currency: string;
  grossSales: number;
  refunds: number;
  refundCount: number;
  netSales: number;
  cogs: number;
  grossProfit: number;
  expenses: number;
  netProfit: number;
  marginPercent: number;
  orderCount: number;
  averageOrderValue: number;
  totalItemsSold: number;
  totalPurchases: number;
  inventoryValuation: number;
  totalStockItemsCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  expectedCashInDrawer: number;
  shiftSummary: DashboardShiftSummaryDto;
  dailySales: DashboardDailySaleDto[];
  tenderBreakdown: DashboardTenderBreakdownDto[];
  topProducts: DashboardTopProductDto[];
  categoryShare: DashboardCategoryShareDto[];
  cashierLeaderboard: DashboardCashierPerformanceDto[];
  criticalStockAlerts: DashboardStockAlertDto[];
  fastStockSearch: DashboardStockSearchItemDto[];
  recentOrders: DashboardRecentOrderDto[];
}

export interface OperatorUserOption {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  roleName?: string;
}

export function formatDashboardSar(
  value: number | string | null | undefined,
  currency = 'SAR'
): string {
  const num = Number(value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  return `${currency} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
