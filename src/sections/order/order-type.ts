/*
 * Project: Umbrella-POS
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 */

export type SaleRegime = 'Retail' | 'B2B';

export type OrderItem = {
  id: number;
  productId: string;
  productName: string;
  unit?: string;
  quantity: number;
  returnedQuantity?: number;
  returnableQuantity?: number;
  retailPrice: number;
  costPriceAtSale?: number;
  tax1Rate: number;
  tax1Amount: number;
  tax2Rate: number;
  tax2Amount: number;
  tax3Rate: number;
  tax3Amount: number;
  cessRate: number;
  cessAmount: number;
  vatRate?: number;
  vatAmount?: number;
  discountRate: number;
  discountAmount: number;
  profit: number;
  total: number;
  note?: string;
};

export type LinkedOrderSummary = {
  id: number;
  orderNumber: string;
  orderDate: string;
  documentType: string;
  invoiceTypeCode?: string;
  invoiceSubType?: string;
  totalVatAmount: number;
  totalPayable: number;
  statusReason?: string;
  zatcaUuid?: string;
  zatcaIcv?: number;
  zatcaQrBase64?: string;
  zatcaStatus?: string;
  createdByName?: string;
};

export type Order = {
  id: number;
  orderNumber: string;
  orderDate: string;
  customerId: number;
  customerName: string;
  customerVatNumber?: string;
  customerCrNumber?: string;
  customerType?: string;
  paymentType: string;
  totalPayable: number;
  paidAmount: number;
  dueAmount: number;
  totalDiscount: number;
  totalTax: number;
  taxType?: string;
  totalVatAmount?: number;
  documentType?: string;
  invoiceTypeCode?: string;
  invoiceSubType?: string;
  parentOrderId?: number | null;
  parentOrderNumber?: string | null;
  saleRegime?: SaleRegime | string;
  statusReason?: string;
  createdByName?: string;
  shiftId?: number | null;
  zatcaUuid?: string;
  zatcaIcv?: number;
  zatcaHash?: string;
  zatcaPreviousHash?: string;
  zatcaQrBase64?: string;
  zatcaXml?: string;
  zatcaStatus?: string;
  comment: string;
  shippingAddress: string;
  shippingFee: number;
  orderStatus: string;
  paymentStatus: string;
  totalPayableInWord: string;
  createdBy: number;
  createdOn: string;
  modifiedBy?: number;
  modifiedOn?: string;
  companyId?: number;
  shopId?: string;
  tenantId?: string;
  isIgst?: boolean;
  items: OrderItem[];
  creditNotes?: LinkedOrderSummary[];
  debitNotes?: LinkedOrderSummary[];
};

export type CreateOrderItemRequest = {
  productId: string;
  productName?: string;
  unit?: string;
  quantity: number;
  unitPrice?: number;
  discountRate: number;
  discountAmount?: number;
  vatRate?: number;
  taxRate?: number;
  note?: string;
};

export type CreateOrderRequest = {
  companyId?: number;
  customerId: number;
  paymentType: string;
  paidAmount: number;
  totalDiscount: number;
  shippingFee: number;
  isIgst: boolean;
  taxType?: string;
  saleRegime?: SaleRegime;
  buyerName?: string;
  buyerVatNumber?: string;
  buyerCrNumber?: string;
  shiftId?: number;
  orderDate?: string;
  comment?: string;
  shippingAddress?: string;
  orderStatus: string;
  paymentStatus: string;
  totalPayableInWord?: string;
  items: CreateOrderItemRequest[];
};

export type UpdateOrderRequest = CreateOrderRequest & {
  id?: number;
  orderId?: number;
};

export type OrdersPagedResult = {
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: Order[];
};

export type OrderKpiDto = {
  totalOrders: number;
  invoiceCount: number;
  creditNoteCount: number;
  debitNoteCount: number;
  grossSales: number;
  creditNotesTotal: number;
  debitNotesTotal: number;
  netSales: number;
  totalVat: number;
  totalCollected: number;
  totalDue: number;
  completedCount: number;
  pendingCount: number;
  cancelledCount: number;
};

