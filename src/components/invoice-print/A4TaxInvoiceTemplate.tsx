/*
 * Project: Umbrella-POS
 * A4 Bilingual Tax Invoice (388 Standard/Simplified), Credit Note (381), Debit Note (383) & Quotation (QTE)
 */
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Table from '@mui/material/Table';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';

import { fDateTime } from 'src/utils/format-time';
import { toSaudiRiyalsInWords } from 'src/utils/currency-words';

import { QrCodeSvg } from './QrCodeSvg';

import type { PrintableDocument, PrintableSellerInfo } from './types';

// ----------------------------------------------------------------------

interface A4TaxInvoiceTemplateProps {
  document: PrintableDocument;
  seller: PrintableSellerInfo;
}

function getClassificationMeta(doc: PrintableDocument) {
  switch (doc.kind) {
    case 'standard':
      return {
        titleEn: 'TAX INVOICE (B2B)',
        titleAr: 'فاتورة ضريبية (شركات)',
        badgeLabel: 'Standard B2B (388 / 0100000)',
        accentColor: '#1877F2',
        bannerBg: '#EDF4FE',
        bannerBorder: '#1877F2',
        bannerTextColor: '#0A52B0',
        bannerMessage: 'Standard B2B Tax Invoice (0100000) · Clearance & Buyer VAT Verified',
      };
    case 'credit':
      return {
        titleEn: 'CREDIT NOTE',
        titleAr: 'إشعار دائن',
        badgeLabel: 'Credit Note (381)',
        accentColor: '#FFAB00',
        bannerBg: '#FFF7E6',
        bannerBorder: '#FFAB00',
        bannerTextColor: '#7A4100',
        bannerMessage: doc.parentOrderNumber
          ? `Credit Note (381) · Refund adjustment against Tax Invoice ${doc.parentOrderNumber}`
          : 'Credit Note (381) · Refund adjustment against original tax invoice',
      };
    case 'debit':
      return {
        titleEn: 'DEBIT NOTE',
        titleAr: 'إشعار مدين',
        badgeLabel: 'Debit Note (383)',
        accentColor: '#FF5630',
        bannerBg: '#FFEFEA',
        bannerBorder: '#FF5630',
        bannerTextColor: '#B71D18',
        bannerMessage: doc.parentOrderNumber
          ? `Debit Note (383) · Original Tax Invoice ${doc.parentOrderNumber} remains unchanged`
          : 'Debit Note (383) · Original tax invoice remains unchanged',
      };
    case 'quotation':
      return {
        titleEn: 'PRICE QUOTATION',
        titleAr: 'عرض سعر رسمي',
        badgeLabel: 'Quotation (Non-Fiscal · QTE)',
        accentColor: '#00A76F',
        bannerBg: '#E6F8F0',
        bannerBorder: '#00A76F',
        bannerTextColor: '#007867',
        bannerMessage: 'Quotation / عرض سعر — Non-fiscal estimate. Not reported to ZATCA.',
      };
    default:
      return {
        titleEn: 'SIMPLIFIED TAX INVOICE',
        titleAr: 'فاتورة ضريبية مبسطة',
        badgeLabel: 'Simplified (388 / 0200000)',
        accentColor: '#00A76F',
        bannerBg: '#E6F8F0',
        bannerBorder: '#00A76F',
        bannerTextColor: '#007867',
        bannerMessage: '',
      };
  }
}

