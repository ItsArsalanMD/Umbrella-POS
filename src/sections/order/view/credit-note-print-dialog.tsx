/*
 * Project: Umbrella-POS
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 */
import type { PrintLayoutFormat } from 'src/components/invoice-print';

import { PrintDocumentModal } from 'src/components/invoice-print';

import { mapReturnItemsToPrintableDocument } from '../order-service';

import type { ReturnItemDto } from '../order-type';

interface CreditNotePrintDialogProps {
  open: boolean;
  onClose: () => void;
  returns: ReturnItemDto[] | any[];
  orderNumber?: string;
  initialLayout?: PrintLayoutFormat;
}

export function CreditNotePrintDialog({
  open,
  onClose,
  returns,
  orderNumber,
  initialLayout = '80mm',
}: CreditNotePrintDialogProps) {
  if (!returns || returns.length === 0) return null;

  const printable = mapReturnItemsToPrintableDocument(returns as ReturnItemDto[], orderNumber);

  return (
    <PrintDocumentModal
      open={open}
      onClose={onClose}
      document={printable}
      initialLayout={initialLayout}
    />
  );
}
