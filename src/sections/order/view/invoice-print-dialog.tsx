/*
 * Project: Umbrella-POS
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 */
import type { PrintableZatcaDoc, PrintLayoutFormat } from 'src/components/invoice-print';

import { useState, useEffect } from 'react';

import { PrintDocumentModal } from 'src/components/invoice-print';

import {
  orderService,
  mapZatcaDtoToPrintable,
  mapOrderToPrintableDocument,
} from '../order-service';

interface InvoicePrintDialogProps {
  open: boolean;
  onClose: () => void;
  order: any;
  isReturn?: boolean;
  initialLayout?: PrintLayoutFormat;
}

export function InvoicePrintDialog({
  open,
  onClose,
  order,
  isReturn = false,
  initialLayout,
}: InvoicePrintDialogProps) {
  const [zatcaDocs, setZatcaDocs] = useState<PrintableZatcaDoc[]>([]);

  useEffect(() => {
    let active = true;
    if (!open || !order?.id) {
      setZatcaDocs([]);
      return () => {
        active = false;
      };
    }

    const loadZatca = async () => {
      const docs: PrintableZatcaDoc[] = [];
      const primary = await orderService.getZatcaDocByOrder(order.id, order.companyId);
      if (primary) {
        const mapped = mapZatcaDtoToPrintable(primary);
        if (mapped) docs.push(mapped);
      }

      const linked = [...(order.creditNotes || []), ...(order.debitNotes || [])];
      if (linked.length > 0) {
        const linkedZatcas = await Promise.all(
          linked.map((l: any) => orderService.getZatcaDocByOrder(l.id, order.companyId))
        );
        linkedZatcas.forEach((lz) => {
          const mapped = mapZatcaDtoToPrintable(lz);
          if (mapped && !docs.some((d) => d.uuid === mapped.uuid)) {
            docs.push(mapped);
          }
        });
      }

      if (active) setZatcaDocs(docs);
    };

    void loadZatca();
    return () => {
      active = false;
    };
  }, [open, order]);

  if (!order) return null;

  const printable = mapOrderToPrintableDocument(
    order,
    null,
    isReturn ? 'credit' : undefined
  );

  return (
    <PrintDocumentModal
      open={open}
      onClose={onClose}
      document={printable}
      availableZatcaDocs={zatcaDocs}
      initialLayout={initialLayout}
    />
  );
}