export type OrderQueryParams = {
  companyId?: number | string | null;
  search?: string;
  orderStatus?: string;
  paymentType?: string;
  documentType?: string;
  saleRegime?: string;
  fromDate?: string;
  toDate?: string;
  datePreset?: string;
  page?: number;
  pageSize?: number;
};

export type UpdateOrderStatusRequest = {
  companyId?: number;
  orderStatus: string;
  paymentStatus?: string;
  reason: string;
};

export type CreateDebitNoteRequest = {
  companyId?: number;
  debitAmount: number;
  vatRate: number;
  reason: string;
  paymentType?: string;
  notes?: string;
};

export type DebitNoteResponseDto = {
  id: number;
  companyId: number;
  debitNoteNumber: string;
  parentOrderId: number;
  parentOrderNumber: string;
  orderDate: string;
  documentType: string;
  invoiceTypeCode: string;
  invoiceSubType: string;
  saleRegime: string;
  subTotal: number;
  vatAmount: number;
  totalPayable: number;
  totalPayableInWord: string;
  reason: string;
  zatcaUuid?: string;
  zatcaIcv?: number;
  zatcaHash?: string;
  zatcaPreviousHash?: string;
  zatcaQrBase64?: string;
  zatcaStatus?: string;
  createdByName?: string;
  createdOn: string;
};

export type ZatcaDocDto = {
  id: string;
  companyId: number;
  orderId?: number | null;
  orderNumber?: string | null;
  ticketId: string;
  kind: string;
  invoiceTypeCode?: string | null;
  invoiceSubType?: string | null;
  uuid: string;
  icv: number;
  previousHash: string;
  hash: string;
  qr: string;
  xml: string;
  signature: string;
  publicKey: string;
  stamp: string;
  reportStatus: string;
  clearanceStatus?: string | null;
  at: string;
  issuedAtOffset?: string | null;
  issuedAtKsa: string;
  referenceUuid?: string | null;
  buyerName?: string | null;
  buyerVat?: string | null;
  sellerName: string;
  sellerNameAr: string;
  sellerVatNumber: string;
  sellerCrNumber: string;
};

export type PosBootstrapDto = {
  companyId: number;
  companyName: string;
  legalNameAr?: string | null;
  vatNumber?: string | null;
  crNumber?: string | null;
  taxType: string;
  currency: string;
  defaultVatRate: number;
  enableZatca: boolean;
  countryCode: string;
  walkInCustomerId: number;
  walkInCustomerName: string;
  heldCartsCount: number;
  activeShift?: {
    id: number;
    cashierId: number;
    cashierName?: string;
    openingCash?: number;
    status?: string;
  } | null;
};

export type HeldCartDto = {
  id: number;
  companyId: number;
  userId: number;
  sessionKey: string;
  tabLabel: string;
  customerId?: number | null;
  saleRegime: SaleRegime | string;
  payloadJson: string;
  heldAt: string;
  status: string;
};

export type CreateHeldCartRequest = {
  companyId?: number;
  sessionKey?: string;
  tabLabel: string;
  customerId?: number | null;
  saleRegime: SaleRegime;
  payloadJson: string;
};

export type QuotationItemDto = {
  id?: number;
  productId: string;
  productName: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  discountRate: number;
  discountAmount: number;
  vatRate: number;
  vatAmount: number;
  lineTotal: number;
};

export type QuotationDto = {
  id: number;
  companyId: number;
  quotationNumber: string;
  quotationDate: string;
  validUntil?: string | null;
  customerId?: number | null;
  buyerName?: string | null;
  buyerVatNumber?: string | null;
  buyerPhone?: string | null;
  buyerEmail?: string | null;
  buyerAddress?: string | null;
  saleRegime: SaleRegime | string;
  subTotal: number;
  totalDiscount: number;
  totalVatAmount: number;
  totalPayable: number;
  totalPayableInWord?: string | null;
  status: string;
  notes?: string | null;
  convertedOrderId?: number | null;
  createdBy?: number | null;
  createdOn: string;
  modifiedBy?: number | null;
  modifiedOn?: string | null;
  items: QuotationItemDto[];
};

