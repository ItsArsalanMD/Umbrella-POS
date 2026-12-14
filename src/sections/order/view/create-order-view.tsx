/*
 * Project: Umbrella-POS
 * Multi-Tab POS Register (Retail 0200000 & Corporate B2B 0100000, Barcode F2, Hold/Recall F8/F9,
 * Quick Cash Tender, SAR Words, Save Quotation QTE, Complete Sale & ZATCA Print)
 */
import type { StockItem } from 'src/sections/stocks/types';
import type { Customer } from 'src/sections/customer/customer-type';
import type { PrintLayoutFormat, PrintableDocument } from 'src/components/invoice-print';

import { useRef, useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import Autocomplete from '@mui/material/Autocomplete';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { toSaudiRiyalsInWords } from 'src/utils/currency-words';
import { usePosShortcuts, POS_SHORTCUT_DEFINITIONS } from 'src/utils/shortcuts';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';
import { PrintDocumentModal } from 'src/components/invoice-print';

import { useAuth } from 'src/auth/auth-context';

import {
  formatSar,
  orderService,
  BUYER_VAT_REGEX,
  getApiErrorMessage,
  mapOrderToPrintableDocument,
  mapQuotationToPrintableDocument,
} from '../order-service';

import type {
  SaleRegime,
  HeldCartDto,
  PosTabSession,
  PosBootstrapDto,
  PosCartLineItem,
} from '../order-type';

// ----------------------------------------------------------------------

const CARD_SX = {
  bgcolor: '#FFFFFF',
  borderRadius: '16px',
  border: '1px solid #E5E8EB',
  boxShadow: '0 1px 3px rgba(28,37,46,0.06), 0 8px 24px rgba(28,37,46,0.04)',
};

const PAYMENT_METHODS = ['Cash', 'Card', 'Mada', 'STC Pay', 'Bank Transfer', 'Credit'];
const QUICK_CASH_DELTAS = [10, 20, 50, 100, 500];

let _tabSeq = 1;
let _lineSeq = 1;

function createEmptyTab(bootstrap: PosBootstrapDto | null, indexLabel?: string): PosTabSession {
  const label = indexLabel || `Order ${_tabSeq++}`;
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: label,
    saleRegime: 'Retail',
    customerId: bootstrap?.walkInCustomerId ?? null,
    customerName: bootstrap?.walkInCustomerName || 'Walk-In Customer',
    buyerName: '',
    buyerVatNumber: '',
    buyerCrNumber: '',
    buyerPhone: '',
    shippingAddress: '',
    paymentType: 'Cash',
    discountType: 'amount',
    discountValue: 0,
    shippingFee: 0,
    paidAmountStr: '0.00',
    isCustomPaidAmount: false,
    notes: '',
    items: [],
  };
}

function computeTabTotals(tab: PosTabSession, defaultVatRate: number) {
  let subtotalExclVat = 0;
  let itemDiscounts = 0;
  let totalVat = 0;

  tab.items.forEach((it) => {
    const gross = it.unitPrice * it.quantity;
    const disc = Math.round(gross * ((it.discountRate || 0) / 100) * 100) / 100;
    const net = Math.max(0, gross - disc);
    const rate = it.isTaxExempt ? 0 : it.vatRate ?? defaultVatRate;
    const vat = Math.round(net * (rate / 100) * 100) / 100;

    subtotalExclVat += net;
    itemDiscounts += disc;
    totalVat += vat;
  });

  const grossWithVat = subtotalExclVat + totalVat;
  let overallDiscount = 0;
  if (tab.discountValue > 0) {
    overallDiscount =
      tab.discountType === 'percent'
        ? Math.round(grossWithVat * (tab.discountValue / 100) * 100) / 100
        : Math.min(grossWithVat, tab.discountValue);
  }

  const shipping = Math.max(0, Number(tab.shippingFee || 0));
  const totalPayable = Math.max(0, Math.round((grossWithVat + shipping - overallDiscount) * 100) / 100);
  const totalDiscount = Math.round((itemDiscounts + overallDiscount) * 100) / 100;

  return {
    subtotalExclVat: Math.round(subtotalExclVat * 100) / 100,
    totalVat: Math.round(totalVat * 100) / 100,
    totalDiscount,
    overallDiscount,
    shipping,
    totalPayable,
  };
}

