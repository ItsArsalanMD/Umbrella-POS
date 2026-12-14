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
export interface StockItem {
  id?: string | number;
  productId: string;
  productName: string;
  description: string;
  imageUrl?: string;
  categoryId: number;
  categoryName?: string;
  category?: {
    categoryId: number;
    categoryName: string;
  };
  companyId?: number;
  hsnCode?: string;
  barcode?: string | null;
  supplierId?: number;
  supplierName?: string;
  supplier?: {
    supplierId: number;
    name: string;
    phone?: string;
    email?: string;
    companyName?: string;
  };
  quantity: number;
  units: string;
  costPrice: number;
  standardCost?: number | null;
  retailPrice: number;
  discount: number;
  tax: number;
  taxType?: string;
  vatRate?: number;
  isTaxExempt?: boolean;
  reorderLevel?: number | null;
  rackNo: string;
  position: string;
  isActive?: boolean;
  status?: string;
}

export interface StockCategory {
  categoryId: number;
  categoryName: string;
}

export interface StockPayload {
  productId: string;
  productName: string;
  description: string;
  imageUrl?: string;
  categoryId: number;
  companyId: number;
  supplierId?: number | null;
  supplierName?: string;
  barcode?: string | null;
  quantity: number;
  units: string;
  unit?: string;
  costPrice: number;
  standardCost?: number | null;
  retailPrice: number;
  discount: number;
  tax: number;
  taxType?: string;
  vatRate?: number;
  isTaxExempt?: boolean;
  reorderLevel?: number | null;
  rackNo: string;
  position: string;
}

export interface StandardUnitOption {
  code: string;
  name: string;
  businessCategory: string;
  purpose: string;
  aliases?: string[];
}

export interface StandardUnitsGroup {
  businessCategory: string;
  units: StandardUnitOption[];
}

export interface StandardUnitsResponse {
  categories: string[];
  units: StandardUnitOption[];
  grouped: StandardUnitsGroup[];
}
