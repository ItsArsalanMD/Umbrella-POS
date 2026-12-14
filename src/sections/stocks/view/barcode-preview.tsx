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
import JsBarcode from 'jsbarcode';
import { useRef, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import type { LabelModel } from '../labelService';

interface BarcodePreviewProps {
  label: LabelModel;
  previewRef?: React.RefObject<HTMLDivElement | null>;
  generatedBarcodeUrl?: string | null;
  loading?: boolean;
  error?: string | null;
}

export function getForeColorHex(color: string): string {
  switch (color?.toLowerCase()) {
    case 'blue':
      return '#1877F2';
    case 'red':
      return '#FF5630';
    case 'green':
      return '#00A76F';
    case 'black':
    default:
      return '#1C252E';
  }
}

export function getCurrencySymbol(curr: string): string {
  switch ((curr || 'SAR').toUpperCase()) {
    case 'USD':
      return '$';
    case 'EUR':
      return '€';
    case 'SAR':
    default:
      return 'SAR ';
  }
}

function mapJsBarcodeFormat(barcodeType?: string): string {
  const clean = (barcodeType || 'CODE128').toUpperCase().replace(/[^A-Z0-9]/g, '');
  switch (clean) {
    case 'CODE39':
      return 'CODE39';
    case 'EAN13':
      return 'EAN13';
    case 'EAN8':
      return 'EAN8';
    case 'UPC':
      return 'UPC';
    case 'CODE128':
    default:
      return 'CODE128';
  }
}

export function BarcodePreview({
  label,
  previewRef,
  generatedBarcodeUrl,
  loading = false,
  error = null,
}: BarcodePreviewProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [svgError, setSvgError] = useState<string | null>(null);
  const [svgRendered, setSvgRendered] = useState(false);

  const isQr = (label.BarcodeType || '').toUpperCase().includes('QR');

  useEffect(() => {
    const barcodeText = (label.Barcode || '').trim();
    if (!barcodeText || isQr || !svgRef.current) {
      setSvgRendered(false);
      setSvgError(null);
      return;
    }

    try {
      const format = mapJsBarcodeFormat(label.BarcodeType);
      JsBarcode(svgRef.current, barcodeText, {
        format,
        width: 1.8,
        height: Math.max(Number(label.BarHeight) || 55, 20),
        displayValue: label.ShowText !== false,
        font: label.FontFamily || 'Verdana',
        fontSize: Math.max(Number(label.FontSize) || 12, 9),
        lineColor: getForeColorHex(label.ForeColor),
        background: '#FFFFFF',
        margin: 6,
      });
      setSvgRendered(true);
      setSvgError(null);
    } catch {
      // Fallback to CODE128 if e.g. EAN-13 digit length isn't valid yet
      try {
        JsBarcode(svgRef.current, barcodeText, {
          format: 'CODE128',
          width: 1.8,
          height: Math.max(Number(label.BarHeight) || 55, 20),
          displayValue: label.ShowText !== false,
          font: label.FontFamily || 'Verdana',
          fontSize: Math.max(Number(label.FontSize) || 12, 9),
          lineColor: getForeColorHex(label.ForeColor),
          background: '#FFFFFF',
          margin: 6,
        });
        setSvgRendered(true);
        setSvgError(null);
      } catch (err) {
        setSvgRendered(false);
        setSvgError(err instanceof Error ? err.message : 'Unable to encode barcode.');
      }
    }
  }, [
    label.Barcode,
    label.BarcodeType,
    label.BarHeight,
    label.FontFamily,
    label.FontSize,
    label.ForeColor,
    label.ShowText,
    isQr,
  ]);

  const currencyPrefix = getCurrencySymbol(label.Currency);
  const numericPrice = Number(label.Price ?? 0);
  const formattedPrice = !Number.isNaN(numericPrice)
    ? `${currencyPrefix}${numericPrice.toFixed(2)}`
    : `${currencyPrefix}0.00`;

  const borderStyle =
    label.ShowBorder && label.BorderType !== 'None'
      ? `${label.BorderType === 'Dashed' ? 'dashed' : 'solid'} 1px ${getForeColorHex(label.ForeColor)}`
      : 'none';

  return (
    <Card
      sx={{
        p: { xs: 2, sm: 3 },
        bgcolor: 'background.paper',
        borderRadius: '16px',
        border: '1px solid #E5E8EB',
        '@media print': {
          boxShadow: 'none !important',
          border: 'none !important',
          p: '0 !important',
          bgcolor: 'transparent !important',
        },
      }}
    >
      <Typography variant="h6" sx={{ mb: 2, '@media print': { display: 'none !important' } }}>
        Label Live Preview (Code-128 SVG / SAR)
      </Typography>

      {/* Printable Label Card */}
      <Box
        ref={previewRef}
        id="barcode-preview-card"
        sx={{
          p: { xs: 2, sm: 2.5 },
          bgcolor: '#FFFFFF',
          color: '#000000',
          fontFamily: label.FontFamily || 'Verdana',
          fontSize: `${Math.max(Number(label.FontSize) || 12, 10)}px`,
          border: borderStyle,
          borderRadius: 1,
          maxWidth: 380,
          width: '100%',
          mx: 'auto',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          '@media print': {
            boxShadow: 'none !important',
            maxWidth: '100% !important',
            margin: '0 auto !important',
            pageBreakInside: 'avoid !important',
          },
        }}
      >
        {label.CompanyName && (
          <>
            <Typography
              variant="subtitle1"
              sx={{
                fontFamily: label.FontFamily || 'Verdana',
                fontWeight: 'bold',
                color: '#000000',
                lineHeight: 1.2,
                mb: 0.5,
              }}
            >
              {label.CompanyName}
            </Typography>
            <Box
              sx={{
                width: '100%',
                borderBottom: '1px dashed #666',
                my: 0.5,
              }}
            />
          </>
        )}

        {label.TopTextDescription && (
          <Box
            sx={{
              whiteSpace: 'pre-wrap',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: '#1C252E',
              mb: 0.75,
              fontFamily: label.FontFamily || 'Verdana',
            }}
          >
            {label.TopTextDescription}
          </Box>
        )}

        <Typography
          variant="body1"
          sx={{
            fontWeight: 800,
            fontFamily: label.FontFamily || 'Verdana',
            color: '#000000',
          }}
        >
          {formattedPrice}
        </Typography>

        {Number(label.Weight) > 0 && (
          <Typography
            variant="body2"
            sx={{
              fontFamily: label.FontFamily || 'Verdana',
              color: '#444444',
              mb: 1,
            }}
          >
            Weight: {label.Weight}
          </Typography>
        )}

        <Box
          sx={{
            width: '100%',
            minHeight: 88,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            mt: 1,
            p: 1,
            bgcolor: '#FFFFFF',
            borderRadius: 1,
            border: '1px dashed #E0E0E0',
            '@media print': {
              border: 'none !important',
              p: 0,
            },
          }}
        >
          {loading ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 2 }}>
              <CircularProgress size={28} sx={{ mb: 1 }} />
              <Typography variant="caption" color="text.secondary">
                Rendering barcode...
              </Typography>
            </Box>
          ) : !isQr && (label.Barcode || '').trim() ? (
            <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', overflow: 'hidden' }}>
              <svg ref={svgRef} style={{ maxWidth: '100%', height: 'auto' }} />
            </Box>
          ) : generatedBarcodeUrl ? (
            <Box
              component="img"
              src={generatedBarcodeUrl}
              alt={`Barcode ${label.Barcode}`}
              sx={{
                maxWidth: '100%',
                maxHeight: 120,
                objectFit: 'contain',
                display: 'block',
              }}
            />
          ) : (
            <Typography variant="caption" color="text.disabled" align="center">
              Enter or lookup a barcode value to render Code-128 label
            </Typography>
          )}

          {!svgRendered && (error || svgError) && (
            <Typography variant="caption" color="error" align="center" sx={{ mt: 1 }}>
              {error || svgError}
            </Typography>
          )}
        </Box>
      </Box>
    </Card>
  );
}
