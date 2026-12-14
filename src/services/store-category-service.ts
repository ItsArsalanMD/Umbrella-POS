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

// ----------------------------------------------------------------------

export interface StoreCategory {
  id?: number;
  categoryId?: number;
  storeCategoryId?: number;
  storeId: number;
  categoryName: string;
  slug: string;
  imageUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
  subCategories?: StoreSubCategory[];
  [key: string]: any;
}

export interface CreateStoreCategoryDto {
  storeId: number;
  categoryName: string;
  slug?: string;
  imageUrl?: string | null;
  displayOrder?: number;
  isActive?: boolean;
}

export interface UpdateStoreCategoryDto {
  storeId: number;
  categoryName: string;
  slug?: string;
  imageUrl?: string | null;
  displayOrder?: number;
  isActive?: boolean;
}

export interface StoreSubCategory {
  id?: number;
  subCategoryId?: number;
  storeSubCategoryId?: number;
  categoryId: number;
  parentCategoryId?: number;
  storeCategoryId?: number;
  subCategoryName: string;
  slug: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
  [key: string]: any;
}

export interface CreateStoreSubCategoryDto {
  storeCategoryId: number;
  subCategoryName: string;
  slug?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface UpdateStoreSubCategoryDto {
  subCategoryName: string;
  slug?: string;
  displayOrder?: number;
  isActive?: boolean;
}

// ----------------------------------------------------------------------

export function getStoreCategoryId(category?: any): number {
  if (!category) return 0;
  if (typeof category === 'number') return category > 0 ? category : 0;
  if (typeof category === 'string' && !Number.isNaN(Number(category)) && Number(category) > 0) {
    return Number(category);
  }

  const candidates = [
    category.categoryId,
    category.CategoryId,
    category.storeCategoryId,
    category.StoreCategoryId,
    category.id,
    category.Id,
    category.storeCategory_Id,
    category._id,
  ];

  for (const val of candidates) {
    if (val !== undefined && val !== null) {
      const num = Number(val);
      if (!Number.isNaN(num) && num > 0) {
        return num;
      }
    }
  }

  return 0;
}

export function getStoreSubCategoryId(sub?: any): number {
  if (!sub) return 0;
  if (typeof sub === 'number') return sub > 0 ? sub : 0;
  if (typeof sub === 'string' && !Number.isNaN(Number(sub)) && Number(sub) > 0) {
    return Number(sub);
  }

  const candidates = [
    sub.subCategoryId,
    sub.SubCategoryId,
    sub.storeSubCategoryId,
    sub.StoreSubCategoryId,
    sub.id,
    sub.Id,
    sub._id,
  ];

  for (const val of candidates) {
    if (val !== undefined && val !== null) {
      const num = Number(val);
      if (!Number.isNaN(num) && num > 0) {
        return num;
      }
    }
  }

  return 0;
}

// ----------------------------------------------------------------------


const unwrapData = <T>(response: any): T => {
  if (!response) return response;
  if (response.data && response.data.data !== undefined) return response.data.data;
  if (response.data && response.data.result !== undefined) return response.data.result;
  return response.data;
};

export const storeCategoryService = {
  /**
   * GET /api/StoreCategories/store/{storeId}
   * Fetch categories for a specific store
   */
  getCategoriesByStore: async (storeId: number | string): Promise<StoreCategory[]> => {
    if (!storeId || String(storeId) === '0') return [];
    try {
      const response = await axiosInstance.get(ENDPOINTS.STORE_CATEGORY.BY_STORE(storeId));
      const data = unwrapData<any>(response);
      if (!data) return [];
      if (Array.isArray(data)) return data;
      return [data];
    } catch (error: any) {
      if (error?.response?.status === 404) return [];
      throw error;
    }
  },

  /**
   * GET /api/StoreCategories/{id}
   * Fetch category details by ID
   */
  getCategoryDetails: async (id: number | string): Promise<StoreCategory | null> => {
    try {
      const response = await axiosInstance.get(ENDPOINTS.STORE_CATEGORY.DETAILS(id));
      return unwrapData<StoreCategory>(response);
    } catch (error: any) {
      if (error?.response?.status === 404) return null;
      throw error;
    }
  },

  /**
   * POST /api/StoreCategories
   * Create category with Swagger exact fields:
   * storeId, categoryName, slug, imageUrl, displayOrder, isActive
   */
  createCategory: async (payload: CreateStoreCategoryDto): Promise<StoreCategory> => {
    const cleanPayload: Record<string, any> = {
      storeId: Number(payload.storeId),
      categoryName: payload.categoryName.trim(),
      slug: payload.slug?.trim() || payload.categoryName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
      imageUrl: payload.imageUrl?.trim() || null,
      displayOrder: Number(payload.displayOrder ?? 0),
      isActive: payload.isActive ?? true,
    };

    const response = await axiosInstance.post(ENDPOINTS.STORE_CATEGORY.CREATE, cleanPayload);
    return unwrapData<StoreCategory>(response);
  },

  /**
   * PUT /api/StoreCategories/{id}
   * Update category
   */
  updateCategory: async (id: number | string, payload: UpdateStoreCategoryDto): Promise<StoreCategory> => {
    const cleanPayload: Record<string, any> = {
      storeId: Number(payload.storeId),
      categoryName: payload.categoryName.trim(),
      slug: payload.slug?.trim() || payload.categoryName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
      imageUrl: payload.imageUrl?.trim() || null,
      displayOrder: Number(payload.displayOrder ?? 0),
      isActive: payload.isActive ?? true,
    };

    const response = await axiosInstance.put(ENDPOINTS.STORE_CATEGORY.UPDATE(id), cleanPayload);
    return unwrapData<StoreCategory>(response);
  },

  /**
   * DELETE /api/StoreCategories/{id}
   * Delete category
   */
  deleteCategory: async (id: number | string): Promise<void> => {
    await axiosInstance.delete(ENDPOINTS.STORE_CATEGORY.DELETE(id));
  },

  /**
   * GET /api/StoreCategories/{categoryId}/subcategories
   * Fetch subcategories for a parent category
   */
  getSubcategories: async (categoryId: number | string): Promise<StoreSubCategory[]> => {
    if (!categoryId) return [];
    try {
      const response = await axiosInstance.get(ENDPOINTS.STORE_CATEGORY.SUBCATEGORIES(categoryId));
      const data = unwrapData<any>(response);
      if (!data) return [];
      if (Array.isArray(data)) return data;
      return [data];
    } catch (error: any) {
      if (error?.response?.status === 404) return [];
      throw error;
    }
  },

  /**
   * GET /api/StoreCategories/subcategories/{id}
   * Fetch subcategory details by ID
   */
  getSubcategoryDetails: async (id: number | string): Promise<StoreSubCategory | null> => {
    try {
      const response = await axiosInstance.get(ENDPOINTS.STORE_CATEGORY.SUBCATEGORY_DETAILS(id));
      return unwrapData<StoreSubCategory>(response);
    } catch (error: any) {
      if (error?.response?.status === 404) return null;
      throw error;
    }
  },

  /**
   * POST /api/StoreCategories/subcategories
   * Create subcategory with Swagger exact fields:
   * storeCategoryId, subCategoryName, slug, displayOrder, isActive
   */
  createSubcategory: async (payload: CreateStoreSubCategoryDto): Promise<StoreSubCategory> => {
    const parentId = Number(payload.storeCategoryId || getStoreCategoryId(payload) || 0);
    const cleanPayload = {
      storeCategoryId: parentId,
      subCategoryName: payload.subCategoryName.trim(),
      slug: payload.slug?.trim() || payload.subCategoryName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
      displayOrder: Number(payload.displayOrder ?? 0),
      isActive: payload.isActive ?? true,
    };

    const response = await axiosInstance.post(ENDPOINTS.STORE_CATEGORY.CREATE_SUBCATEGORY, cleanPayload);
    return unwrapData<StoreSubCategory>(response);
  },

  /**
   * PUT /api/StoreCategories/subcategories/{id}
   * Update subcategory
   */
  updateSubcategory: async (id: number | string, payload: UpdateStoreSubCategoryDto): Promise<StoreSubCategory> => {
    const cleanPayload = {
      subCategoryName: payload.subCategoryName.trim(),
      slug: payload.slug?.trim() || payload.subCategoryName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
      displayOrder: Number(payload.displayOrder ?? 0),
      isActive: payload.isActive ?? true,
    };

    const response = await axiosInstance.put(ENDPOINTS.STORE_CATEGORY.UPDATE_SUBCATEGORY(id), cleanPayload);
    return unwrapData<StoreSubCategory>(response);
  },

  /**
   * DELETE /api/StoreCategories/subcategories/{id}
   * Delete subcategory
   */
  deleteSubcategory: async (id: number | string): Promise<void> => {
    await axiosInstance.delete(ENDPOINTS.STORE_CATEGORY.DELETE_SUBCATEGORY(id));
  },
};
