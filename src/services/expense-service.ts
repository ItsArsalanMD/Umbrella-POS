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

import { getGeneralDetails } from 'src/sections/general-detail/general-detail-service';
import { generalMasterService } from 'src/sections/general-master/general-master-service';

export interface ExpenseRecord {
  id: number;
  companyId: number;
  date: string;
  referenceNo: string;
  category: string;
  amount: number;
  note?: string;
  attachment?: string;
  fileExtension?: string;
  createdBy?: string;
  logDateTime: string;
}

export interface CreateExpensePayload {
  date: string;
  referenceNo: string;
  category: string;
  amount: number;
  note?: string;
  attachmentFile?: File;
  companyId?: number | string;
}

export interface ExpenseCategory {
  name: string;
  id?: number | string;
  code?: string;
  generalId?: number;
  parentId?: number;
  companyId?: number;
  isActive?: boolean;
}

export const expenseService = {
  getExpenses: async (companyId?: string | number | null): Promise<ExpenseRecord[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.get(ENDPOINTS.EXPENSE.LIST(currentCompId));
    const data = res.data?.data ?? res.data?.result ?? res.data;
    return Array.isArray(data) ? data : [];
  },

  getExpensesCategories: async (
    _genCodeOrCompanyId?: string | number | null,
    companyId?: string | number | null
  ): Promise<ExpenseCategory[]> => {
    const rawId =
      typeof _genCodeOrCompanyId === 'number' ||
      (typeof _genCodeOrCompanyId === 'string' && !isNaN(Number(_genCodeOrCompanyId)) && _genCodeOrCompanyId.trim() !== '')
        ? _genCodeOrCompanyId
        : companyId;
    const currentCompId = Number(rawId ?? localStorage.getItem('companyId') ?? 1);
    let expenseMasterId: number | undefined;
    try {
      const masters = await generalMasterService.getAll({ includeInactive: false });
      const expenseMaster = (Array.isArray(masters) ? masters : []).find((m) => {
        const lower = m.name?.toLowerCase() ?? '';
        return lower.includes('expense') || lower.includes('expence');
      });
      if (expenseMaster?.id) {
        expenseMasterId = expenseMaster.id;
      }
    } catch {
      // ignore master lookup error and fallback
    }
    const details = await getGeneralDetails(currentCompId, {
      ...(expenseMasterId ? { generalId: expenseMasterId } : {}),
      includeInactive: false,
    });
    return (Array.isArray(details) ? details : []).filter((item) => item.isActive !== false);
  },

  getExpenseById: async (
    id: number,
    companyId?: string | number | null
  ): Promise<ExpenseRecord> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.get(ENDPOINTS.EXPENSE.DETAILS(id, currentCompId));
    return res.data?.data ?? res.data?.result ?? res.data;
  },

  createExpense: async (payload: CreateExpensePayload): Promise<ExpenseRecord> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const formData = new FormData();
    formData.append('date', payload.date);
    formData.append('referenceNo', payload.referenceNo);
    formData.append('category', payload.category);
    formData.append('amount', payload.amount.toString());
    formData.append('companyId', currentCompId ? String(currentCompId) : '1');
    if (payload.note) formData.append('note', payload.note);
    if (payload.attachmentFile) formData.append('attachmentFile', payload.attachmentFile);

    const res = await axiosInstance.post(ENDPOINTS.EXPENSE.CREATE(currentCompId), formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data?.data ?? res.data?.result ?? res.data;
  },

  updateExpense: async (id: number, payload: CreateExpensePayload): Promise<ExpenseRecord> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const formData = new FormData();
    formData.append('date', payload.date);
    formData.append('referenceNo', payload.referenceNo);
    formData.append('category', payload.category);
    formData.append('amount', payload.amount.toString());
    formData.append('companyId', currentCompId ? String(currentCompId) : '1');
    if (payload.note) formData.append('note', payload.note);
    if (payload.attachmentFile) formData.append('attachmentFile', payload.attachmentFile);

    const res = await axiosInstance.put(ENDPOINTS.EXPENSE.UPDATE(id, currentCompId), formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data?.data ?? res.data?.result ?? res.data;
  },

  deleteExpense: async (id: number, companyId?: string | number | null): Promise<{ message: string }> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.delete(ENDPOINTS.EXPENSE.DELETE(id, currentCompId));
    return res.data?.data ?? res.data?.result ?? res.data;
  },

  getAttachmentUrl: (id: number, companyId?: string | number | null): string => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    return ENDPOINTS.EXPENSE.ATTACHMENT(id, currentCompId);
  },
};
