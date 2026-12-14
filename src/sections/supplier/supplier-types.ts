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
export interface SupplierItem {
  supplierId: number;
  companyId?: number;
  name: string;
  companyName: string;
  logoUrl?: string;
  emailAddress: string;
  phone: string;
  city: string;
  gstin: string;
  isActive?: boolean;
  status: string;
}

export type SupplierPayload = {
  supplierId?: number;
  companyId: number;
  name: string;
  companyName: string;
  logoUrl?: string;
  emailAddress: string;
  phone: string;
  city: string;
  gstin: string;
  isActive?: boolean;
  status: string;
};
