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
import type {
  PurchaseRecord,
  PurchaseRecordItem,
  PurchaseFilterParams,
} from 'src/services/purchase-service';

export type {
  PurchaseRecord,
  PurchasePayload,
  PurchaseRecordItem,
  PurchaseItemRequest,
  PurchaseFilterParams,
} from 'src/services/purchase-service';

// Legacy compatibility aliases
export type PurchaseItemDetail = PurchaseRecordItem;
export type PurchaseItem = PurchaseRecord;
export type PurchaseFilterOptions = PurchaseFilterParams;