export function CreateOrderView() {
  const { companyId: authCompanyId, isSuperAdmin } = useAuth();

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    authCompanyId ? String(authCompanyId) : ''
  );
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const activeCompanyId = isSuperAdmin
    ? selectedCompanyId
      ? Number(selectedCompanyId)
      : authCompanyId
        ? Number(authCompanyId)
        : undefined
    : authCompanyId
      ? Number(authCompanyId)
      : undefined;

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => {
          setCompaniesList(list);
          if (!selectedCompanyId && list.length > 0) {
            setSelectedCompanyId(String(list[0].companyId ?? list[0].id));
          }
        })
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin, selectedCompanyId]);

  // Bootstrap & Master Data
  const [bootstrap, setBootstrap] = useState<PosBootstrapDto | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  // Multi-tab register state
  const [tabs, setTabs] = useState<PosTabSession[]>(() => [createEmptyTab(null, 'Order 1')]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  // Barcode & Catalog Search
  const barcodeInputRef = useRef<HTMLInputElement | null>(null);
  const customerInputRef = useRef<HTMLInputElement | null>(null);
  const [barcodeText, setBarcodeText] = useState('');
  const [barcodeBusy, setBarcodeBusy] = useState(false);
  const [scanBanner, setScanBanner] = useState<{
    message: string;
    severity: 'success' | 'error' | 'info';
  } | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');

  // Hold / Recall Queue
  const [heldCount, setHeldCount] = useState(0);
  const [recallModalOpen, setRecallModalOpen] = useState(false);
  const [heldCarts, setHeldCarts] = useState<HeldCartDto[]>([]);
  const [loadingHeld, setLoadingHeld] = useState(false);

  // Quick Add Customer Dialog
  const [quickCustOpen, setQuickCustOpen] = useState(false);
  const [quickCustName, setQuickCustName] = useState('');
  const [quickCustPhone, setQuickCustPhone] = useState('');
  const [quickCustEmail, setQuickCustEmail] = useState('');
  const [quickCustVat, setQuickCustVat] = useState('');
  const [quickCustCr, setQuickCustCr] = useState('');
  const [quickCustAddress, setQuickCustAddress] = useState('');
  const [quickCustSaving, setQuickCustSaving] = useState(false);

  // Submission & Print State
  const [submittingSale, setSubmittingSale] = useState(false);
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<PrintableDocument | null>(null);
  const [printLayout, setPrintLayout] = useState<PrintLayoutFormat>('80mm');

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({ open: false, message: '', severity: 'success' });

  const notify = useCallback(
    (message: string, severity: 'success' | 'error' | 'warning' | 'info' = 'success') => {
      setSnackbar({ open: true, message, severity });
    },
    []
  );

  const defaultVatRate = bootstrap?.defaultVatRate && bootstrap.defaultVatRate > 0
    ? bootstrap.defaultVatRate
    : 15;
  const currency = bootstrap?.currency || 'SAR';

  // Load Bootstrap + Customers + Stocks
  const loadRegisterData = useCallback(async () => {
    setLoadingInit(true);
    try {
      const [boot, custList, stockList] = await Promise.all([
        orderService.getPosBootstrap(activeCompanyId),
        orderService.getCustomers(activeCompanyId).catch(() => []),
        orderService.getStocks(activeCompanyId).catch(() => []),
      ]);
      setBootstrap(boot);
      setCustomers(custList);
      setStocks(stockList);
      setHeldCount(boot?.heldCartsCount ?? 0);

      // Hydrate walk-in customerId on any tab missing a customerId
      if (boot?.walkInCustomerId) {
        setTabs((prev) =>
          prev.map((t) =>
            t.customerId === null
              ? {
                  ...t,
                  customerId: boot.walkInCustomerId,
                  customerName: boot.walkInCustomerName || 'Walk-In Customer',
                }
              : t
          )
        );
      }
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to initialize POS Register.'), 'error');
    } finally {
      setLoadingInit(false);
    }
  }, [activeCompanyId, notify]);

  useEffect(() => {
    void loadRegisterData();
  }, [loadRegisterData]);

  // Active tab totals
  const totals = useMemo(
    () => computeTabTotals(activeTab, defaultVatRate),
    [activeTab, defaultVatRate]
  );

  const paidAmount = parseFloat(activeTab.paidAmountStr) || 0;
  const changeDue = Math.max(0, Math.round((paidAmount - totals.totalPayable) * 100) / 100);
  const balanceDue = Math.max(0, Math.round((totals.totalPayable - paidAmount) * 100) / 100);
  const amountWords = useMemo(
    () => toSaudiRiyalsInWords(totals.totalPayable),
    [totals.totalPayable]
  );

  const updateActiveTab = useCallback(
    (updater: (tab: PosTabSession) => PosTabSession) => {
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== activeTab.id) return t;
          const next = updater(t);
          if (!next.isCustomPaidAmount) {
            const nextTotals = computeTabTotals(next, defaultVatRate);
            return { ...next, paidAmountStr: nextTotals.totalPayable.toFixed(2) };
          }
          return next;
        })
      );
    },
    [activeTab.id, defaultVatRate]
  );

  // ── Multi-Tab Management ───────────────────────────────────────────────
  const handleNewTab = useCallback(() => {
    const newTab = createEmptyTab(bootstrap);
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
    setTimeout(() => barcodeInputRef.current?.focus(), 60);
  }, [bootstrap]);

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        if (prev.length === 1) {
          const fresh = createEmptyTab(bootstrap, 'Order 1');
          setActiveTabId(fresh.id);
          return [fresh];
        }
        const idx = prev.findIndex((t) => t.id === tabId);
        const filtered = prev.filter((t) => t.id !== tabId);
        if (tabId === activeTabId) {
          const nextTab = filtered[Math.max(0, idx - 1)] || filtered[0];
          setActiveTabId(nextTab.id);
        }
        return filtered;
      });
    },
    [activeTabId, bootstrap]
  );

  // ── Add / Modify Cart Items ────────────────────────────────────────────
  const addStockToActiveTab = useCallback(
    (stock: StockItem, qtyToAdd: number = 1) => {
      const code = stock.productId || String(stock.id ?? '');
      const stockVatRate = Number((stock as any).vatRate ?? 0);
      const isTaxExempt = Boolean((stock as any).isTaxExempt);
      const effectiveVat = isTaxExempt ? 0 : stockVatRate > 0 ? stockVatRate : defaultVatRate;
      const unitPrice = Number(stock.retailPrice ?? stock.costPrice ?? 0);

      updateActiveTab((tab) => {
        const existingIdx = tab.items.findIndex(
          (it) => it.productId.toLowerCase() === code.toLowerCase()
        );
        if (existingIdx >= 0) {
          const updated = [...tab.items];
          const existing = updated[existingIdx];
          updated[existingIdx] = {
            ...existing,
            quantity: Math.round((existing.quantity + qtyToAdd) * 1000) / 1000,
          };
          return { ...tab, items: updated };
        }
        const newLine: PosCartLineItem = {
          _key: `line-${_lineSeq++}`,
          productId: code,
          barcode: (stock as any).barcode || code,
          productName: stock.productName || code,
          unit: stock.units || 'PCS',
          unitPrice,
          quantity: qtyToAdd,
          discountRate: Number(stock.discount ?? 0),
          vatRate: effectiveVat,
          isTaxExempt,
          availableStock: Number(stock.quantity ?? 0),
        };
        return { ...tab, items: [...tab.items, newLine] };
      });
    },
    [defaultVatRate, updateActiveTab]
  );

  const handleBarcodeSubmit = async () => {
    const code = barcodeText.trim();
    if (!code) return;
    setBarcodeBusy(true);
    try {
      const stock = await orderService.lookupStockByCode(code, activeCompanyId);
      addStockToActiveTab(stock, 1);
      setScanBanner({
        message: `Added "${stock.productName}" (${formatSar(stock.retailPrice, currency)})`,
        severity: 'success',
      });
      setBarcodeText('');
    } catch (err: any) {
      // Fallback search in loaded stocks by barcode or productId
      const localMatch = stocks.find(
        (s) =>
          (s as any).barcode?.toLowerCase() === code.toLowerCase() ||
          s.productId?.toLowerCase() === code.toLowerCase()
      );
      if (localMatch) {
        addStockToActiveTab(localMatch, 1);
        setScanBanner({
          message: `Added "${localMatch.productName}" (${formatSar(localMatch.retailPrice, currency)})`,
          severity: 'success',
        });
        setBarcodeText('');
      } else {
        setScanBanner({
          message: getApiErrorMessage(err, `Barcode or product code "${code}" not found.`),
          severity: 'error',
        });
      }
    } finally {
      setBarcodeBusy(false);
      setTimeout(() => barcodeInputRef.current?.focus(), 40);
    }
  };

  // ── Sale Regime Toggle (Retail 0200000 vs Corporate B2B 0100000) ─────────
  const handleRegimeChange = (regime: SaleRegime) => {
    updateActiveTab((tab) => {
      if (regime === 'Retail') {
        return {
          ...tab,
          saleRegime: 'Retail',
          customerId: bootstrap?.walkInCustomerId ?? tab.customerId,
          customerName: bootstrap?.walkInCustomerName || 'Walk-In Customer',
          buyerName: '',
          buyerVatNumber: '',
          buyerCrNumber: '',
        };
      }
      return {
        ...tab,
        saleRegime: 'B2B',
      };
    });
  };

  const handleCustomerSelect = (cust: Customer | null) => {
    if (!cust) {
      updateActiveTab((tab) => ({
        ...tab,
        customerId: bootstrap?.walkInCustomerId ?? null,
        customerName: bootstrap?.walkInCustomerName || 'Walk-In Customer',
        buyerName: '',
        buyerVatNumber: '',
        buyerCrNumber: '',
        buyerPhone: '',
        shippingAddress: '',
      }));
      return;
    }

    const custVat = (cust as any).vatNumber || cust.gstin || '';
    const custCr = (cust as any).crNumber || '';
    const isB2bCust =
      (cust as any).customerType === 'B2B' || BUYER_VAT_REGEX.test(custVat);

    updateActiveTab((tab) => ({
      ...tab,
      saleRegime: isB2bCust ? 'B2B' : tab.saleRegime,
      customerId: cust.customerId,
      customerName: cust.name,
      buyerName: cust.name,
      buyerVatNumber: custVat,
      buyerCrNumber: custCr,
      buyerPhone: cust.phone || '',
      shippingAddress: cust.address || '',
    }));
  };

  // ── Hold Cart (F8) & Recall Cart (F9) ──────────────────────────────────
  const handleHoldCart = useCallback(async () => {
    if (activeTab.items.length === 0) {
      notify('Add at least one item before holding the cart.', 'warning');
      return;
    }
    try {
      await orderService.holdCart({
        companyId: activeCompanyId,
        sessionKey: activeTab.id,
        tabLabel: `${activeTab.title} (${activeTab.items.length} items · ${formatSar(totals.totalPayable, currency)})`,
        customerId: activeTab.customerId,
        saleRegime: activeTab.saleRegime,
        payloadJson: JSON.stringify(activeTab),
      });
      setHeldCount((c) => c + 1);
      notify(`"${activeTab.title}" parked in Held Carts queue (F9 to recall).`, 'info');
      handleCloseTab(activeTab.id);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to hold cart.'), 'error');
    }
  }, [activeCompanyId, activeTab, currency, handleCloseTab, notify, totals.totalPayable]);

  const handleOpenRecall = useCallback(async () => {
    setRecallModalOpen(true);
    setLoadingHeld(true);
    try {
      const list = await orderService.getHeldCarts(activeCompanyId);
      setHeldCarts(list);
      setHeldCount(list.length);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load held carts.'), 'error');
    } finally {
      setLoadingHeld(false);
    }
  }, [activeCompanyId, notify]);

  const handleRecallCart = async (held: HeldCartDto) => {
    try {
      const recalled = await orderService.recallHeldCart(held.id, activeCompanyId);
      const parsed: PosTabSession = JSON.parse(recalled.payloadJson);
      const restoredTab: PosTabSession = {
        ...parsed,
        id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      setTabs((prev) => {
        if (prev.length === 1 && prev[0].items.length === 0) {
          return [restoredTab];
        }
        return [...prev, restoredTab];
      });
      setActiveTabId(restoredTab.id);
      setHeldCarts((prev) => prev.filter((c) => c.id !== held.id));
      setHeldCount((c) => Math.max(0, c - 1));
      setRecallModalOpen(false);
      notify(`Recalled "${restoredTab.title}".`, 'success');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to recall held cart.'), 'error');
    }
  };

  const handleDiscardHeld = async (heldId: number) => {
    try {
      await orderService.discardHeldCart(heldId, activeCompanyId);
      setHeldCarts((prev) => prev.filter((c) => c.id !== heldId));
      setHeldCount((c) => Math.max(0, c - 1));
      notify('Held cart discarded.', 'info');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to discard held cart.'), 'error');
    }
  };

  // ── B2B Validation & Checkout / Save Quotation ─────────────────────────
  const buyerVatTrimmed = activeTab.buyerVatNumber.trim();
  const isBuyerVatInvalid =
    (activeTab.saleRegime === 'B2B' && (!buyerVatTrimmed || !BUYER_VAT_REGEX.test(buyerVatTrimmed))) ||
    (buyerVatTrimmed.length > 0 && !BUYER_VAT_REGEX.test(buyerVatTrimmed));

  const handleCompleteSale = useCallback(async () => {
    if (submittingSale) return;
    if (activeTab.items.length === 0) {
      notify('Cart is empty. Scan or select at least one item.', 'warning');
      barcodeInputRef.current?.focus();
      return;
    }

    if (activeTab.saleRegime === 'B2B') {
      if (!activeTab.buyerName.trim()) {
        notify('Corporate B2B (0100000) requires Buyer Name.', 'error');
        return;
      }
      if (!BUYER_VAT_REGEX.test(buyerVatTrimmed)) {
        notify('Corporate B2B requires a 15-digit Buyer VAT Number matching ^3\\d{13}3$.', 'error');
        return;
      }
    } else if (buyerVatTrimmed && !BUYER_VAT_REGEX.test(buyerVatTrimmed)) {
      notify('Buyer VAT Number must be 15 digits matching ^3\\d{13}3$.', 'error');
      return;
    }

    const resolvedPaymentType = activeTab.paymentType || 'Cash';
    if (resolvedPaymentType === 'Cash' && balanceDue > 0) {
      notify(
        `Cash tendered amount cannot be less than total payable (${formatSar(totals.totalPayable, currency)}).`,
        'error'
      );
      return;
    }

    const resolvedCustomerId =
      activeTab.customerId ?? bootstrap?.walkInCustomerId;

    if (!resolvedCustomerId || resolvedCustomerId <= 0) {
      notify('Walk-in / Customer profile is not initialized yet. Refreshing POS bootstrap...', 'error');
      return;
    }

    setSubmittingSale(true);
    try {
      const payload = {
        companyId: activeCompanyId,
        customerId: resolvedCustomerId,
        paymentType: activeTab.paymentType || 'Cash',
        paidAmount,
        totalDiscount: totals.overallDiscount,
        shippingFee: totals.shipping,
        isIgst: false,
        taxType: 'VAT',
        saleRegime: activeTab.saleRegime,
        buyerName: activeTab.buyerName.trim() || activeTab.customerName,
        buyerVatNumber: buyerVatTrimmed || undefined,
        buyerCrNumber: activeTab.buyerCrNumber.trim() || undefined,
        shiftId: bootstrap?.activeShift?.id,
        comment: activeTab.notes.trim() || undefined,
        shippingAddress: activeTab.shippingAddress.trim() || undefined,
        orderStatus: 'Completed',
        paymentStatus: balanceDue <= 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Unpaid',
        totalPayableInWord: amountWords,
        items: activeTab.items.map((it) => ({
          productId: it.productId,
          productName: it.productName,
          unit: it.unit,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          discountRate: it.discountRate || 0,
          vatRate: it.isTaxExempt ? 0 : it.vatRate,
          note: it.note || '',
        })),
      };

      const createdOrder = await orderService.createOrder(payload, activeCompanyId);
      const zatcaDoc = createdOrder?.id
        ? await orderService.getZatcaDocByOrder(createdOrder.id, activeCompanyId)
        : null;

      const printable = mapOrderToPrintableDocument(createdOrder, zatcaDoc);
      printable.changeDue = changeDue;

      setPrintLayout(activeTab.saleRegime === 'B2B' ? 'a4' : '80mm');
      setPrintDoc(printable);
      setPrintOpen(true);

      notify(`Invoice ${createdOrder.orderNumber} completed & ZATCA signed!`, 'success');
      handleCloseTab(activeTab.id);
      void loadRegisterData();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to complete sale.'), 'error');
    } finally {
      setSubmittingSale(false);
    }
  }, [
    activeCompanyId,
    activeTab,
    amountWords,
    balanceDue,
    bootstrap?.activeShift?.id,
    bootstrap?.walkInCustomerId,
    buyerVatTrimmed,
    changeDue,
    handleCloseTab,
    loadRegisterData,
    notify,
    paidAmount,
    submittingSale,
    totals.overallDiscount,
    totals.shipping,
  ]);

  const handleSaveAsQuotation = async () => {
    if (submittingQuote) return;
    if (activeTab.items.length === 0) {
      notify('Add at least one item to save as a Price Quotation.', 'warning');
      return;
    }
    if (buyerVatTrimmed && !BUYER_VAT_REGEX.test(buyerVatTrimmed)) {
      notify('Buyer VAT Number must be 15 digits matching ^3\\d{13}3$.', 'error');
      return;
    }

    setSubmittingQuote(true);
    try {
      const validUntil = new Date(Date.now() + 14 * 86400_000).toISOString();
      const createdQuote = await orderService.createQuotation(
        {
          companyId: activeCompanyId,
          validUntil,
          customerId: activeTab.customerId,
          buyerName: activeTab.buyerName.trim() || activeTab.customerName,
          buyerVatNumber: buyerVatTrimmed || undefined,
          buyerPhone: activeTab.buyerPhone.trim() || undefined,
          buyerAddress: activeTab.shippingAddress.trim() || undefined,
          saleRegime: activeTab.saleRegime,
          notes: activeTab.notes.trim() || undefined,
          items: activeTab.items.map((it) => ({
            productId: it.productId,
            productName: it.productName,
            unit: it.unit,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            discountRate: it.discountRate || 0,
            discountAmount: 0,
            vatRate: it.isTaxExempt ? 0 : it.vatRate,
          })),
        },
        activeCompanyId
      );

      setPrintLayout('a4');
      setPrintDoc(mapQuotationToPrintableDocument(createdQuote));
      setPrintOpen(true);

      notify(`Quotation ${createdQuote.quotationNumber} saved (Non-Fiscal).`, 'success');
      handleCloseTab(activeTab.id);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to save quotation.'), 'error');
    } finally {
      setSubmittingQuote(false);
    }
  };

  // ── Quick Customer Add ─────────────────────────────────────────────────
  const handleQuickAddCustomer = async () => {
    const name = quickCustName.trim();
    const phone = quickCustPhone.trim();
    const vat = quickCustVat.trim();
    if (!name || !phone) {
      notify('Customer name and phone are required.', 'error');
      return;
    }
    if (vat && !BUYER_VAT_REGEX.test(vat)) {
      notify('Buyer VAT must be 15 digits matching ^3\\d{13}3$.', 'error');
      return;
    }

    setQuickCustSaving(true);
    try {
      const created = await orderService.createCustomer(
        {
          companyId: activeCompanyId,
          name,
          phone,
          emailAddress: quickCustEmail.trim(),
          address: quickCustAddress.trim(),
          city: '',
          gstin: vat,
          vatNumber: vat,
          crNumber: quickCustCr.trim(),
          customerType: vat ? 'B2B' : 'WalkIn',
          status: 'Active',
        },
        activeCompanyId
      );
      setCustomers((prev) => [created, ...prev]);
      handleCustomerSelect(created);
      setQuickCustOpen(false);
      setQuickCustName('');
      setQuickCustPhone('');
      setQuickCustEmail('');
      setQuickCustVat('');
      setQuickCustCr('');
      setQuickCustAddress('');
      notify(`Customer "${created.name}" created & selected.`, 'success');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to create customer.'), 'error');
    } finally {
      setQuickCustSaving(false);
    }
  };

  // ── Global POS Keyboard Shortcuts (F2, F3, F4/Ctrl+T, F8, F9, F12, Esc) ─
  usePosShortcuts({
    focusBarcode: () => {
      barcodeInputRef.current?.focus();
      barcodeInputRef.current?.select();
    },
    focusCustomer: () => {
      customerInputRef.current?.focus();
    },
    newTab: () => {
      handleNewTab();
    },
    holdCart: () => {
      void handleHoldCart();
    },
    recallCart: () => {
      void handleOpenRecall();
    },
    checkout: () => {
      if (!recallModalOpen && !quickCustOpen && !printOpen) {
        void handleCompleteSale();
      }
    },
    escape: () => {
      if (printOpen) setPrintOpen(false);
      else if (recallModalOpen) setRecallModalOpen(false);
      else if (quickCustOpen) setQuickCustOpen(false);
    },
  });

  // Filtered quick catalog
  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    const list = q
      ? stocks.filter(
          (s) =>
            s.productName?.toLowerCase().includes(q) ||
            s.productId?.toLowerCase().includes(q) ||
            ((s as any).barcode && (s as any).barcode.toLowerCase().includes(q))
        )
      : stocks;
    return list.slice(0, 24);
  }, [catalogSearch, stocks]);

  if (loadingInit && !bootstrap) {
    return (
      <DashboardContent maxWidth="xl">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </DashboardContent>
    );
  }

  return (
    <DashboardContent maxWidth="xl" sx={{ pb: 5 }}>
      {/* Top Bar: Title + Tenant Switcher + Hold/Recall + Shortcut Hints */}
      <Stack
        data-tour="pos-register-header"
        direction={{ xs: 'column', md: 'row' }}
        alignItems={{ xs: 'flex-start', md: 'center' }}
        justifyContent="space-between"
        gap={2}
        mb={2}
      >
        <Box>
          <Stack direction="row" alignItems="center" spacing={1.25} flexWrap="wrap">
            <Typography variant="h4" fontWeight={800} sx={{ color: '#1C252E', whiteSpace: 'nowrap' }}>
              POS Register
            </Typography>
            <Chip
              size="small"
              label={
                activeTab.saleRegime === 'B2B'
                  ? 'B2B Standard · 0100000'
                  : 'Retail Simplified · 0200000'
              }
              sx={{
                fontWeight: 700,
                bgcolor: activeTab.saleRegime === 'B2B' ? '#EDF4FE' : '#E6F8F0',
                color: activeTab.saleRegime === 'B2B' ? '#0A52B0' : '#007867',
              }}
            />
            {bootstrap?.enableZatca && (
              <Chip
                size="small"
                label="ZATCA Phase 2 Ready"
                sx={{ bgcolor: '#F5EEFF', color: '#5119B7', fontWeight: 700 }}
              />
            )}
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Multi-tab checkout · Barcode auto-add · {defaultVatRate}% VAT ({currency})
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap">
          {isSuperAdmin && (
            <Box sx={{ minWidth: { xs: '100%', sm: 260 } }}>
              <SearchableAutocomplete
                size="small"
                label="Company"
                options={companiesList}
                value={selectedCompanyId}
                onChange={(val) => setSelectedCompanyId(String(val || ''))}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId ?? comp.id})`}
                getOptionValue={(comp) => String(comp.companyId ?? comp.id)}
              />
            </Box>
          )}

          <Button
            variant="outlined"
            onClick={() => void handleHoldCart()}
            disabled={activeTab.items.length === 0}
            startIcon={<Iconify icon="solar:pause-circle-bold" />}
            sx={{
              borderRadius: '8px',
              borderColor: '#FFAB00',
              color: '#7A4100',
              bgcolor: '#FFF7E6',
              fontWeight: 700,
              '&:hover': { bgcolor: '#FFE9B8', borderColor: '#B76E00' },
            }}
          >
            Hold (F8)
          </Button>

          <Button
            variant="contained"
            onClick={() => void handleOpenRecall()}
            startIcon={<Iconify icon="solar:inbox-out-bold" />}
            sx={{
              borderRadius: '8px',
              bgcolor: '#8E33FF',
              color: '#FFFFFF',
              fontWeight: 700,
              '&:hover': { bgcolor: '#721AD9' },
            }}
          >
            Recall (F9) {heldCount > 0 ? `(${heldCount})` : ''}
          </Button>
        </Stack>
      </Stack>

      {/* Shortcut Strip */}
      <Card
        sx={{
          mb: 2,
          px: 2,
          py: 1,
          borderRadius: '12px',
          bgcolor: '#1C252E',
          color: '#FFFFFF',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 700, color: '#919EAB', mr: 0.5 }}>
          SHORTCUTS:
        </Typography>
        {POS_SHORTCUT_DEFINITIONS.map((s) => (
          <Stack key={s.action} direction="row" spacing={0.5} alignItems="center">
            <Box
              component="kbd"
              sx={{
                px: 0.85,
                py: 0.2,
                borderRadius: '4px',
                bgcolor: '#2D3A47',
                border: '1px solid #454F5B',
                fontSize: 11,
                fontWeight: 700,
                color: '#FFFFFF',
                fontFamily: 'monospace',
              }}
            >
              {s.keys}
            </Box>
            <Typography variant="caption" sx={{ color: '#DFE3E8', fontSize: 11.5 }}>
              {s.label}
            </Typography>
          </Stack>
        ))}
      </Card>

      {/* Multi-Tab Session Bar */}
      <Stack
        data-tour="pos-register-tabs"
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{ mb: 2, overflowX: 'auto', pb: 0.5 }}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          const tabTotals = computeTabTotals(tab, defaultVatRate);
          const itemCount = tab.items.reduce((s, it) => s + it.quantity, 0);
          return (
            <Box
              key={tab.id}
              onClick={() => setActiveTabId(tab.id)}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                px: 1.75,
                py: 0.75,
                borderRadius: '8px',
                cursor: 'pointer',
                userSelect: 'none',
                border: isActive ? '2px solid #1877F2' : '1px solid #DFE3E8',
                bgcolor: isActive ? '#EDF4FE' : '#FFFFFF',
                color: isActive ? '#1877F2' : '#637381',
                transition: 'all 0.15s',
                flexShrink: 0,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: isActive ? 800 : 600 }}>
                {tab.title}
              </Typography>
              <Chip
                size="small"
                label={`${itemCount} · ${formatSar(tabTotals.totalPayable, currency)}`}
                sx={{
                  height: 20,
                  fontSize: 11,
                  fontWeight: 700,
                  bgcolor: isActive ? '#1877F2' : '#F4F6F8',
                  color: isActive ? '#FFFFFF' : '#1C252E',
                }}
              />
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseTab(tab.id);
                }}
                sx={{ p: 0.25, color: 'inherit' }}
              >
                <Iconify icon="solar:close-circle-bold" width={16} />
              </IconButton>
            </Box>
          );
        })}

        <Button
          size="small"
          variant="outlined"
          onClick={handleNewTab}
          startIcon={<Iconify icon="solar:add-circle-bold" />}
          sx={{
            borderRadius: '8px',
            borderColor: '#DFE3E8',
            color: '#1C252E',
            bgcolor: '#FFFFFF',
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          New Tab (F4)
        </Button>
      </Stack>

      <Grid container spacing={2.5} alignItems="flex-start">
        {/* LEFT COLUMN (7/12): Barcode Scanner + Quick Catalog + Cart Items */}
        <Grid size={{ xs: 12, md: 7 }}>
          {/* Barcode Scan Card */}
          <Card sx={{ ...CARD_SX, p: 2.25, mb: 2.5 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="stretch">
              <TextField
                inputRef={barcodeInputRef}
                fullWidth
                size="small"
                value={barcodeText}
                onChange={(e) => setBarcodeText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleBarcodeSubmit();
                  }
                }}
                placeholder="Scan Barcode or enter Product Code and press Enter (F2)..."
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Iconify icon="solar:scanner-bold-duotone" width={22} sx={{ color: '#1877F2' }} />
                    </InputAdornment>
                  ),
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px', height: 42 } }}
              />

              <Button
                variant="contained"
                onClick={() => void handleBarcodeSubmit()}
                disabled={barcodeBusy || !barcodeText.trim()}
                sx={{
                  minWidth: 130,
                  height: 42,
                  borderRadius: '8px',
                  bgcolor: '#1877F2',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  '&:hover': { bgcolor: '#0C63D4' },
                }}
              >
                {barcodeBusy ? <CircularProgress size={20} color="inherit" /> : 'Add Barcode'}
              </Button>
            </Stack>

            {scanBanner && (
              <Alert
                severity={scanBanner.severity}
                onClose={() => setScanBanner(null)}
                sx={{ mt: 1.5, borderRadius: '8px', py: 0.25 }}
              >
                {scanBanner.message}
              </Alert>
            )}

            {/* Quick Product Search / Add */}
            <Box sx={{ mt: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="subtitle2" fontWeight={700} color="text.secondary">
                  Quick Catalog ({stocks.length} active products)
                </Typography>
                <TextField
                  size="small"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Filter catalog..."
                  sx={{ width: 220, '& .MuiOutlinedInput-root': { borderRadius: '8px', height: 34 } }}
                />
              </Stack>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                  gap: 1,
                  maxHeight: 220,
                  overflowY: 'auto',
                  pr: 0.5,
                }}
              >
                {filteredCatalog.map((item) => (
                  <Box
                    key={item.productId}
                    onClick={() => addStockToActiveTab(item, 1)}
                    sx={{
                      p: 1.25,
                      borderRadius: '10px',
                      border: '1px solid #E5E8EB',
                      bgcolor: '#F9FAFB',
                      cursor: 'pointer',
                      transition: 'all 0.12s',
                      '&:hover': {
                        borderColor: '#1877F2',
                        bgcolor: '#EDF4FE',
                      },
                    }}
                  >
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      noWrap
                      sx={{ color: '#1C252E' }}
                    >
                      {item.productName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap display="block">
                      {item.productId} · Stock: {item.quantity} {item.units || 'PCS'}
                    </Typography>
                    <Typography variant="caption" fontWeight={800} sx={{ color: '#1877F2' }}>
                      {formatSar(item.retailPrice, currency)}
                    </Typography>
                  </Box>
                ))}
                {filteredCatalog.length === 0 && (
                  <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                    No matching products.
                  </Typography>
                )}
              </Box>
            </Box>
          </Card>

          {/* Active Cart Table */}
          <Card sx={{ ...CARD_SX, p: 2.25 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
              <Typography variant="h6" fontWeight={800} sx={{ color: '#1C252E' }}>
                Cart Items ({activeTab.items.length})
              </Typography>
              {activeTab.items.length > 0 && (
                <Button
                  size="small"
                  color="error"
                  onClick={() => updateActiveTab((t) => ({ ...t, items: [] }))}
                  startIcon={<Iconify icon="solar:trash-bin-trash-bold" />}
                >
                  Clear Cart
                </Button>
              )}
            </Stack>

            <TableContainer sx={{ border: '1px solid #E5E8EB', borderRadius: '10px' }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F8' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Item</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700, color: '#637381', width: 135 }}>
                      Qty
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381', width: 100 }}>
                      Price
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381', width: 75 }}>
                      Disc%
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381', width: 70 }}>
                      VAT%
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381', width: 105 }}>
                      Total
                    </TableCell>
                    <TableCell align="center" sx={{ width: 44 }} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {activeTab.items.map((line) => {
                    const gross = line.unitPrice * line.quantity;
                    const disc = gross * ((line.discountRate || 0) / 100);
                    const net = Math.max(0, gross - disc);
                    const vat = line.isTaxExempt ? 0 : net * ((line.vatRate || 0) / 100);
                    const lineTotal = net + vat;

                    return (
                      <TableRow key={line._key} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700} sx={{ color: '#1C252E' }}>
                            {line.productName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {line.productId} · {line.unit}
                            {line.isTaxExempt ? ' · Tax Exempt' : ''}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.5}>
                            <IconButton
                              size="small"
                              onClick={() =>
                                updateActiveTab((t) => ({
                                  ...t,
                                  items:
                                    line.quantity > 1
                                      ? t.items.map((it) =>
                                          it._key === line._key
                                            ? { ...it, quantity: it.quantity - 1 }
                                            : it
                                        )
                                      : t.items.filter((it) => it._key !== line._key),
                                }))
                              }
                            >
                              <Iconify icon="solar:minus-circle-bold" width={18} />
                            </IconButton>
                            <TextField
                              size="small"
                              type="number"
                              value={line.quantity}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                if (!Number.isNaN(val) && val > 0) {
                                  updateActiveTab((t) => ({
                                    ...t,
                                    items: t.items.map((it) =>
                                      it._key === line._key ? { ...it, quantity: val } : it
                                    ),
                                  }));
                                }
                              }}
                              inputProps={{
                                min: 0.01,
                                step: 'any',
                                style: { textAlign: 'center', padding: '4px 4px', width: 46 },
                              }}
                            />
                            <IconButton
                              size="small"
                              onClick={() =>
                                updateActiveTab((t) => ({
                                  ...t,
                                  items: t.items.map((it) =>
                                    it._key === line._key
                                      ? { ...it, quantity: it.quantity + 1 }
                                      : it
                                  ),
                                }))
                              }
                            >
                              <Iconify icon="solar:add-circle-bold" width={18} />
                            </IconButton>
                          </Stack>
                        </TableCell>
                        <TableCell align="right">
                          <TextField
                            size="small"
                            type="number"
                            value={line.unitPrice}
                            onChange={(e) => {
                              const val = Math.max(0, parseFloat(e.target.value) || 0);
                              updateActiveTab((t) => ({
                                ...t,
                                items: t.items.map((it) =>
                                  it._key === line._key ? { ...it, unitPrice: val } : it
                                ),
                              }));
                            }}
                            inputProps={{
                              min: 0,
                              step: '0.01',
                              style: { textAlign: 'right', padding: '4px 6px' },
                            }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <TextField
                            size="small"
                            type="number"
                            value={line.discountRate}
                            onChange={(e) => {
                              const val = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                              updateActiveTab((t) => ({
                                ...t,
                                items: t.items.map((it) =>
                                  it._key === line._key ? { ...it, discountRate: val } : it
                                ),
                              }));
                            }}
                            inputProps={{
                              min: 0,
                              max: 100,
                              style: { textAlign: 'right', padding: '4px 6px' },
                            }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="caption" fontWeight={700}>
                            {line.isTaxExempt ? '0%' : `${line.vatRate}%`}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" fontWeight={800} sx={{ color: '#1C252E' }}>
                            {formatSar(lineTotal, currency)}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() =>
                              updateActiveTab((t) => ({
                                ...t,
                                items: t.items.filter((it) => it._key !== line._key),
                              }))
                            }
                          >
                            <Iconify icon="solar:trash-bin-trash-bold" width={17} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {activeTab.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                        <Typography variant="body2" color="text.secondary">
                          Scan a barcode (F2) or click a product above to start billing.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>

        {/* RIGHT COLUMN (4.5/12): Retail vs Corporate B2B + Customer + Cash Tender + Checkout */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Card sx={{ ...CARD_SX, p: 2.5 }}>
            {/* Retail vs Corporate B2B SegmentBtn Pill */}
            <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#1C252E', mb: 1 }}>
              Sale Mode &amp; ZATCA Classification
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 0.75,
                p: 0.5,
                borderRadius: '10px',
                bgcolor: '#F4F6F8',
                border: '1px solid #E5E8EB',
                mb: 2,
              }}
            >
              <Button
                size="small"
                onClick={() => handleRegimeChange('Retail')}
                sx={{
                  borderRadius: '6px',
                  py: 0.85,
                  fontWeight: 700,
                  textTransform: 'none',
                  bgcolor: activeTab.saleRegime === 'Retail' ? '#1877F2' : 'transparent',
                  color: activeTab.saleRegime === 'Retail' ? '#FFFFFF' : '#637381',
                  '&:hover': {
                    bgcolor: activeTab.saleRegime === 'Retail' ? '#0C63D4' : '#E5E8EB',
                  },
                }}
              >
                Retail (0200000 · 80mm)
              </Button>
              <Button
                size="small"
                onClick={() => handleRegimeChange('B2B')}
                sx={{
                  borderRadius: '6px',
                  py: 0.85,
                  fontWeight: 700,
                  textTransform: 'none',
                  bgcolor: activeTab.saleRegime === 'B2B' ? '#1C252E' : 'transparent',
                  color: activeTab.saleRegime === 'B2B' ? '#FFFFFF' : '#637381',
                  '&:hover': {
                    bgcolor: activeTab.saleRegime === 'B2B' ? '#2D3A47' : '#E5E8EB',
                  },
                }}
              >
                Corporate B2B (0100000 · A4)
              </Button>
            </Box>

            {/* Customer Selection (F3) */}
            <Stack direction="row" spacing={1} alignItems="flex-start" mb={1.5}>
              <Autocomplete
                fullWidth
                size="small"
                options={customers}
                value={
                  customers.find((c) => c.customerId === activeTab.customerId) || null
                }
                onChange={(_, val) => handleCustomerSelect(val)}
                getOptionLabel={(c) =>
                  `${c.name}${c.phone ? ` (${c.phone})` : ''}${
                    (c as any).vatNumber || c.gstin
                      ? ` · VAT ${(c as any).vatNumber || c.gstin}`
                      : ''
                  }`
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    inputRef={customerInputRef}
                    label="Customer (F3)"
                    placeholder="Select customer or Walk-In..."
                  />
                )}
              />
              <Tooltip title="Quick Add Customer">
                <IconButton
                  onClick={() => setQuickCustOpen(true)}
                  sx={{
                    height: 40,
                    width: 40,
                    borderRadius: '8px',
                    bgcolor: '#EDF4FE',
                    color: '#1877F2',
                    '&:hover': { bgcolor: '#D6E6FD' },
                  }}
                >
                  <Iconify icon="solar:user-plus-bold" width={20} />
                </IconButton>
              </Tooltip>
            </Stack>

            {/* Corporate B2B Buyer Details */}
            {activeTab.saleRegime === 'B2B' && (
              <Box
                sx={{
                  p: 1.5,
                  mb: 2,
                  borderRadius: '10px',
                  bgcolor: '#EDF4FE',
                  border: '1px solid #BFDBFE',
                }}
              >
                <Typography variant="caption" fontWeight={800} sx={{ color: '#0A52B0', display: 'block', mb: 1 }}>
                  CORPORATE B2B BUYER DETAILS (0100000)
                </Typography>
                <Stack spacing={1.25}>
                  <TextField
                    size="small"
                    fullWidth
                    required
                    label="Buyer Legal / Company Name"
                    value={activeTab.buyerName}
                    onChange={(e) =>
                      updateActiveTab((t) => ({ ...t, buyerName: e.target.value }))
                    }
                    sx={{ bgcolor: '#FFFFFF', borderRadius: '8px' }}
                  />
                  <TextField
                    size="small"
                    fullWidth
                    required
                    label="Buyer VAT Number (15 digits: 3...3)"
                    value={activeTab.buyerVatNumber}
                    onChange={(e) =>
                      updateActiveTab((t) => ({ ...t, buyerVatNumber: e.target.value }))
                    }
                    error={isBuyerVatInvalid}
                    helperText={
                      isBuyerVatInvalid
                        ? 'Must be 15 digits starting and ending with 3 (^3\\d{13}3$)'
                        : 'Required for ZATCA B2B Standard Clearance'
                    }
                    sx={{ bgcolor: '#FFFFFF', borderRadius: '8px' }}
                  />
                  <TextField
                    size="small"
                    fullWidth
                    label="Buyer CR Number (Optional)"
                    value={activeTab.buyerCrNumber}
                    onChange={(e) =>
                      updateActiveTab((t) => ({ ...t, buyerCrNumber: e.target.value }))
                    }
                    sx={{ bgcolor: '#FFFFFF', borderRadius: '8px' }}
                  />
                </Stack>
              </Box>
            )}

            {/* Discount & Notes */}
            <Grid container spacing={1.25} sx={{ mb: 2 }}>
              <Grid size={{ xs: 6 }}>
                <TextField
                  size="small"
                  fullWidth
                  type="number"
                  label={`Overall Discount (${activeTab.discountType === 'percent' ? '%' : currency})`}
                  value={activeTab.discountValue}
                  onChange={(e) =>
                    updateActiveTab((t) => ({
                      ...t,
                      discountValue: Math.max(0, parseFloat(e.target.value) || 0),
                    }))
                  }
                  InputProps={{
                    endAdornment: (
                      <Button
                        size="small"
                        onClick={() =>
                          updateActiveTab((t) => ({
                            ...t,
                            discountType: t.discountType === 'amount' ? 'percent' : 'amount',
                          }))
                        }
                        sx={{ minWidth: 36, fontWeight: 800 }}
                      >
                        {activeTab.discountType === 'percent' ? '%' : currency}
                      </Button>
                    ),
                  }}
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="Notes / Reference"
                  value={activeTab.notes}
                  onChange={(e) => updateActiveTab((t) => ({ ...t, notes: e.target.value }))}
                />
              </Grid>
            </Grid>

            <Divider sx={{ my: 1.5 }} />

            {/* Financial Summary */}
            <Stack spacing={0.75} sx={{ mb: 1.75 }}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Subtotal (Excl. VAT)
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {formatSar(totals.subtotalExclVat, currency)}
                </Typography>
              </Stack>
              {totals.totalDiscount > 0 && (
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    Discount
                  </Typography>
                  <Typography variant="body2" fontWeight={700} color="error.main">
                    - {formatSar(totals.totalDiscount, currency)}
                  </Typography>
                </Stack>
              )}
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  VAT ({defaultVatRate}%)
                </Typography>
                <Typography variant="body2" fontWeight={700} sx={{ color: '#B76E00' }}>
                  {formatSar(totals.totalVat, currency)}
                </Typography>
              </Stack>

              <Box
                sx={{
                  mt: 0.75,
                  p: 1.5,
                  borderRadius: '10px',
                  bgcolor: '#FFF7E6',
                  border: '1px solid #FFAB00',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Typography variant="subtitle1" fontWeight={800} sx={{ color: '#7A4100' }}>
                  Total Payable
                </Typography>
                <Typography variant="h5" fontWeight={800} sx={{ color: '#7A4100' }}>
                  {formatSar(totals.totalPayable, currency)}
                </Typography>
              </Box>

              <Box
                sx={{
                  px: 1.25,
                  py: 0.85,
                  borderRadius: '8px',
                  bgcolor: '#F9FAFB',
                  border: '1px solid #E5E8EB',
                }}
              >
                <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                  Amount in Words:
                </Typography>
                <Typography variant="caption" fontWeight={700} sx={{ color: '#1C252E' }}>
                  {amountWords}
                </Typography>
              </Box>
            </Stack>

            {/* Payment Method & Quick Cash Tender */}
            <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#1C252E', mb: 1 }}>
              Payment &amp; Quick Cash Tender
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.75} mb={1.5}>
              {PAYMENT_METHODS.map((pm) => {
                const selected = activeTab.paymentType === pm;
                return (
                  <Chip
                    key={pm}
                    label={pm}
                    onClick={() => updateActiveTab((t) => ({ ...t, paymentType: pm }))}
                    sx={{
                      fontWeight: 700,
                      borderRadius: '6px',
                      bgcolor: selected ? '#1C252E' : '#F4F6F8',
                      color: selected ? '#FFFFFF' : '#637381',
                      '&:hover': {
                        bgcolor: selected ? '#2D3A47' : '#E5E8EB',
                      },
                    }}
                  />
                );
              })}
            </Stack>

            <TextField
              size="small"
              fullWidth
              type="number"
              label={`Tendered / Paid Amount (${currency})`}
              value={activeTab.paidAmountStr}
              error={(activeTab.paymentType || 'Cash') === 'Cash' && balanceDue > 0 && activeTab.items.length > 0}
              helperText={
                (activeTab.paymentType || 'Cash') === 'Cash' && balanceDue > 0 && activeTab.items.length > 0
                  ? `Cash payment requires at least ${formatSar(totals.totalPayable, currency)}`
                  : undefined
              }
              onChange={(e) =>
                updateActiveTab((t) => ({
                  ...t,
                  isCustomPaidAmount: true,
                  paidAmountStr: e.target.value,
                }))
              }
              sx={{ mb: 1 }}
            />

            <Stack direction="row" flexWrap="wrap" gap={0.75} mb={1.5}>
              <Button
                size="small"
                variant="outlined"
                onClick={() =>
                  updateActiveTab((t) => ({
                    ...t,
                    isCustomPaidAmount: false,
                    paidAmountStr: totals.totalPayable.toFixed(2),
                  }))
                }
                sx={{ borderRadius: '6px', fontWeight: 700, borderColor: '#DFE3E8', color: '#1C252E' }}
              >
                Exact
              </Button>
              {QUICK_CASH_DELTAS.map((delta) => (
                <Button
                  key={delta}
                  size="small"
                  variant="outlined"
                  onClick={() =>
                    updateActiveTab((t) => {
                      const curr = t.isCustomPaidAmount ? parseFloat(t.paidAmountStr) || 0 : 0;
                      return {
                        ...t,
                        isCustomPaidAmount: true,
                        paidAmountStr: (curr + delta).toFixed(2),
                      };
                    })
                  }
                  sx={{
                    borderRadius: '6px',
                    fontWeight: 700,
                    borderColor: '#DFE3E8',
                    color: '#1877F2',
                  }}
                >
                  +{delta}
                </Button>
              ))}
            </Stack>

            {/* Change Due / Balance Due */}
            <Box
              sx={{
                p: 1.25,
                mb: 2,
                borderRadius: '8px',
                bgcolor: changeDue > 0 ? '#E6F8F0' : balanceDue > 0 ? '#FFEFEA' : '#F4F6F8',
                border:
                  changeDue > 0
                    ? '1px solid #00A76F'
                    : balanceDue > 0
                      ? '1px solid #FF5630'
                      : '1px solid #E5E8EB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Typography
                variant="subtitle2"
                fontWeight={700}
                sx={{
                  color: changeDue > 0 ? '#007867' : balanceDue > 0 ? '#B71D18' : '#637381',
                }}
              >
                {balanceDue > 0 ? 'Balance Due' : 'Change Due'}
              </Typography>
              <Typography
                variant="h6"
                fontWeight={800}
                sx={{
                  color: changeDue > 0 ? '#00A76F' : balanceDue > 0 ? '#FF5630' : '#1C252E',
                }}
              >
                {formatSar(balanceDue > 0 ? balanceDue : changeDue, currency)}
              </Typography>
            </Box>

            {/* Primary Actions: Complete Sale (F12) & Save Quotation */}
            <Stack spacing={1.25}>
              <Button
                fullWidth
                size="large"
                variant="contained"
                disabled={
                  submittingSale ||
                  activeTab.items.length === 0 ||
                  ((activeTab.paymentType || 'Cash') === 'Cash' && balanceDue > 0)
                }
                onClick={() => void handleCompleteSale()}
                startIcon={
                  submittingSale ? (
                    <CircularProgress size={20} color="inherit" />
                  ) : (
                    <Iconify icon="solar:check-circle-bold" />
                  )
                }
                sx={{
                  height: 46,
                  borderRadius: '8px',
                  bgcolor: '#1877F2',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  '&:hover': { bgcolor: '#0C63D4' },
                }}
              >
                Complete Sale &amp; Print ZATCA (F12)
              </Button>

              <Button
                fullWidth
                variant="contained"
                disabled={submittingQuote || activeTab.items.length === 0}
                onClick={() => void handleSaveAsQuotation()}
                startIcon={
                  submittingQuote ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <Iconify icon="solar:document-text-bold" />
                  )
                }
                sx={{
                  height: 40,
                  borderRadius: '8px',
                  bgcolor: '#1C252E',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  '&:hover': { bgcolor: '#2D3A47' },
                }}
              >
                Save as Quotation (Non-Fiscal)
              </Button>
            </Stack>
          </Card>
        </Grid>
      </Grid>

      {/* Recall Held Carts Modal (F9) */}
      <Dialog
        open={recallModalOpen}
        onClose={() => setRecallModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px' } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Recall Held Carts Queue ({heldCarts.length})
        </DialogTitle>
        <DialogContent dividers>
          {loadingHeld ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
              <CircularProgress />
            </Box>
          ) : heldCarts.length === 0 ? (
            <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 4 }}>
              No held carts in queue. Press F8 on an active cart to park it here.
            </Typography>
          ) : (
            <Table size="small">
              <TableHead sx={{ bgcolor: '#F4F6F8' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Cart Label</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Regime</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Held At</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {heldCarts.map((hc) => (
                  <TableRow key={hc.id} hover>
                    <TableCell sx={{ fontWeight: 700 }}>{hc.tabLabel}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={hc.saleRegime}
                        color={hc.saleRegime === 'B2B' ? 'primary' : 'success'}
                      />
                    </TableCell>
                    <TableCell>{new Date(hc.heldAt).toLocaleString()}</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => void handleRecallCart(hc)}
                          sx={{ bgcolor: '#1877F2', color: '#FFFFFF', '&:hover': { bgcolor: '#0C63D4' } }}
                        >
                          Recall
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          onClick={() => void handleDiscardHeld(hc.id)}
                        >
                          Discard
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRecallModalOpen(false)}>Close (Esc)</Button>
        </DialogActions>
      </Dialog>

      {/* Quick Add Customer Modal */}
      <Dialog
        open={quickCustOpen}
        onClose={() => setQuickCustOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px' } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Quick Add Customer</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.75} sx={{ mt: 0.5 }}>
            <TextField
              size="small"
              fullWidth
              required
              label="Customer / Company Name"
              value={quickCustName}
              onChange={(e) => setQuickCustName(e.target.value)}
            />
            <TextField
              size="small"
              fullWidth
              required
              label="Phone Number"
              value={quickCustPhone}
              onChange={(e) => setQuickCustPhone(e.target.value)}
            />
            <TextField
              size="small"
              fullWidth
              label="Email (Optional)"
              value={quickCustEmail}
              onChange={(e) => setQuickCustEmail(e.target.value)}
            />
            <TextField
              size="small"
              fullWidth
              label="Buyer VAT Number (15 digits, Optional)"
              value={quickCustVat}
              onChange={(e) => setQuickCustVat(e.target.value)}
              error={Boolean(quickCustVat.trim() && !BUYER_VAT_REGEX.test(quickCustVat.trim()))}
              helperText="Saudi VAT format: ^3\\d{13}3$"
            />
            <TextField
              size="small"
              fullWidth
              label="CR Number (Optional)"
              value={quickCustCr}
              onChange={(e) => setQuickCustCr(e.target.value)}
            />
            <TextField
              size="small"
              fullWidth
              label="Address (Optional)"
              value={quickCustAddress}
              onChange={(e) => setQuickCustAddress(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setQuickCustOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={quickCustSaving}
            onClick={() => void handleQuickAddCustomer()}
            sx={{ bgcolor: '#1877F2', color: '#FFFFFF', '&:hover': { bgcolor: '#0C63D4' } }}
          >
            {quickCustSaving ? <CircularProgress size={18} color="inherit" /> : 'Save Customer'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ZATCA Invoice / Quotation Print Modal */}
      <PrintDocumentModal
        open={printOpen}
        onClose={() => {
          setPrintOpen(false);
          setPrintDoc(null);
        }}
        document={printDoc}
        initialLayout={printLayout}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4500}
        onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
