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
import { ENDPOINTS } from 'src/utils/endpoints';

export interface CashierShiftRecord {
  id: number;
  companyId?: number;
  cashierId: number;
  cashierName: string;
  shiftStart: string;
  shiftEnd?: string;
  openingCash: number;
  cashSales: number;
  cardSales: number;
  upiSales: number;
  totalSales: number;
  totalRefunds: number;
  totalExpenses: number;
  expectedCash: number;
  actualCash?: number;
  difference?: number;
  status: string;
  note?: string;
}

export const cashierShiftService = {
  getShifts: async (companyId?: string | number | null): Promise<CashierShiftRecord[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.get(ENDPOINTS.CASHIER_SHIFT.LIST(currentCompId));
    const data = res.data?.data ?? res.data?.result ?? res.data;
    return Array.isArray(data) ? data : [];
  },

  getActiveShift: async (companyId?: string | number | null): Promise<CashierShiftRecord | null> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.get(ENDPOINTS.CASHIER_SHIFT.ACTIVE(currentCompId));
    const data = res.data?.data ?? res.data?.result ?? res.data;
    return data ?? null;
  },

  startShift: async (
    openingCash: number,
    note?: string,
    companyId?: string | number | null
  ): Promise<CashierShiftRecord> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.post(ENDPOINTS.CASHIER_SHIFT.START(currentCompId), {
      openingCash,
      note,
      companyId: currentCompId ? Number(currentCompId) : undefined,
    });
    const data = res.data?.data ?? res.data?.result ?? res.data;
    return data;
  },

  endShift: async (
    actualCash: number,
    note?: string,
    companyId?: string | number | null
  ): Promise<CashierShiftRecord> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.post(ENDPOINTS.CASHIER_SHIFT.END(currentCompId), {
      actualCash,
      note,
      companyId: currentCompId ? Number(currentCompId) : undefined,
    });
    const data = res.data?.data ?? res.data?.result ?? res.data;
    return data;
  },

  getShiftById: async (
    id: number,
    companyId?: string | number | null
  ): Promise<CashierShiftRecord | null> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.get(ENDPOINTS.CASHIER_SHIFT.DETAILS(id, currentCompId));
    return res.data?.data ?? res.data?.result ?? res.data ?? null;
  },
};
