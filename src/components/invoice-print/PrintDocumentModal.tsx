/*
 * Project: Umbrella-POS
 * Browser-Printable / PDF Document Modal (A4 Tax Invoice, 80mm/57mm Thermal Receipt,
 * Credit Note 381, Debit Note 383, Price Quotation QTE)
 */
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import ToggleButton from '@mui/material/ToggleButton';
import DialogContent from '@mui/material/DialogContent';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

import { A4TaxInvoiceTemplate } from './A4TaxInvoiceTemplate';
import { ThermalReceiptTemplate } from './ThermalReceiptTemplate';

import type {
  PrintLayoutFormat,
  PrintableDocument,
  PrintableZatcaDoc,
  PrintableSellerInfo,
} from './types';

// ----------------------------------------------------------------------

export interface PrintDocumentModalProps {
  open: boolean;
  onClose: () => void;
  document: PrintableDocument | null;
  /** Optional alternate ZATCA docs (e.g., Tax Invoice 388, Credit Note 381, Debit Note 383) */
  availableZatcaDocs?: PrintableZatcaDoc[];
  /** Optional seller override; otherwise auto-resolved from Auth company & Companies API */
  seller?: PrintableSellerInfo;
  /** Optional initial format override ('a4' | '80mm' | '57mm') */
  initialLayout?: PrintLayoutFormat;
  /** Automatically triggers window.print() once opened */
  autoPrint?: boolean;
}

function resolveDefaultLayout(doc: PrintableDocument | null, initialLayout?: PrintLayoutFormat): PrintLayoutFormat {
  if (initialLayout) return initialLayout;
  if (!doc) return '80mm';
  if (doc.kind === 'quotation' || doc.kind === 'standard' || doc.saleRegime === 'B2B') {
    return 'a4';
  }
  return '80mm';
}

