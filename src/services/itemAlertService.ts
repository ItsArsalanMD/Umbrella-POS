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

export interface CategoryObject {
  categoryId?: number;
  categoryName?: string;
  name?: string;
}

export interface SupplierObject {
  supplierId?: number;
  supplierName?: string;
  name?: string;
}

export interface ProductObject {
  productId?: string;
  productName?: string;
  name?: string;
}

export interface RackObject {
  rackId?: string | number;
  rackNo?: string;
  name?: string;
}

export interface PositionObject {
  positionId?: string | number;
  positionName?: string;
  name?: string;
}

export interface StockItem {
  id?: string;
  productId?: string | ProductObject;
  productName?: string | ProductObject;
  categoryId?: number;
  categoryName?: string;
  category?: string | CategoryObject;
  supplierName?: string;
  supplier?: string | SupplierObject;
  quantity: number;
  units?: string;
  costPrice?: number;
  retailPrice?: number;
  discount?: number;
  tax?: number;
  rackNo?: string | RackObject;
  rack?: string | RackObject;
  position?: string | PositionObject;
  image?: string;
}

export const itemAlertService = {
  getItemAlerts: async (companyId?: string | number | null): Promise<StockItem[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.STOCK.LIST(currentCompId));
    const data = response.data;
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.result)) return data.result;
    return [];
  },
};
