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
export interface CategoryItem {
  categoryId: number;
  companyId: number;
  categoryName: string;
  imageUrl?: string;
  isActive: boolean;
  createdBy?: string;
  createdOn?: string;
  modifiedBy?: string;
  modifiedOn?: string;
}

export interface CategoryPayload {
  companyId: number;
  categoryName: string;
  imageUrl?: string;
  isActive: boolean;
}
