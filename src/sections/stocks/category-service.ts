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

import type { CategoryItem, CategoryPayload } from './category-types';

export const categoryService = {
  getCategories: async (companyId?: string | number | null): Promise<CategoryItem[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.CATEGORY.LIST(currentCompId));
    const data = (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getCategoryById: async (
    id: number,
    companyId?: string | number | null
  ): Promise<CategoryItem> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.CATEGORY.DETAILS(id, currentCompId));
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  createCategory: async (payload: CategoryPayload): Promise<CategoryItem> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.post(
      ENDPOINTS.CATEGORY.CREATE(currentCompId),
      finalPayload
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  updateCategory: async (id: number, payload: CategoryPayload): Promise<CategoryItem> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.put(
      ENDPOINTS.CATEGORY.UPDATE(id, currentCompId),
      finalPayload
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  deleteCategory: async (id: number, companyId?: string | number | null): Promise<void> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    await axiosInstance.delete(ENDPOINTS.CATEGORY.DELETE(id, currentCompId));
  },
};