export type QuotationsPagedResult = {
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: QuotationDto[];
};

export type CreateQuotationItemRequest = {
  productId: string;
  productName?: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  discountRate: number;
  discountAmount: number;
  vatRate: number;
};

export type CreateQuotationRequest = {
  companyId?: number;
  quotationDate?: string;
  validUntil?: string;
  customerId?: number | null;
  buyerName?: string;
  buyerVatNumber?: string;
  buyerPhone?: string;
  buyerEmail?: string;
  buyerAddress?: string;
  saleRegime: SaleRegime;
  notes?: string;
  status?: string;
  items: CreateQuotationItemRequest[];
};

export type ConvertQuotationRequest = {
  companyId?: number;
  paymentType: string;
  paidAmount?: number;
  orderStatus?: string;
  comment?: string;
  shiftId?: number;
};

export type ConvertQuotationResponseDto = {
  quotationId: number;
  quotationNumber: string;
  status: string;
  convertedOrderId: number;
  orderNumber: string;
  order: Order;
};

export type ReturnBatchLineRequest = {
  orderItemId?: number;
  productId: string;
  qty: number;
  restockInventory: boolean;
  unitPrice?: number;
  vatRate?: number;
  reason?: string;
  note?: string;
};

export type CreateReturnBatchRequest = {
  companyId?: number;
  orderId?: number | null;
  customerId?: number | null;
  paymentType: string;
  reason?: string;
  note?: string;
  items: ReturnBatchLineRequest[];
};

export type ReturnItemDto = {
  returnId: number;
  companyId: number;
  orderId: number;
  saleItemId?: number | null;
  orderItemId?: number | null;
  productId: string;
  productName: string;
  qty: number;
  unit: string;
  retailPrice: number;
  total: number;
  vatAmount: number;
  returnDate?: string | null;
  discountRate: number;
  discountAmount: number;
  tax1Rate: number;
  tax2Rate: number;
  tax3Rate: number;
  tax1Amount: number;
  tax2Amount: number;
  tax3Amount: number;
  cessRate: number;
  cessAmount: number;
  restockInventory: boolean;
  creditNoteOrderId?: number | null;
  creditNoteNumber?: string | null;
  reason?: string | null;
  note: string;
  receivedBy: string;
  custNo: string;
  custName: string;
  logDate?: string | null;
  status: number;
  zatcaUuid?: string | null;
  zatcaIcv?: number | null;
  zatcaQrBase64?: string | null;
  zatcaStatus?: string | null;
};

export type ReturnBatchResponseDto = {
  creditNoteOrderId: number;
  creditNoteNumber: string;
  parentOrderId?: number | null;
  parentOrderNumber?: string | null;
  companyId: number;
  customerId: number;
  customerName: string;
  totalRefund: number;
  totalVat: number;
  totalPayableInWord: string;
  zatcaUuid?: string | null;
  zatcaIcv?: number | null;
  zatcaHash?: string | null;
  zatcaPreviousHash?: string | null;
  zatcaQrBase64?: string | null;
  zatcaStatus?: string | null;
  items: ReturnItemDto[];
};

export type PosCartLineItem = {
  _key: string;
  productId: string;
  barcode?: string;
  productName: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  discountRate: number;
  vatRate: number;
  isTaxExempt?: boolean;
  availableStock?: number;
  note?: string;
};

export type PosTabSession = {
  id: string;
  title: string;
  saleRegime: SaleRegime;
  customerId: number | null;
  customerName: string;
  buyerName: string;
  buyerVatNumber: string;
  buyerCrNumber: string;
  buyerPhone: string;
  shippingAddress: string;
  paymentType: string;
  discountType: 'percent' | 'amount';
  discountValue: number;
  shippingFee: number;
  paidAmountStr: string;
  isCustomPaidAmount: boolean;
  notes: string;
  items: PosCartLineItem[];
};
