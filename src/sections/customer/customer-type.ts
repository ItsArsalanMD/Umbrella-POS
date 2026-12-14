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
export type CustomerType = 'WalkIn' | 'B2B' | 'WalkInSystem';

export interface Customer {
  customerId: number;
  companyId?: number;
  name: string;
  emailAddress: string;
  phone: string;
  address: string;
  city: string;
  gstin: string;
  vatNumber?: string | null;
  crNumber?: string | null;
  customerType: CustomerType | string;
  legalNameAr?: string | null;
  dateOfBirth?: string;
  dateOfMarriage?: string;
  isActive?: boolean;
  status: string;
}

// Request model for POST and PUT APIs
export interface CustomerRequest {
  companyId?: number;
  name: string;
  emailAddress: string;
  phone: string;
  address: string;
  city: string;
  gstin: string;
  vatNumber?: string | null;
  crNumber?: string | null;
  customerType: 'WalkIn' | 'B2B' | string;
  legalNameAr?: string | null;
  dateOfBirth?: string;
  dateOfMarriage?: string;
  status: string;
}
