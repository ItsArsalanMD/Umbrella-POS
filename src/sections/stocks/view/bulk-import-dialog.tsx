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
import type { BulkImportResult, CreateStockPayload } from 'src/services/stockService';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { stockService } from 'src/services/stockService';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

// ----------------------------------------------------------------------

interface BulkImportDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function BulkImportDialog({ open, onClose, onSuccess }: BulkImportDialogProps) {
  const { companyId } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [parsedItems, setParsedItems] = useState<
    (CreateStockPayload & {
      barcode?: string;
      reorderLevel?: number;
      taxType?: string;
      vatRate?: number;
      isTaxExempt?: boolean;
      standardCost?: number;
    })[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkImportResult | null>(null);

  const handleDownloadTemplate = () => {
    const csvContent =
      'ProductId,Barcode,ProductName,Description,Quantity,ReorderLevel,Units,CostPrice,RetailPrice,TaxType,VatRate,IsTaxExempt,ExpiryDate\n' +
      'PRD-1001,6281000001001,Demo Product A,Sample Description,50,5,PCS,100,150,VAT,15,false,2027-12-31\n' +
      'PRD-1002,6281000001002,Demo Product B,Sample Description,20,5,Carton,200,300,VAT,15,false,2028-06-30\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Stock_Import_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setError(null);
    setResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r\n|\n/).filter((l) => l.trim().length > 0);
        if (lines.length <= 1) {
          setError('The uploaded CSV file is empty or missing data rows.');
          return;
        }

        const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
        const items: (CreateStockPayload & {
          barcode?: string;
          reorderLevel?: number;
          taxType?: string;
          vatRate?: number;
          isTaxExempt?: boolean;
          standardCost?: number;
        })[] = [];
        const activeCompanyId = companyId ? Number(companyId) : 0;

        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(',').map((v) => v.trim());
          if (values.length < 2) continue;

          const rowData: Record<string, string> = {};
          headers.forEach((header, idx) => {
            rowData[header] = values[idx] || '';
          });

          const isExempt = rowData.istaxexempt?.toLowerCase() === 'true';
          const vatRate = isExempt
            ? 0
            : rowData.vatrate
              ? parseFloat(rowData.vatrate)
              : rowData.tax
                ? parseFloat(rowData.tax)
                : 15;
          const cost = parseFloat(rowData.costprice) || 0;

          items.push({
            productId: rowData.productid || undefined,
            barcode: rowData.barcode || undefined,
            productName: rowData.productname || `Imported Item ${i}`,
            description: rowData.description || '',
            quantity: parseFloat(rowData.quantity) || 0,
            reorderLevel: rowData.reorderlevel ? parseFloat(rowData.reorderlevel) : 5,
            units: rowData.units || 'PCS',
            costPrice: cost,
            standardCost: cost,
            retailPrice: parseFloat(rowData.retailprice) || 0,
            discount: 0,
            taxType: rowData.taxtype || 'VAT',
            vatRate,
            isTaxExempt: isExempt,
            tax: vatRate,
            cess: parseFloat(rowData.cess) || 0,
            expiryDate: rowData.expirydate ? new Date(rowData.expirydate).toISOString() : undefined,
            companyId: activeCompanyId,
          });
        }

        setParsedItems(items);
      } catch (err: any) {
        setError(`Failed to parse file: ${err.message}`);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleUpload = async () => {
    if (parsedItems.length === 0) return;
    try {
      setLoading(true);
      setError(null);
      const res = await stockService.bulkImport(parsedItems, companyId);
      setResult(res);
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Bulk import failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseDialog = () => {
    setFile(null);
    setParsedItems([]);
    setError(null);
    setResult(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
      <DialogTitle>Bulk Import Product Catalog</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
        <Typography variant="body2" color="text.secondary">
          Upload a CSV file containing your inventory items (SAR pricing &amp; 15% VAT defaults) to
          import or update stock in bulk.
        </Typography>

        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Iconify icon="eva:download-outline" />}
            onClick={handleDownloadTemplate}
          >
            Download CSV Template
          </Button>
        </Box>

        <Box
          sx={{
            p: 3,
            border: '2px dashed',
            borderColor: 'divider',
            borderRadius: 1.5,
            textAlign: 'center',
            bgcolor: 'background.neutral',
          }}
        >
          <input
            type="file"
            accept=".csv,text/csv"
            id="csv-upload-input"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <label htmlFor="csv-upload-input" style={{ cursor: 'pointer' }}>
            <Iconify
              icon="solar:cloud-upload-bold-duotone"
              width={48}
              sx={{ mb: 1, color: 'primary.main' }}
            />
            <Typography variant="subtitle1">
              {file ? file.name : 'Click to select CSV File'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Supported format: .csv
            </Typography>
          </label>
        </Box>

        {parsedItems.length > 0 && !result && (
          <Alert severity="info">
            Parsed <strong>{parsedItems.length}</strong> items ready for upload.
          </Alert>
        )}

        {result && (
          <Alert severity="success">
            Bulk import completed! <strong>{result.created}</strong> new products added,{' '}
            <strong>{result.updated}</strong> products updated.
          </Alert>
        )}

        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={handleCloseDialog} color="inherit">
          {result ? 'Close' : 'Cancel'}
        </Button>
        {!result && (
          <Button
            variant="contained"
            onClick={handleUpload}
            disabled={parsedItems.length === 0 || loading}
            startIcon={
              loading ? (
                <CircularProgress size={18} />
              ) : (
                <Iconify icon="eva:checkmark-circle-2-outline" />
              )
            }
          >
            Import {parsedItems.length > 0 ? `(${parsedItems.length}) Items` : ''}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
