/*
 * Project: Umbrella-POS
 * Shared Types for Browser-Printable A4 / 80mm / 57mm Tax Invoices, Credit/Debit Notes & Quotations
 */

export type PrintLayoutFormat = 'a4' | '80mm' | '57mm';

export type PrintableDocumentKind =
  | 'simplified'
  | 'standard'
  | 'credit'
  | 'debit'
  | 'quotation';

export interface PrintableSellerInfo {
  companyName?: string;
  legalNameAr?: string;
  branchName?: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  vatNumber?: string;
  crNumber?: string;
  logoUrl?: string;
  footerMessage?: string;
}

export interface PrintableDocumentItem {
  id?: string | number;
  productId?: string;
  productCode?: string;
  productName: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  discountAmount?: number;
  vatRate?: number;
  vatAmount?: number;
  lineTotal: number;
}

export interface PrintableZatcaDoc {
  id?: string;
  uuid?: string;
  icv?: number;
  kind?: string;
  invoiceTypeCode?: string;
  invoiceSubType?: string;
  hash?: string;
  previousHash?: string;
  qr?: string;
  reportStatus?: string;
  clearanceStatus?: string;
  referenceUuid?: string;
  orderNumber?: string;
  issuedAtKsa?: string;
  at?: string;
}

export interface PrintableDocument {
  documentNumber: string;
  documentDate: string;
  validUntil?: string | null;
  kind: PrintableDocumentKind;
  saleRegime?: 'Retail' | 'B2B' | string;
  paymentType?: string;
  orderStatus?: string;
  parentOrderNumber?: string | null;
  // Buyer details
  buyerName?: string | null;
  buyerVatNumber?: string | null;
  buyerCrNumber?: string | null;
  buyerPhone?: string | null;
  buyerAddress?: string | null;
  // Amounts (SAR)
  subTotalExclVat: number;
  totalDiscount?: number;
  shippingFee?: number;
  totalVatAmount: number;
  totalPayable: number;
  paidAmount?: number;
  changeDue?: number;
  totalPayableInWord?: string;
  notes?: string | null;
  // Lines & ZATCA
  items: PrintableDocumentItem[];
  zatca?: PrintableZatcaDoc | null;
}
