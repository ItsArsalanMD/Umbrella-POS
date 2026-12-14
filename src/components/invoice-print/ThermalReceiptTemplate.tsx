/*
 * Project: Umbrella-POS
 * 80mm / 57mm Thermal Receipt Template matching TaxInvoiceWindow.xaml
 */
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { fDateTime } from 'src/utils/format-time';
import { toSaudiRiyalsInWords } from 'src/utils/currency-words';

import { QrCodeSvg } from './QrCodeSvg';

import type { PrintableDocument, PrintableSellerInfo } from './types';

// ----------------------------------------------------------------------

interface ThermalReceiptTemplateProps {
  document: PrintableDocument;
  seller: PrintableSellerInfo;
  widthMode: '80mm' | '57mm';
}

export function ThermalReceiptTemplate({
  document: doc,
  seller,
  widthMode,
}: ThermalReceiptTemplateProps) {
  const is57 = widthMode === '57mm';
  const isQuotation = doc.kind === 'quotation';
  const baseFont = is57 ? 10 : 11.5;
  const amountWords = doc.totalPayableInWord || toSaudiRiyalsInWords(doc.totalPayable);

  const titlePair = (() => {
    switch (doc.kind) {
      case 'standard':
        return { en: 'TAX INVOICE (B2B)', ar: 'فاتورة ضريبية (شركات)' };
      case 'credit':
        return { en: 'CREDIT NOTE (381)', ar: 'إشعار دائن' };
      case 'debit':
        return { en: 'DEBIT NOTE (383)', ar: 'إشعار مدين' };
      case 'quotation':
        return { en: 'PRICE QUOTATION', ar: 'عرض سعر رسمي' };
      default:
        return { en: 'SIMPLIFIED TAX INVOICE', ar: 'فاتورة ضريبية مبسطة' };
    }
  })();

  const contactLine = [seller.phone ? `Tel: ${seller.phone}` : '', seller.email || '']
    .filter(Boolean)
    .join(' · ');

  return (
    <Box
      sx={{
        width: '100%',
        color: '#111827',
        bgcolor: '#FFFFFF',
        fontFamily: '"Segoe UI", Tahoma, Arial, sans-serif',
        fontSize: baseFont,
        lineHeight: 1.35,
      }}
    >
      {/* Seller Header */}
      <Box sx={{ textAlign: 'center', mb: 1 }}>
        {seller.logoUrl && (
          <Box
            component="img"
            src={seller.logoUrl}
            alt={seller.companyName || 'Logo'}
            sx={{ maxHeight: is57 ? 38 : 48, maxWidth: is57 ? 100 : 140, objectFit: 'contain', mb: 0.5 }}
          />
        )}
        <Typography sx={{ fontSize: is57 ? 12.5 : 14, fontWeight: 800, color: '#111827' }}>
          {seller.companyName || '-'}
        </Typography>
        {seller.legalNameAr && (
          <Typography sx={{ fontSize: is57 ? 11.5 : 13, fontWeight: 700, color: '#B45309' }}>
            {seller.legalNameAr}
          </Typography>
        )}
        {(seller.address || seller.city) && (
          <Typography sx={{ fontSize: baseFont - 1.5, color: '#4B5563' }}>
            {[seller.address, seller.city].filter(Boolean).join(', ')}
          </Typography>
        )}
        {contactLine && (
          <Typography sx={{ fontSize: baseFont - 1.5, color: '#4B5563' }}>
            {contactLine}
          </Typography>
        )}
        <Typography sx={{ fontSize: baseFont - 1, fontWeight: 700, mt: 0.35 }}>
          VAT NO / الرقم الضريبي: {seller.vatNumber || '-'}
        </Typography>
        {seller.crNumber && (
          <Typography sx={{ fontSize: baseFont - 1.5, color: '#4B5563' }}>
            CR NO: {seller.crNumber}
          </Typography>
        )}
      </Box>

      <Divider sx={{ borderStyle: 'dashed', borderColor: '#637381', my: 0.85 }} />

      {/* Title */}
      <Box sx={{ textAlign: 'center', mb: 0.75 }}>
        <Typography sx={{ fontSize: is57 ? 11.5 : 12.5, fontWeight: 800 }}>{titlePair.en}</Typography>
        <Typography sx={{ fontSize: is57 ? 10.5 : 11.5, fontWeight: 700, color: '#4B5563' }}>
          {titlePair.ar}
        </Typography>
      </Box>

      {/* Metadata */}
      <Box sx={{ fontSize: baseFont - 0.5, mb: 0.75 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Doc #:</span>
          <strong>{doc.documentNumber}</strong>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Date:</span>
          <span>{fDateTime(doc.documentDate)}</span>
        </Box>
        {!isQuotation && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Payment:</span>
            <span>{doc.paymentType || 'Cash'}</span>
          </Box>
        )}
        {doc.buyerName && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Buyer:</span>
            <span>{doc.buyerName}</span>
          </Box>
        )}
        {doc.buyerVatNumber && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Buyer VAT:</span>
            <span>{doc.buyerVatNumber}</span>
          </Box>
        )}
      </Box>

      <Divider sx={{ borderStyle: 'dashed', borderColor: '#637381', my: 0.75 }} />

      {/* Items */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 34px 56px 62px',
          bgcolor: '#1C252E',
          color: '#FFFFFF',
          px: 0.75,
          py: 0.45,
          fontSize: baseFont - 1,
          fontWeight: 700,
          mb: 0.5,
        }}
      >
        <span>Item / الصنف</span>
        <span style={{ textAlign: 'center' }}>Qty</span>
        <span style={{ textAlign: 'right' }}>Price</span>
        <span style={{ textAlign: 'right' }}>Total</span>
      </Box>

      {doc.items.map((item, idx) => (
        <Box
          key={item.id ?? `${item.productName}-${idx}`}
          sx={{
            display: 'grid',
            gridTemplateColumns: '1fr 34px 56px 62px',
            alignItems: 'center',
            py: 0.5,
            borderBottom: '1px solid #E5E8EB',
            fontSize: baseFont - 0.5,
          }}
        >
          <Box sx={{ pr: 0.5 }}>
            <Typography sx={{ fontSize: baseFont - 0.5, fontWeight: 600, lineHeight: 1.2 }}>
              {item.productName}
            </Typography>
            {item.productCode && (
              <Typography sx={{ fontSize: baseFont - 2, color: '#637381' }}>
                {item.productCode}
              </Typography>
            )}
          </Box>
          <span style={{ textAlign: 'center' }}>{Number(item.quantity).toFixed(2)}</span>
          <span style={{ textAlign: 'right' }}>{Number(item.unitPrice).toFixed(2)}</span>
          <strong style={{ textAlign: 'right' }}>{Number(item.lineTotal).toFixed(2)}</strong>
        </Box>
      ))}

      <Divider sx={{ borderStyle: 'dashed', borderColor: '#637381', my: 0.75 }} />

      {/* Totals */}
      <Box sx={{ fontSize: baseFont, mb: 0.75 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.25 }}>
          <span>Subtotal (Excl. VAT):</span>
          <span>SAR {Number(doc.subTotalExclVat).toFixed(2)}</span>
        </Box>
        {Number(doc.totalDiscount || 0) > 0 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.25 }}>
            <span>Discount:</span>
            <span>- SAR {Number(doc.totalDiscount).toFixed(2)}</span>
          </Box>
        )}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
          <span>VAT (15%):</span>
          <strong>SAR {Number(doc.totalVatAmount).toFixed(2)}</strong>
        </Box>

        <Box
          sx={{
            p: 0.85,
            borderRadius: 1,
            bgcolor: '#FFF7E6',
            border: '1px solid #FFAB00',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 0.5,
          }}
        >
          <Typography sx={{ fontSize: baseFont, fontWeight: 800, color: '#7A4100' }}>
            TOTAL / الإجمالي
          </Typography>
          <Typography sx={{ fontSize: is57 ? 13 : 15, fontWeight: 800, color: '#7A4100' }}>
            SAR {Number(doc.totalPayable).toFixed(2)}
          </Typography>
        </Box>

        <Typography sx={{ fontSize: baseFont - 2, color: '#4B5563', fontStyle: 'italic', mb: 0.5 }}>
          {amountWords}
        </Typography>

        {!isQuotation && doc.paidAmount !== undefined && (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: baseFont - 0.5 }}>
              <span>Paid:</span>
              <span>SAR {Number(doc.paidAmount).toFixed(2)}</span>
            </Box>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: baseFont - 0.5,
                color: '#00A76F',
                fontWeight: 700,
              }}
            >
              <span>Change Due:</span>
              <span>
                SAR {Math.max(0, Number(doc.changeDue ?? doc.paidAmount - doc.totalPayable)).toFixed(2)}
              </span>
            </Box>
          </>
        )}
      </Box>

      <Divider sx={{ borderStyle: 'dashed', borderColor: '#637381', my: 0.75 }} />

      {/* ZATCA QR or Quotation Notice */}
      {isQuotation ? (
        <Box
          sx={{
            p: 0.85,
            borderRadius: 1,
            bgcolor: '#E6F8F0',
            border: '1px solid #00A76F',
            textAlign: 'center',
            mb: 1,
          }}
        >
          <Typography sx={{ fontSize: baseFont - 1.5, color: '#007867', fontWeight: 600 }}>
            Quotation Estimate (Non-Fiscal) · No ZATCA QR. Valid until{' '}
            {doc.validUntil ? fDateTime(doc.validUntil) : '15 days'}.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ textAlign: 'center', my: 0.75 }}>
          {doc.zatca?.qr && (
            <Box
              sx={{
                display: 'inline-block',
                p: 0.75,
                border: '1px solid #DFE3E8',
                borderRadius: 1,
                bgcolor: '#FFFFFF',
              }}
            >
              <QrCodeSvg value={doc.zatca.qr} size={is57 ? 96 : 116} />
            </Box>
          )}
          <Typography sx={{ fontSize: baseFont - 2, color: '#637381', mt: 0.4 }}>
            Scan to verify / امسح للتحقق من الفاتورة
          </Typography>
          {doc.zatca?.icv !== undefined && (
            <Typography sx={{ fontSize: baseFont - 2.5, color: '#637381', fontFamily: 'monospace' }}>
              ICV #{doc.zatca.icv} · {doc.zatca.invoiceTypeCode || '388'}
            </Typography>
          )}
        </Box>
      )}

      <Divider sx={{ borderStyle: 'dashed', borderColor: '#637381', my: 0.75 }} />

      {/* Footer */}
      <Box sx={{ textAlign: 'center' }}>
        <Typography sx={{ fontSize: baseFont - 0.5, fontWeight: 700 }}>
          {isQuotation
            ? 'THANK YOU FOR REQUESTING A QUOTE!'
            : seller.companyName
              ? `THANK YOU FOR VISITING ${seller.companyName.toUpperCase()}!`
              : 'THANK YOU FOR YOUR BUSINESS!'}
        </Typography>
        <Typography sx={{ fontSize: baseFont - 1, color: '#637381' }}>
          شكراً لتسوقكم معنا · نتمنى لكم يوماً سعيداً
        </Typography>
      </Box>
    </Box>
  );
}
