/*
 * Project: Umbrella-POS
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 */
import type { StockItem } from 'src/sections/stocks/types';
import type { Customer, CustomerRequest } from 'src/sections/customer/customer-type';
import type {
  PrintableZatcaDoc,
  PrintableDocument,
  PrintableDocumentKind,
} from 'src/components/invoice-print';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';
import { toSaudiRiyalsInWords } from 'src/utils/currency-words';

import type {
  Order,
  HeldCartDto,
  OrderKpiDto,
  ZatcaDocDto,
  QuotationDto,
  ReturnItemDto,
  PosBootstrapDto,
  OrderQueryParams,
  OrdersPagedResult,
  CreateOrderRequest,
  DebitNoteResponseDto,
  QuotationsPagedResult,
  CreateHeldCartRequest,
  CreateDebitNoteRequest,
  CreateQuotationRequest,
  ReturnBatchResponseDto,
  ConvertQuotationRequest,
  UpdateOrderStatusRequest,
  CreateReturnBatchRequest,
  ConvertQuotationResponseDto,
} from './order-type';

export const BUYER_VAT_REGEX = /^3\d{13}3$/;

export function formatSar(amount: number | string | null | undefined, currency: string = 'SAR'): string {
  const num = Number(amount ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  return `${currency} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getApiErrorMessage(err: any, fallback: string = 'An unexpected error occurred'): string {
  const responseData = err?.response?.data;
  if (responseData) {
    if (responseData.errors && typeof responseData.errors === 'object') {
      const errorList: string[] = [];
      if (Array.isArray(responseData.errors)) {
        responseData.errors.forEach((e: any) => {
          if (typeof e === 'string' && e.trim()) errorList.push(e.trim());
          else if (e?.message) errorList.push(String(e.message).trim());
          else if (e?.errorMessage) errorList.push(String(e.errorMessage).trim());
        });
      } else {
        Object.values(responseData.errors).forEach((msgs) => {
          if (Array.isArray(msgs)) {
            msgs.forEach((m) => {
              if (typeof m === 'string' && m.trim()) errorList.push(m.trim());
            });
          } else if (typeof msgs === 'string' && msgs.trim()) {
            errorList.push(msgs.trim());
          }
        });
      }
      if (errorList.length > 0) return errorList.join(', ');
    }
    if (typeof responseData.message === 'string' && responseData.message.trim()) {
      return responseData.message.trim();
    }
    if (typeof responseData.detail === 'string' && responseData.detail.trim()) {
      return responseData.detail.trim();
    }
    if (typeof responseData.error === 'string' && responseData.error.trim()) {
      return responseData.error.trim();
    }
    if (typeof responseData.title === 'string' && responseData.title.trim()) {
      return responseData.title.trim();
    }
    if (typeof responseData === 'string' && responseData.trim()) {
      return responseData.trim();
    }
  }
  return err?.message || fallback;
}

export function resolveOrderDocumentKind(order: Order): PrintableDocumentKind {
  if (order.documentType === 'CreditNote' || order.invoiceTypeCode === '381') {
    return 'credit';
  }
  if (order.documentType === 'DebitNote' || order.invoiceTypeCode === '383') {
    return 'debit';
  }
  if (
    order.saleRegime === 'B2B' ||
    order.documentType === 'B2BInvoice' ||
    order.invoiceSubType === '0100000'
  ) {
    return 'standard';
  }
  return 'simplified';
}

export function mapZatcaDtoToPrintable(z?: ZatcaDocDto | null): PrintableZatcaDoc | null {
  if (!z) return null;
  return {
    id: z.id,
    uuid: z.uuid,
    icv: z.icv,
    kind: z.kind,
    invoiceTypeCode: z.invoiceTypeCode ?? undefined,
    invoiceSubType: z.invoiceSubType ?? undefined,
    hash: z.hash,
    previousHash: z.previousHash,
    qr: z.qr,
    reportStatus: z.reportStatus,
    clearanceStatus: z.clearanceStatus ?? undefined,
    referenceUuid: z.referenceUuid ?? undefined,
    orderNumber: z.orderNumber ?? undefined,
    issuedAtKsa: z.issuedAtKsa,
    at: z.at,
  };
}

export function mapOrderToPrintableDocument(
  order: Order,
  zatcaDoc?: ZatcaDocDto | null,
  overrideKind?: PrintableDocumentKind
): PrintableDocument {
  const kind = overrideKind ?? resolveOrderDocumentKind(order);
  const vatTotal = Number(order.totalVatAmount ?? 0) + Number(order.totalTax ?? 0);
  const totalPayable = Number(order.totalPayable ?? 0);
  const totalDiscount = Number(order.totalDiscount ?? 0);
  const shippingFee = Number(order.shippingFee ?? 0);
  const subTotalExclVat = Math.max(0, totalPayable - vatTotal - shippingFee);
  const paidAmount = Number(order.paidAmount ?? totalPayable);

  const zatca: PrintableZatcaDoc | null = zatcaDoc
    ? mapZatcaDtoToPrintable(zatcaDoc)
    : order.zatcaUuid || order.zatcaQrBase64 || order.zatcaIcv
      ? {
          uuid: order.zatcaUuid,
          icv: order.zatcaIcv,
          hash: order.zatcaHash,
          previousHash: order.zatcaPreviousHash,
          qr: order.zatcaQrBase64,
          reportStatus: order.zatcaStatus,
          invoiceTypeCode: order.invoiceTypeCode,
          invoiceSubType: order.invoiceSubType,
          orderNumber: order.orderNumber,
          kind,
        }
      : null;

  const items = (order.items ?? []).map((it) => {
    const itemVat =
      Number(it.vatAmount ?? 0) +
      Number(it.tax1Amount ?? 0) +
      Number(it.tax2Amount ?? 0) +
      Number(it.tax3Amount ?? 0) +
      Number(it.cessAmount ?? 0);
    return {
      id: it.id,
      productId: it.productId,
      productCode: it.productId,
      productName: it.productName || it.productId,
      unit: it.unit || 'PCS',
      quantity: Number(it.quantity ?? 0),
      unitPrice: Number(it.retailPrice ?? 0),
      discountAmount: Number(it.discountAmount ?? 0),
      vatRate: Number(it.vatRate ?? 15),
      vatAmount: itemVat,
      lineTotal: Number(it.total ?? 0),
    };
  });

  // For Debit Notes (383) that have no OrderItems rows, render a clean single adjustment line
  const finalItems =
    items.length > 0
      ? items
      : kind === 'debit'
        ? [
            {
              id: order.id,
              productId: 'DN-383',
              productCode: '383',
              productName: order.statusReason || order.comment || 'Debit Note Adjustment',
              unit: 'SVC',
              quantity: 1,
              unitPrice: subTotalExclVat,
              vatRate: 15,
              vatAmount: vatTotal,
              lineTotal: totalPayable,
            },
          ]
        : [];

  return {
    documentNumber: order.orderNumber,
    documentDate: order.orderDate || order.createdOn || new Date().toISOString(),
    kind,
    saleRegime: order.saleRegime || (kind === 'standard' ? 'B2B' : 'Retail'),
    paymentType: order.paymentType || 'Cash',
    orderStatus: order.orderStatus,
    parentOrderNumber: order.parentOrderNumber,
    buyerName: order.customerName,
    buyerVatNumber: order.customerVatNumber,
    buyerCrNumber: order.customerCrNumber,
    buyerAddress: order.shippingAddress,
    subTotalExclVat,
    totalDiscount,
    shippingFee,
    totalVatAmount: vatTotal,
    totalPayable,
    paidAmount,
    changeDue: Math.max(0, paidAmount - totalPayable),
    totalPayableInWord: order.totalPayableInWord || toSaudiRiyalsInWords(totalPayable),
    notes: order.statusReason || order.comment,
    items: finalItems,
    zatca,
  };
}

export function mapQuotationToPrintableDocument(q: QuotationDto): PrintableDocument {
  return {
    documentNumber: q.quotationNumber,
    documentDate: q.quotationDate || q.createdOn || new Date().toISOString(),
    validUntil: q.validUntil,
    kind: 'quotation',
    saleRegime: q.saleRegime || 'Retail',
    buyerName: q.buyerName,
    buyerVatNumber: q.buyerVatNumber,
    buyerPhone: q.buyerPhone,
    buyerAddress: q.buyerAddress,
    subTotalExclVat: Number(q.subTotal ?? 0),
    totalDiscount: Number(q.totalDiscount ?? 0),
    totalVatAmount: Number(q.totalVatAmount ?? 0),
    totalPayable: Number(q.totalPayable ?? 0),
    totalPayableInWord: q.totalPayableInWord || toSaudiRiyalsInWords(q.totalPayable),
    notes: q.notes,
    items: (q.items ?? []).map((it) => ({
      id: it.id,
      productId: it.productId,
      productCode: it.productId,
      productName: it.productName,
      unit: it.unit || 'PCS',
      quantity: Number(it.quantity),
      unitPrice: Number(it.unitPrice),
      discountAmount: Number(it.discountAmount ?? 0),
      vatRate: Number(it.vatRate ?? 15),
      vatAmount: Number(it.vatAmount ?? 0),
      lineTotal: Number(it.lineTotal),
    })),
    zatca: null,
  };
}

export function mapReturnBatchToPrintableDocument(batch: ReturnBatchResponseDto): PrintableDocument {
  const totalRefund = Number(batch.totalRefund ?? 0);
  const totalVat = Number(batch.totalVat ?? 0);
  return {
    documentNumber: batch.creditNoteNumber,
    documentDate: new Date().toISOString(),
    kind: 'credit',
    saleRegime: 'Retail',
    paymentType: 'Refund',
    parentOrderNumber: batch.parentOrderNumber,
    buyerName: batch.customerName,
    subTotalExclVat: Math.max(0, totalRefund - totalVat),
    totalVatAmount: totalVat,
    totalPayable: totalRefund,
    paidAmount: totalRefund,
    changeDue: 0,
    totalPayableInWord: batch.totalPayableInWord || toSaudiRiyalsInWords(totalRefund),
    items: (batch.items ?? []).map((it) => ({
      id: it.returnId,
      productId: it.productId,
      productCode: it.productId,
      productName: it.productName,
      unit: it.unit || 'PCS',
      quantity: Number(it.qty),
      unitPrice: Number(it.retailPrice),
      vatAmount: Number(it.vatAmount ?? 0),
      lineTotal: Number(it.total),
    })),
    zatca: batch.zatcaUuid
      ? {
          uuid: batch.zatcaUuid,
          icv: batch.zatcaIcv ?? undefined,
          hash: batch.zatcaHash ?? undefined,
          previousHash: batch.zatcaPreviousHash ?? undefined,
          qr: batch.zatcaQrBase64 ?? undefined,
          reportStatus: batch.zatcaStatus ?? undefined,
          invoiceTypeCode: '381',
          orderNumber: batch.creditNoteNumber,
          kind: 'credit',
        }
      : null,
  };
}

export function mapReturnItemsToPrintableDocument(
  items: ReturnItemDto[],
  orderNumber?: string | null
): PrintableDocument {
  const first = items[0];
  const totalRefund = items.reduce((sum, r) => sum + Number(r.total ?? 0), 0);
  const totalVat = items.reduce((sum, r) => sum + Number(r.vatAmount ?? 0), 0);
  const cnNo = first?.creditNoteNumber || `CN-${first?.returnId ?? '001'}`;

  return {
    documentNumber: cnNo,
    documentDate: first?.returnDate || first?.logDate || new Date().toISOString(),
    kind: 'credit',
    saleRegime: 'Retail',
    paymentType: 'Refund',
    parentOrderNumber: orderNumber || (first?.orderId ? `#${first.orderId}` : undefined),
    buyerName: first?.custName || 'Walk-In Customer',
    subTotalExclVat: Math.max(0, totalRefund - totalVat),
    totalVatAmount: totalVat,
    totalPayable: totalRefund,
    paidAmount: totalRefund,
    changeDue: 0,
    totalPayableInWord: toSaudiRiyalsInWords(totalRefund),
    notes: first?.reason || first?.note,
    items: items.map((it) => ({
      id: it.returnId,
      productId: it.productId,
      productCode: it.productId,
      productName: it.productName,
      unit: it.unit || 'PCS',
      quantity: Number(it.qty),
      unitPrice: Number(it.retailPrice),
      vatAmount: Number(it.vatAmount ?? 0),
      lineTotal: Number(it.total),
    })),
    zatca: first?.zatcaUuid
      ? {
          uuid: first.zatcaUuid,
          icv: first.zatcaIcv ?? undefined,
          qr: first.zatcaQrBase64 ?? undefined,
          reportStatus: first.zatcaStatus ?? undefined,
          invoiceTypeCode: '381',
          orderNumber: cnNo,
          kind: 'credit',
        }
      : null,
  };
}

