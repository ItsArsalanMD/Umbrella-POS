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

import { type Stock } from 'src/services/stockService';
import { type StoreCategory, type StoreSubCategory } from 'src/services/store-category-service';

// ----------------------------------------------------------------------

export interface StoreProductImage {
  id?: number;
  imageId?: number;
  storeProductImageId?: number;
  storeProductId?: number;
  imageUrl: string;
  displayOrder: number;
  isPrimary: boolean;
  createdAt?: string | null;
  [key: string]: any;
}

export interface CreateStoreProductImageDto {
  imageUrl: string;
  displayOrder?: number;
  isPrimary?: boolean;
}

export interface ReorderProductImageDto {
  imageId: number;
  displayOrder: number;
  isPrimary?: boolean;
}

export interface StoreProduct {
  id?: number;
  productId?: number;
  storeProductId?: number;
  storeId: number;
  stockId: number;
  stock?: Stock | null;
  storeCategoryId?: number | null;
  storeCategory?: StoreCategory | null;
  storeSubCategoryId?: number | null;
  storeSubCategory?: StoreSubCategory | null;
  displayTitle: string;
  slug: string;
  onlineDescription?: string | null;
  onlinePrice?: number | null;
  compareAtPrice?: number | null;
  isPublished: boolean;
  isFeatured: boolean;
  images?: StoreProductImage[];
  createdAt?: string | null;
  updatedAt?: string | null;
  [key: string]: any;
}

export interface CreateStoreProductDto {
  storeId: number;
  stockId: number;
  storeCategoryId?: number | null;
  storeSubCategoryId?: number | null;
  displayTitle: string;
  slug?: string | null;
  onlineDescription?: string | null;
  onlinePrice?: number | null;
  compareAtPrice?: number | null;
  isPublished?: boolean;
  isFeatured?: boolean;
  images?: CreateStoreProductImageDto[] | null;
}

export interface UpdateStoreProductDto {
  storeCategoryId?: number | null;
  storeSubCategoryId?: number | null;
  displayTitle: string;
  slug: string;
  onlineDescription?: string | null;
  onlinePrice?: number | null;
  compareAtPrice?: number | null;
  isPublished?: boolean;
  isFeatured?: boolean;
}

export interface StoreProductQueryParams {
  onlyPublished?: boolean;
  search?: string;
  categoryId?: number;
  isFeatured?: boolean;
}

// ----------------------------------------------------------------------