export function PrintDocumentModal({
  open,
  onClose,
  document: docProp,
  availableZatcaDocs = [],
  seller: sellerProp,
  initialLayout,
  autoPrint = false,
}: PrintDocumentModalProps) {
  const { company, companyId } = useAuth();
  const [layout, setLayout] = useState<PrintLayoutFormat>(() =>
    resolveDefaultLayout(docProp, initialLayout)
  );
  const [selectedDocIndex, setSelectedDocIndex] = useState<number>(0);
  const [fetchedSeller, setFetchedSeller] = useState<PrintableSellerInfo>({});

  useEffect(() => {
    if (open) {
      setLayout(resolveDefaultLayout(docProp, initialLayout));
      setSelectedDocIndex(availableZatcaDocs.length > 0 ? availableZatcaDocs.length - 1 : 0);
    }
  }, [open, docProp, initialLayout, availableZatcaDocs.length]);

  const loadCompanyProfile = useCallback(async () => {
    const cid = companyId || company?.id || company?.companyId;
    if (!cid) return;
    try {
      const resp = await axiosInstance.get(ENDPOINTS.COMPANY.DETAILS(cid));
      const data = resp.data?.data ?? resp.data?.result ?? resp.data;
      if (data && typeof data === 'object') {
        setFetchedSeller({
          companyName: data.companyName || data.name,
          legalNameAr: data.legalNameAr,
          branchName: data.branchName,
          address: data.address,
          city: data.city,
          phone: data.phone,
          email: data.email,
          vatNumber: data.vatNumber || data.gstNumber,
          crNumber: data.crNumber,
          logoUrl: data.logoUrl,
        });
      }
    } catch {
      // Non-fatal; uses auth.company context if available
    }
  }, [company, companyId]);

  useEffect(() => {
    if (open && !sellerProp) {
      loadCompanyProfile();
    }
  }, [open, sellerProp, loadCompanyProfile]);

  const seller: PrintableSellerInfo = useMemo(() => {
    if (sellerProp) return sellerProp;
    return {
      companyName: fetchedSeller.companyName || company?.companyName || company?.name,
      legalNameAr: fetchedSeller.legalNameAr || company?.legalNameAr,
      branchName: fetchedSeller.branchName || company?.branchName,
      address: fetchedSeller.address || company?.address,
      city: fetchedSeller.city || company?.city,
      phone: fetchedSeller.phone || company?.phone,
      email: fetchedSeller.email || company?.email,
      vatNumber:
        fetchedSeller.vatNumber || company?.vatNumber || company?.gstNumber,
      crNumber: fetchedSeller.crNumber || company?.crNumber,
      logoUrl: fetchedSeller.logoUrl || company?.logoUrl,
    };
  }, [sellerProp, fetchedSeller, company]);

  const activeDocument = useMemo(() => {
    if (!docProp) return null;
    if (availableZatcaDocs.length > 0 && availableZatcaDocs[selectedDocIndex]) {
      const chosen = availableZatcaDocs[selectedDocIndex];
      const nextKind =
        chosen.kind === 'credit' || chosen.invoiceTypeCode === '381'
          ? 'credit'
          : chosen.kind === 'debit' || chosen.invoiceTypeCode === '383'
            ? 'debit'
            : chosen.kind === 'standard' || chosen.invoiceSubType === '0100000'
              ? 'standard'
              : 'simplified';
      return {
        ...docProp,
        kind: nextKind,
        documentNumber: chosen.orderNumber || docProp.documentNumber,
        zatca: chosen,
      } as PrintableDocument;
    }
    return docProp;
  }, [docProp, availableZatcaDocs, selectedDocIndex]);

  const handlePrint = useCallback(() => {
    document.body.classList.add('pos-print-active', `pos-print-${layout}`);

    const pageStyle = document.createElement('style');
    pageStyle.id = 'pos-dynamic-page-style';
    pageStyle.innerHTML = `
      @page {
        size: ${layout === 'a4' ? 'A4 portrait' : layout === '57mm' ? '57mm auto' : '80mm auto'};
        margin: ${layout === 'a4' ? '10mm' : '2mm'};
      }
    `;
    document.head.appendChild(pageStyle);

    const cleanup = () => {
      document.body.classList.remove(
        'pos-print-active',
        'pos-print-a4',
        'pos-print-80mm',
        'pos-print-57mm'
      );
      pageStyle.remove();
      window.removeEventListener('afterprint', cleanup);
    };

    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
    }, 80);
  }, [layout]);

  useEffect(() => {
    if (open && autoPrint && activeDocument) {
      const t = setTimeout(() => {
        handlePrint();
      }, 250);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open, autoPrint, activeDocument, handlePrint]);

  if (!activeDocument) return null;

  const isQuotation = activeDocument.kind === 'quotation';
  const badgeChip = (() => {
    switch (activeDocument.kind) {
      case 'standard':
        return { label: 'B2B Standard (388)', color: 'primary' as const };
      case 'credit':
        return { label: 'Credit Note (381)', color: 'warning' as const };
      case 'debit':
        return { label: 'Debit Note (383)', color: 'error' as const };
      case 'quotation':
        return { label: 'Quotation (QTE · Non-Fiscal)', color: 'success' as const };
      default:
        return { label: 'ZATCA Simplified (388)', color: 'success' as const };
    }
  })();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      className="no-print"
      PaperProps={{
        sx: {
          borderRadius: 2,
          overflow: 'hidden',
        },
      }}
    >
      {/* Top Dark Action & Switcher Bar (Matching TaxInvoiceWindow.xaml) */}
      <DialogTitle
        className="no-print"
        sx={{
          bgcolor: '#1C252E',
          color: '#FFFFFF',
          py: 1.5,
          px: 2.5,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1.25}>
          <Iconify icon="solar:printer-minimalistic-bold-duotone" width={22} sx={{ color: '#FFFFFF' }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#FFFFFF' }}>
            {isQuotation ? 'Price Quotation / عرض سعر' : 'Tax Invoice / فاتورة ضريبية'}
          </Typography>
          <Chip size="small" label={badgeChip.label} color={badgeChip.color} sx={{ fontWeight: 700 }} />
        </Stack>

        <Stack direction="row" alignItems="center" spacing={1.25} flexWrap="wrap">
          <ToggleButtonGroup
            size="small"
            exclusive
            value={layout}
            onChange={(_, val: PrintLayoutFormat | null) => val && setLayout(val)}
            sx={{
              bgcolor: '#141A21',
              borderRadius: 1,
              '& .MuiToggleButton-root': {
                color: '#919EAB',
                borderColor: '#454F5B',
                px: 1.5,
                py: 0.4,
                fontSize: 12,
                fontWeight: 600,
                textTransform: 'none',
                '&.Mui-selected': {
                  bgcolor: '#1877F2',
                  color: '#FFFFFF',
                  '&:hover': { bgcolor: '#0C63D4' },
                },
              },
            }}
          >
            <ToggleButton value="a4">A4 Sheet</ToggleButton>
            <ToggleButton value="80mm">80mm Slip</ToggleButton>
            <ToggleButton value="57mm">57mm Slip</ToggleButton>
          </ToggleButtonGroup>

          {availableZatcaDocs.length > 1 && (
            <Select
              size="small"
              value={selectedDocIndex}
              onChange={(e) => setSelectedDocIndex(Number(e.target.value))}
              sx={{
                minWidth: 165,
                height: 32,
                bgcolor: '#FFFFFF',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {availableZatcaDocs.map((zd, idx) => {
                const label =
                  zd.kind === 'credit' || zd.invoiceTypeCode === '381'
                    ? `Credit Note (${zd.icv ?? idx + 1})`
                    : zd.kind === 'debit' || zd.invoiceTypeCode === '383'
                      ? `Debit Note (${zd.icv ?? idx + 1})`
                      : zd.kind === 'standard'
                        ? `B2B Invoice (${zd.icv ?? idx + 1})`
                        : `Tax Invoice (${zd.icv ?? idx + 1})`;
                return (
                  <MenuItem key={zd.uuid || zd.id || idx} value={idx}>
                    {label}
                  </MenuItem>
                );
              })}
            </Select>
          )}

          <Button
            variant="contained"
            color="primary"
            size="small"
            onClick={handlePrint}
            startIcon={<Iconify icon="solar:printer-bold" />}
          >
            Print / PDF
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={onClose}
            sx={{ color: '#FFFFFF', borderColor: '#637381', '&:hover': { borderColor: '#FFFFFF' } }}
          >
            Close
          </Button>
        </Stack>
      </DialogTitle>

      {/* Preview Canvas */}
      <DialogContent
        sx={{
          bgcolor: '#F4F6F8',
          p: { xs: 1.5, sm: 3 },
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          maxHeight: '78vh',
          overflowY: 'auto',
        }}
      >
        <Box
          className="pos-printable-sheet"
          sx={{
            bgcolor: '#FFFFFF',
            border: '1px solid #DFE3E8',
            borderRadius: 1,
            boxShadow: '0 2px 10px rgba(28,37,46,0.12)',
            width: layout === 'a4' ? '100%' : layout === '80mm' ? 360 : 270,
            maxWidth: layout === 'a4' ? 760 : undefined,
            p: layout === 'a4' ? 3.5 : layout === '80mm' ? 2 : 1.5,
          }}
        >
          {layout === 'a4' ? (
            <A4TaxInvoiceTemplate document={activeDocument} seller={seller} />
          ) : (
            <ThermalReceiptTemplate
              document={activeDocument}
              seller={seller}
              widthMode={layout}
            />
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