export function A4TaxInvoiceTemplate({ document: doc, seller }: A4TaxInvoiceTemplateProps) {
  const isQuotation = doc.kind === 'quotation';
  const meta = getClassificationMeta(doc);
  const amountWords =
    doc.totalPayableInWord || toSaudiRiyalsInWords(doc.totalPayable);

  const showBuyerPanel =
    doc.kind === 'standard' ||
    isQuotation ||
    Boolean(doc.buyerVatNumber) ||
    Boolean(doc.buyerName && !doc.buyerName.toLowerCase().includes('walk-in'));

  const contactLine = [seller.phone ? `Tel: ${seller.phone}` : '', seller.email || '']
    .filter(Boolean)
    .join(' · ');

  return (
    <Box
      sx={{
        width: '100%',
        color: '#1C252E',
        bgcolor: '#FFFFFF',
        fontFamily: '"DM Sans Variable", "Segoe UI", Tahoma, Arial, sans-serif',
      }}
    >
      {/* Contextual Status Banner */}
      {meta.bannerMessage && (
        <Box
          sx={{
            mb: 2,
            px: 1.5,
            py: 1,
            borderRadius: 1,
            bgcolor: meta.bannerBg,
            border: `1px solid ${meta.bannerBorder}`,
            textAlign: 'center',
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 700, color: meta.bannerTextColor }}>
            {meta.bannerMessage}
          </Typography>
        </Box>
      )}

      {/* Bilingual Seller Header & Document Title */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          pb: 2,
          mb: 2,
          borderBottom: '2px solid #1C252E',
          gap: 2,
        }}
      >
        <Box sx={{ maxWidth: '58%' }}>
          {seller.logoUrl && (
            <Box
              component="img"
              src={seller.logoUrl}
              alt={seller.companyName || 'Company Logo'}
              sx={{ maxHeight: 54, maxWidth: 160, objectFit: 'contain', mb: 1 }}
            />
          )}
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#1C252E', lineHeight: 1.2 }}>
            {seller.companyName || '-'}
          </Typography>
          {seller.legalNameAr && (
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700, color: '#B45309', mt: 0.25, direction: 'rtl' }}
            >
              {seller.legalNameAr}
            </Typography>
          )}
          {seller.branchName && (
            <Typography variant="caption" sx={{ display: 'block', color: '#637381', fontWeight: 600 }}>
              {seller.branchName}
            </Typography>
          )}
          {(seller.address || seller.city) && (
            <Typography variant="body2" sx={{ color: '#637381', fontSize: 12.5, mt: 0.5 }}>
              {[seller.address, seller.city].filter(Boolean).join(', ')}
            </Typography>
          )}
          {contactLine && (
            <Typography variant="body2" sx={{ color: '#637381', fontSize: 12 }}>
              {contactLine}
            </Typography>
          )}
          <Box sx={{ mt: 0.75, display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#1C252E' }}>
              VAT NO / الرقم الضريبي: {seller.vatNumber || '-'}
            </Typography>
            {seller.crNumber && (
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#637381' }}>
                CR NO / السجل التجاري: {seller.crNumber}
              </Typography>
            )}
          </Box>
        </Box>

        <Box sx={{ textAlign: 'right' }}>
          <Box
            sx={{
              display: 'inline-block',
              px: 1.75,
              py: 0.6,
              borderRadius: 1,
              bgcolor: meta.accentColor,
              color: '#FFFFFF',
              mb: 1,
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#FFFFFF', lineHeight: 1.15 }}>
              {meta.titleEn}
            </Typography>
            <Typography
              variant="caption"
              sx={{ display: 'block', fontWeight: 700, color: '#FFFFFF', opacity: 0.95 }}
            >
              {meta.titleAr}
            </Typography>
          </Box>

          <Typography variant="body2" sx={{ fontSize: 12.5, color: '#1C252E' }}>
            <strong>Doc # / رقم المستند:</strong> {doc.documentNumber}
          </Typography>
          <Typography variant="body2" sx={{ fontSize: 12.5, color: '#1C252E' }}>
            <strong>Date / التاريخ:</strong> {fDateTime(doc.documentDate)}
          </Typography>
          {isQuotation && doc.validUntil && (
            <Typography variant="body2" sx={{ fontSize: 12.5, color: '#007867', fontWeight: 600 }}>
              <strong>Valid Until:</strong> {fDateTime(doc.validUntil)}
            </Typography>
          )}
          {!isQuotation && (
            <Typography variant="body2" sx={{ fontSize: 12.5, color: '#1C252E' }}>
              <strong>Payment / الدفع:</strong> {doc.paymentType || 'Cash'}
            </Typography>
          )}
          <Typography variant="caption" sx={{ display: 'block', mt: 0.25, fontWeight: 700, color: meta.accentColor }}>
            {meta.badgeLabel}
          </Typography>
        </Box>
      </Box>

      {/* Buyer Details Card */}
      {showBuyerPanel && (
        <Box
          sx={{
            mb: 2.5,
            p: 1.5,
            borderRadius: 1,
            bgcolor: '#F9FAFB',
            border: '1px solid #E5E8EB',
          }}
        >
          <Typography
            variant="caption"
            sx={{ display: 'block', fontWeight: 700, color: '#637381', mb: 0.5 }}
          >
            BUYER / CLIENT DETAILS · بيانات العميل
          </Typography>
          <Grid container spacing={1}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#1C252E' }}>
                Name / الاسم: {doc.buyerName || '-'}
              </Typography>
              {doc.buyerPhone && (
                <Typography variant="caption" sx={{ display: 'block', color: '#637381' }}>
                  Phone: {doc.buyerPhone}
                </Typography>
              )}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }} sx={{ textAlign: { sm: 'right' } }}>
              {doc.buyerVatNumber && (
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#1C252E' }}>
                  Buyer VAT / الرقم الضريبي: {doc.buyerVatNumber}
                </Typography>
              )}
              {doc.buyerCrNumber && (
                <Typography variant="caption" sx={{ display: 'block', color: '#637381' }}>
                  Buyer CR: {doc.buyerCrNumber}
                </Typography>
              )}
              {doc.buyerAddress && (
                <Typography variant="caption" sx={{ display: 'block', color: '#637381' }}>
                  Address: {doc.buyerAddress}
                </Typography>
              )}
            </Grid>
          </Grid>
        </Box>
      )}

      {/* Line Items Table */}
      <Table size="small" sx={{ mb: 2.5, border: '1px solid #E5E8EB' }}>
        <TableHead>
          <TableRow sx={{ bgcolor: '#1C252E !important' }}>
            <TableCell sx={{ bgcolor: '#1C252E !important', color: '#FFFFFF !important', fontWeight: 700, width: 38 }}>
              #
            </TableCell>
            <TableCell sx={{ bgcolor: '#1C252E !important', color: '#FFFFFF !important', fontWeight: 700 }}>
              Item / الصنف
            </TableCell>
            <TableCell align="center" sx={{ bgcolor: '#1C252E !important', color: '#FFFFFF !important', fontWeight: 700, width: 70 }}>
              Unit
            </TableCell>
            <TableCell align="right" sx={{ bgcolor: '#1C252E !important', color: '#FFFFFF !important', fontWeight: 700, width: 70 }}>
              Qty
            </TableCell>
            <TableCell align="right" sx={{ bgcolor: '#1C252E !important', color: '#FFFFFF !important', fontWeight: 700, width: 95 }}>
              Price (SAR)
            </TableCell>
            <TableCell align="right" sx={{ bgcolor: '#1C252E !important', color: '#FFFFFF !important', fontWeight: 700, width: 85 }}>
              VAT
            </TableCell>
            <TableCell align="right" sx={{ bgcolor: '#1C252E !important', color: '#FFFFFF !important', fontWeight: 700, width: 105 }}>
              Total (SAR)
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {doc.items.length > 0 ? (
            doc.items.map((item, idx) => (
              <TableRow key={item.id ?? `${item.productName}-${idx}`}>
                <TableCell>{idx + 1}</TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 12.5, color: '#1C252E' }}>
                    {item.productName}
                  </Typography>
                  {item.productCode && (
                    <Typography variant="caption" sx={{ color: '#637381', display: 'block' }}>
                      Code: {item.productCode}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="center">{item.unit || 'PCS'}</TableCell>
                <TableCell align="right">{Number(item.quantity).toFixed(2)}</TableCell>
                <TableCell align="right">SAR {Number(item.unitPrice).toFixed(2)}</TableCell>
                <TableCell align="right">SAR {Number(item.vatAmount ?? 0).toFixed(2)}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  SAR {Number(item.lineTotal).toFixed(2)}
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={7} align="center" sx={{ color: '#637381', py: 2 }}>
                No line items recorded
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Totals, SAR Words & QR / Quotation Notice */}
      <Grid container spacing={2.5} alignItems="flex-start" sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Box
            sx={{
              p: 1.5,
              borderRadius: 1,
              bgcolor: '#F9FAFB',
              border: '1px solid #E5E8EB',
              borderLeft: '3px solid #1C252E',
              mb: 1.5,
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#637381', display: 'block' }}>
              Amount in Words / المبلغ كتابةً:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#1C252E', mt: 0.25 }}>
              {amountWords}
            </Typography>
          </Box>

          {doc.notes && (
            <Box sx={{ p: 1.25, borderRadius: 1, bgcolor: '#F9FAFB', border: '1px dashed #DFE3E8' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#637381', display: 'block' }}>
                Notes:
              </Typography>
              <Typography variant="caption" sx={{ color: '#1C252E' }}>
                {doc.notes}
              </Typography>
            </Box>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" sx={{ color: '#637381' }}>
                Subtotal (Excl. VAT) / المبلغ الخاضع:
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                SAR {Number(doc.subTotalExclVat).toFixed(2)}
              </Typography>
            </Box>

            {Number(doc.totalDiscount || 0) > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ color: '#637381' }}>
                  Discount / الخصم:
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#FF5630' }}>
                  - SAR {Number(doc.totalDiscount).toFixed(2)}
                </Typography>
              </Box>
            )}

            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" sx={{ color: '#637381' }}>
                VAT Total (15%) / مجموع الضريبة:
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#B45309' }}>
                SAR {Number(doc.totalVatAmount).toFixed(2)}
              </Typography>
            </Box>

            <Box
              sx={{
                mt: 0.5,
                p: 1.25,
                borderRadius: 1,
                bgcolor: '#FFF7E6',
                border: '1px solid #FFAB00',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#7A4100' }}>
                  TOTAL AMOUNT / الإجمالي
                </Typography>
                <Typography variant="caption" sx={{ color: '#92400E' }}>
                  {isQuotation ? 'Estimated Total (Incl. 15% VAT)' : 'Net Payable with VAT'}
                </Typography>
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#7A4100' }}>
                SAR {Number(doc.totalPayable).toFixed(2)}
              </Typography>
            </Box>

            {!isQuotation && doc.paidAmount !== undefined && (
              <>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#637381' }}>
                    Paid Amount / المدفوع:
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 700 }}>
                    SAR {Number(doc.paidAmount).toFixed(2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: '#00A76F', fontWeight: 700 }}>
                    Change Due / المتبقي:
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#00A76F', fontWeight: 700 }}>
                    SAR {Math.max(0, Number(doc.changeDue ?? doc.paidAmount - doc.totalPayable)).toFixed(2)}
                  </Typography>
                </Box>
              </>
            )}
          </Box>
        </Grid>
      </Grid>

      <Divider sx={{ my: 2, borderStyle: 'dashed', borderColor: '#919EAB' }} />

      {/* ZATCA QR + ICV/UUID/Hash Stamp OR Quotation Validity Notice */}
      {isQuotation ? (
        <Box
          sx={{
            p: 1.5,
            borderRadius: 1,
            bgcolor: '#E6F8F0',
            border: '1px solid #00A76F',
            textAlign: 'center',
            mb: 2,
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#007867' }}>
            Estimate valid until {doc.validUntil ? fDateTime(doc.validUntil) : '15 days from issue'} ·
            Formal ZATCA tax invoice will be issued upon order confirmation and payment.
          </Typography>
        </Box>
      ) : (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2,
            mb: 2,
            p: 1.5,
            borderRadius: 1,
            border: '1px solid #E5E8EB',
            bgcolor: '#F9FAFB',
          }}
        >
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#1C252E', display: 'block', mb: 0.5 }}>
              ZATCA E-INVOICING STAMP · ختم الفوترة الإلكترونية
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', color: '#637381', fontFamily: 'monospace' }}>
              ICV: {doc.zatca?.icv ?? '-'} · Type: {doc.zatca?.invoiceTypeCode || '388'} /{' '}
              {doc.zatca?.invoiceSubType || (doc.kind === 'standard' ? '0100000' : '0200000')} · Status:{' '}
              {doc.zatca?.clearanceStatus || doc.zatca?.reportStatus || 'certified'}
            </Typography>
            <Typography
              variant="caption"
              sx={{ display: 'block', color: '#637381', fontFamily: 'monospace', wordBreak: 'break-all' }}
            >
              UUID: {doc.zatca?.uuid || '-'}
            </Typography>
            {doc.zatca?.hash && (
              <Typography
                variant="caption"
                sx={{ display: 'block', color: '#637381', fontFamily: 'monospace', wordBreak: 'break-all' }}
              >
                PIH/Hash: {doc.zatca.hash.slice(0, 32)}...
              </Typography>
            )}
          </Box>

          {doc.zatca?.qr && (
            <Box
              sx={{
                p: 1,
                bgcolor: '#FFFFFF',
                borderRadius: 1,
                border: '1px solid #DFE3E8',
                textAlign: 'center',
                flexShrink: 0,
              }}
            >
              <QrCodeSvg value={doc.zatca.qr} size={112} />
              <Typography variant="caption" sx={{ display: 'block', fontSize: 9.5, color: '#637381', mt: 0.5 }}>
                Scan to verify / امسح للتحقق
              </Typography>
            </Box>
          )}
        </Box>
      )}

      {/* Footer */}
      <Box sx={{ textAlign: 'center', pt: 1 }}>
        <Typography variant="caption" sx={{ fontWeight: 800, color: '#1C252E', display: 'block' }}>
          {isQuotation
            ? 'THANK YOU FOR REQUESTING A QUOTE!'
            : seller.companyName
              ? `THANK YOU FOR VISITING ${seller.companyName.toUpperCase()}!`
              : 'THANK YOU FOR YOUR BUSINESS!'}
        </Typography>
        <Typography variant="caption" sx={{ color: '#637381', display: 'block' }}>
          شكراً لتسوقكم معنا · نتمنى لكم يوماً سعيداً
        </Typography>
        {seller.footerMessage && (
          <Typography variant="caption" sx={{ color: '#919EAB', display: 'block', mt: 0.25 }}>
            {seller.footerMessage}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