export function getStoreProductId(product?: any): number {
  if (!product) return 0;
  if (typeof product === 'number') return product > 0 ? product : 0;
  if (typeof product === 'string' && !Number.isNaN(Number(product)) && Number(product) > 0) {
    return Number(product);
  }

  const candidates = [
    product.id,
    product.Id,
    product.productId,
    product.ProductId,
    product.storeProductId,
    product.StoreProductId,
    product._id,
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

export function getStoreProductImageId(img?: any): number {
  if (!img) return 0;
  if (typeof img === 'number') return img > 0 ? img : 0;
  if (typeof img === 'string' && !Number.isNaN(Number(img)) && Number(img) > 0) {
    return Number(img);
  }

  const candidates = [
    img.id,
    img.Id,
    img.imageId,
    img.ImageId,
    img.storeProductImageId,
    img.StoreProductImageId,
    img._id,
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

export const storeProductService = {
  /**
   * GET /api/StoreProducts/store/{storeId}
   * Fetch products for a specific store with optional filters
   */
  getProductsByStore: async (
    storeId: number | string,
    queryParams?: StoreProductQueryParams
  ): Promise<StoreProduct[]> => {
    if (!storeId || String(storeId) === '0') return [];
    try {
      const params: Record<string, any> = {};
      if (queryParams?.onlyPublished !== undefined) params.onlyPublished = queryParams.onlyPublished;
      if (queryParams?.search) params.search = queryParams.search.trim();
      if (queryParams?.categoryId && Number(queryParams.categoryId) > 0) {
        params.categoryId = Number(queryParams.categoryId);
      }
      if (queryParams?.isFeatured !== undefined) params.isFeatured = queryParams.isFeatured;

      const response = await axiosInstance.get(ENDPOINTS.STORE_PRODUCT.BY_STORE(storeId), {
        params,
      });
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
   * GET /api/StoreProducts/{id}
   * Fetch product details by ID
   */
  getProductDetails: async (id: number | string): Promise<StoreProduct | null> => {
    try {
      const response = await axiosInstance.get(ENDPOINTS.STORE_PRODUCT.DETAILS(id));
      return unwrapData<StoreProduct>(response);
    } catch (error: any) {
      if (error?.response?.status === 404) return null;
      throw error;
    }
  },

  /**
   * GET /api/StoreProducts/store/{storeId}/slug/{slug}
   * Fetch product by slug
   */
  getProductBySlug: async (
    storeId: number | string,
    slug: string
  ): Promise<StoreProduct | null> => {
    try {
      const response = await axiosInstance.get(ENDPOINTS.STORE_PRODUCT.BY_SLUG(storeId, slug));
      return unwrapData<StoreProduct>(response);
    } catch (error: any) {
      if (error?.response?.status === 404) return null;
      throw error;
    }
  },

  /**
   * POST /api/StoreProducts
   * Create store product matching Swagger CreateStoreProductDto
   */
  createProduct: async (payload: CreateStoreProductDto): Promise<StoreProduct> => {
    const cleanPayload = {
      storeId: Number(payload.storeId),
      stockId: Number(payload.stockId),
      storeCategoryId: payload.storeCategoryId ? Number(payload.storeCategoryId) : null,
      storeSubCategoryId: payload.storeSubCategoryId ? Number(payload.storeSubCategoryId) : null,
      displayTitle: payload.displayTitle.trim(),
      slug:
        payload.slug?.trim() ||
        payload.displayTitle
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, ''),
      onlineDescription: payload.onlineDescription?.trim() || null,
      onlinePrice:
        payload.onlinePrice !== undefined && payload.onlinePrice !== null && !Number.isNaN(Number(payload.onlinePrice))
          ? Number(payload.onlinePrice)
          : null,
      compareAtPrice:
        payload.compareAtPrice !== undefined &&
        payload.compareAtPrice !== null &&
        !Number.isNaN(Number(payload.compareAtPrice))
          ? Number(payload.compareAtPrice)
          : null,
      isPublished: payload.isPublished ?? true,
      isFeatured: payload.isFeatured ?? false,
      images: payload.images && payload.images.length > 0 ? payload.images : null,
    };

    const response = await axiosInstance.post(ENDPOINTS.STORE_PRODUCT.CREATE, cleanPayload);
    return unwrapData<StoreProduct>(response);
  },

  /**
   * PUT /api/StoreProducts/{id}
   * Update store product matching Swagger UpdateStoreProductDto
   */
  updateProduct: async (
    id: number | string,
    payload: UpdateStoreProductDto
  ): Promise<StoreProduct> => {
    const cleanPayload = {
      storeCategoryId: payload.storeCategoryId ? Number(payload.storeCategoryId) : null,
      storeSubCategoryId: payload.storeSubCategoryId ? Number(payload.storeSubCategoryId) : null,
      displayTitle: payload.displayTitle.trim(),
      slug:
        payload.slug.trim() ||
        payload.displayTitle
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, ''),
      onlineDescription: payload.onlineDescription?.trim() || null,
      onlinePrice:
        payload.onlinePrice !== undefined && payload.onlinePrice !== null && !Number.isNaN(Number(payload.onlinePrice))
          ? Number(payload.onlinePrice)
          : null,
      compareAtPrice:
        payload.compareAtPrice !== undefined &&
        payload.compareAtPrice !== null &&
        !Number.isNaN(Number(payload.compareAtPrice))
          ? Number(payload.compareAtPrice)
          : null,
      isPublished: payload.isPublished ?? true,
      isFeatured: payload.isFeatured ?? false,
    };

    const response = await axiosInstance.put(ENDPOINTS.STORE_PRODUCT.UPDATE(id), cleanPayload);
    return unwrapData<StoreProduct>(response);
  },

  /**
   * DELETE /api/StoreProducts/{id}
   * Delete product
   */
  deleteProduct: async (id: number | string): Promise<void> => {
    await axiosInstance.delete(ENDPOINTS.STORE_PRODUCT.DELETE(id));
  },

  /**
   * PATCH /api/StoreProducts/{id}/toggle-publish
   */
  togglePublish: async (id: number | string): Promise<any> => {
    const response = await axiosInstance.patch(ENDPOINTS.STORE_PRODUCT.TOGGLE_PUBLISH(id));
    return unwrapData<any>(response);
  },

  /**
   * PATCH /api/StoreProducts/{id}/toggle-featured
   */
  toggleFeatured: async (id: number | string): Promise<any> => {
    const response = await axiosInstance.patch(ENDPOINTS.STORE_PRODUCT.TOGGLE_FEATURED(id));
    return unwrapData<any>(response);
  },

  /**
   * POST /api/StoreProducts/{id}/images/upload
   * Upload image file directly
   */
  uploadProductImage: async (
    id: number | string,
    file: File,
    isPrimary = false
  ): Promise<StoreProductImage> => {
    const formData = new FormData();
    formData.append('File', file);
    formData.append('IsPrimary', String(isPrimary));

    const response = await axiosInstance.post(
      ENDPOINTS.STORE_PRODUCT.UPLOAD_IMAGE(id),
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return unwrapData<StoreProductImage>(response);
  },

  /**
   * POST /api/StoreProducts/{id}/images
   * Add image by URL
   */
  addProductImage: async (
    id: number | string,
    imageDto: CreateStoreProductImageDto
  ): Promise<StoreProductImage> => {
    const cleanPayload = {
      imageUrl: imageDto.imageUrl.trim(),
      displayOrder: Number(imageDto.displayOrder ?? 0),
      isPrimary: imageDto.isPrimary ?? false,
    };

    const response = await axiosInstance.post(
      ENDPOINTS.STORE_PRODUCT.ADD_IMAGE(id),
      cleanPayload
    );
    return unwrapData<StoreProductImage>(response);
  },

  /**
   * DELETE /api/StoreProducts/{id}/images/{imageId}
   */
  deleteProductImage: async (
    id: number | string,
    imageId: number | string
  ): Promise<void> => {
    await axiosInstance.delete(ENDPOINTS.STORE_PRODUCT.DELETE_IMAGE(id, imageId));
  },

  /**
   * PUT /api/StoreProducts/{id}/images/reorder
   */
  reorderProductImages: async (
    id: number | string,
    items: ReorderProductImageDto[]
  ): Promise<void> => {
    const cleanItems = items.map((item) => ({
      imageId: Number(item.imageId),
      displayOrder: Number(item.displayOrder),
      isPrimary: Boolean(item.isPrimary),
    }));

    await axiosInstance.put(ENDPOINTS.STORE_PRODUCT.REORDER_IMAGES(id), cleanItems);
  },

  /**
   * Alias for reorderProductImages
   */
  reorderImages: async (
    id: number | string,
    items: ReorderProductImageDto[]
  ): Promise<void> => {
    const cleanItems = items.map((item) => ({
      imageId: Number(item.imageId),
      displayOrder: Number(item.displayOrder),
      isPrimary: Boolean(item.isPrimary),
    }));

    await axiosInstance.put(ENDPOINTS.STORE_PRODUCT.REORDER_IMAGES(id), cleanItems);
  },
};