const resolveCompanyId = (companyId?: string | number | null): number | undefined => {
  const raw = companyId ?? (typeof window !== 'undefined' ? localStorage.getItem('companyId') : null);
  if (raw === null || raw === undefined || raw === '') return undefined;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : undefined;
};

export const orderService = {
  // ── POS Bootstrap & Held Carts ─────────────────────────────────────────
  getPosBootstrap: async (companyId?: string | number | null): Promise<PosBootstrapDto> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.POS.BOOTSTRAP, {
      params: cid ? { companyId: cid } : undefined,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getHeldCarts: async (
    companyId?: string | number | null,
    mineOnly: boolean = false
  ): Promise<HeldCartDto[]> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.POS.HELD_CARTS, {
      params: {
        ...(cid ? { companyId: cid } : {}),
        mineOnly,
      },
    });
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  holdCart: async (payload: CreateHeldCartRequest): Promise<HeldCartDto> => {
    const cid = resolveCompanyId(payload.companyId);
    const response = await axiosInstance.post(ENDPOINTS.POS.HELD_CARTS, {
      ...payload,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  recallHeldCart: async (
    id: number,
    companyId?: string | number | null
  ): Promise<HeldCartDto> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.post(ENDPOINTS.POS.RECALL_HELD_CART(id), null, {
      params: cid ? { companyId: cid } : undefined,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  discardHeldCart: async (id: number, companyId?: string | number | null): Promise<void> => {
    const cid = resolveCompanyId(companyId);
    await axiosInstance.delete(ENDPOINTS.POS.HELD_CART_DELETE(id), {
      params: cid ? { companyId: cid } : undefined,
    });
  },

  // ── Customers & Stocks / Barcode Lookup ────────────────────────────────
  getCustomers: async (companyId?: string | number | null): Promise<Customer[]> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.CUSTOMER.LIST(cid));
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getWalkInCustomer: async (companyId?: string | number | null): Promise<Customer> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.CUSTOMER.WALK_IN(cid));
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  createCustomer: async (
    payload: CustomerRequest & { vatNumber?: string; crNumber?: string; customerType?: string },
    companyId?: string | number | null
  ): Promise<Customer> => {
    const cid = resolveCompanyId(payload.companyId ?? companyId);
    const response = await axiosInstance.post(ENDPOINTS.CUSTOMER.CREATE(cid), {
      ...payload,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getStocks: async (
    companyId?: string | number | null,
    search?: string
  ): Promise<StockItem[]> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.STOCK.LIST(cid), {
      params: {
        isActive: true,
        ...(search ? { search } : {}),
      },
    });
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  lookupStockByCode: async (
    code: string,
    companyId?: string | number | null
  ): Promise<StockItem> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.STOCK.LOOKUP, {
      params: {
        code: code.trim(),
        ...(cid ? { companyId: cid } : {}),
      },
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  // ── Orders, KPIs, Export, Status, Debit Note ───────────────────────────
  getOrders: async (companyId?: string | number | null): Promise<Order[]> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.ORDER.LIST_QUERY, {
      params: {
        ...(cid ? { companyId: cid } : {}),
        page: 1,
        pageSize: 200,
      },
    });
    const payload = response.data?.data ?? response.data?.result ?? response.data;
    if (Array.isArray(payload)) return payload;
    return Array.isArray(payload?.items) ? payload.items : [];
  },

  getOrdersPaged: async (params: OrderQueryParams): Promise<OrdersPagedResult> => {
    const cid = resolveCompanyId(params.companyId);
    const response = await axiosInstance.get(ENDPOINTS.ORDER.LIST_QUERY, {
      params: {
        ...params,
        companyId: cid,
      },
    });
    const payload = response.data?.data ?? response.data?.result ?? response.data;
    return {
      totalCount: Number(payload?.totalCount ?? 0),
      page: Number(payload?.page ?? params.page ?? 1),
      pageSize: Number(payload?.pageSize ?? params.pageSize ?? 25),
      totalPages: Number(payload?.totalPages ?? 1),
      items: Array.isArray(payload?.items) ? payload.items : [],
    };
  },

  getOrderKpis: async (params: OrderQueryParams): Promise<OrderKpiDto> => {
    const cid = resolveCompanyId(params.companyId);
    const response = await axiosInstance.get(ENDPOINTS.ORDER.KPIS, {
      params: {
        ...params,
        companyId: cid,
      },
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  exportOrdersCsv: async (params: OrderQueryParams): Promise<Blob> => {
    const cid = resolveCompanyId(params.companyId);
    const response = await axiosInstance.get(ENDPOINTS.ORDER.EXPORT, {
      params: {
        ...params,
        companyId: cid,
      },
      responseType: 'blob',
    });
    return response.data;
  },

  getOrderById: async (id: number | string, companyId?: string | number | null): Promise<Order> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.ORDER.DETAILS(id, cid));
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  createOrder: async (
    data: CreateOrderRequest | any,
    companyId?: string | number | null
  ): Promise<Order> => {
    const cid = resolveCompanyId(data?.companyId ?? companyId);
    const response = await axiosInstance.post(ENDPOINTS.ORDER.CREATE(cid), {
      ...data,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateOrder: async (
    id: number | string,
    data: any,
    companyId?: string | number | null
  ): Promise<Order> => {
    const cid = resolveCompanyId(data?.companyId ?? companyId);
    const cleanId = typeof id === 'string' ? parseInt(id, 10) || id : id;
    const response = await axiosInstance.put(ENDPOINTS.ORDER.UPDATE(cleanId, cid), {
      ...data,
      id: cleanId,
      orderId: cleanId,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateOrderStatus: async (
    id: number | string,
    payload: UpdateOrderStatusRequest
  ): Promise<Order> => {
    const cid = resolveCompanyId(payload.companyId);
    const response = await axiosInstance.patch(ENDPOINTS.ORDER.UPDATE_STATUS(id), {
      ...payload,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  issueDebitNote: async (
    parentOrderId: number | string,
    payload: CreateDebitNoteRequest
  ): Promise<DebitNoteResponseDto> => {
    const cid = resolveCompanyId(payload.companyId);
    const response = await axiosInstance.post(ENDPOINTS.ORDER.DEBIT_NOTE(parentOrderId), {
      ...payload,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  deleteOrder: async (id: number | string, companyId?: string | number | null): Promise<void> => {
    const cid = resolveCompanyId(companyId);
    await axiosInstance.delete(ENDPOINTS.ORDER.DELETE(id, cid));
  },

  // ── ZATCA ──────────────────────────────────────────────────────────────
  getZatcaDocByOrder: async (
    orderId: number | string,
    companyId?: string | number | null
  ): Promise<ZatcaDocDto | null> => {
    const cid = resolveCompanyId(companyId);
    try {
      const response = await axiosInstance.get(ENDPOINTS.ZATCA.DOC_BY_ORDER(orderId), {
        params: cid ? { companyId: cid } : undefined,
      });
      return response.data?.data ?? response.data?.result ?? response.data ?? null;
    } catch {
      return null;
    }
  },

  // ── Quotations ─────────────────────────────────────────────────────────
  getQuotations: async (params: {
    companyId?: number | string | null;
    search?: string;
    status?: string;
    saleRegime?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    pageSize?: number;
  }): Promise<QuotationsPagedResult> => {
    const cid = resolveCompanyId(params.companyId);
    const response = await axiosInstance.get(ENDPOINTS.QUOTATION.LIST, {
      params: {
        ...params,
        companyId: cid,
      },
    });
    const payload = response.data?.data ?? response.data?.result ?? response.data;
    return {
      totalCount: Number(payload?.totalCount ?? 0),
      page: Number(payload?.page ?? params.page ?? 1),
      pageSize: Number(payload?.pageSize ?? params.pageSize ?? 50),
      totalPages: Number(payload?.totalPages ?? 1),
      items: Array.isArray(payload?.items) ? payload.items : [],
    };
  },

  getQuotationById: async (
    id: number | string,
    companyId?: string | number | null
  ): Promise<QuotationDto> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.QUOTATION.DETAILS(id), {
      params: cid ? { companyId: cid } : undefined,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  createQuotation: async (
    payload: CreateQuotationRequest,
    companyId?: string | number | null
  ): Promise<QuotationDto> => {
    const cid = resolveCompanyId(payload.companyId ?? companyId);
    const response = await axiosInstance.post(ENDPOINTS.QUOTATION.CREATE, {
      ...payload,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateQuotation: async (
    id: number | string,
    payload: CreateQuotationRequest,
    companyId?: string | number | null
  ): Promise<QuotationDto> => {
    const cid = resolveCompanyId(payload.companyId ?? companyId);
    const response = await axiosInstance.put(ENDPOINTS.QUOTATION.UPDATE(id), {
      ...payload,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateQuotationStatus: async (
    id: number | string,
    payload: { companyId?: number; status: string; reason?: string }
  ): Promise<QuotationDto> => {
    const cid = resolveCompanyId(payload.companyId);
    const response = await axiosInstance.patch(`${ENDPOINTS.QUOTATION.DETAILS(id)}/status`, {
      ...payload,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  deleteQuotation: async (id: number | string, companyId?: string | number | null): Promise<void> => {
    const cid = resolveCompanyId(companyId);
    await axiosInstance.delete(ENDPOINTS.QUOTATION.DELETE(id), {
      params: cid ? { companyId: cid } : undefined,
    });
  },

  convertQuotationToOrder: async (
    id: number | string,
    payload: ConvertQuotationRequest
  ): Promise<ConvertQuotationResponseDto> => {
    const cid = resolveCompanyId(payload.companyId);
    const response = await axiosInstance.post(ENDPOINTS.QUOTATION.CONVERT_TO_ORDER(id), {
      ...payload,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  // ── Return Items ───────────────────────────────────────────────────────
  getReturns: async (
    companyId?: string | number | null,
    orderId?: number,
    search?: string
  ): Promise<ReturnItemDto[]> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.RETURN.LIST(cid), {
      params: {
        ...(orderId ? { orderId } : {}),
        ...(search ? { search } : {}),
      },
    });
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getReturnsByOrderId: async (
    orderId: number | string,
    companyId?: string | number | null
  ): Promise<ReturnItemDto[]> => {
    const cid = resolveCompanyId(companyId);
    const response = await axiosInstance.get(ENDPOINTS.RETURN.BY_ORDER(orderId, cid));
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  processBatchReturn: async (
    payload: CreateReturnBatchRequest,
    companyId?: string | number | null
  ): Promise<ReturnBatchResponseDto> => {
    const cid = resolveCompanyId(payload.companyId ?? companyId);
    const response = await axiosInstance.post(ENDPOINTS.RETURN.BATCH(cid), {
      ...payload,
      companyId: cid,
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },
};
