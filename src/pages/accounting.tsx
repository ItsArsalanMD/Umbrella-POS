/*
 * Project: Umbrella-POS
 * Enterprise Accounting & General Ledger Page
 */
import { CONFIG } from 'src/config-global';

import { AccountingView } from 'src/sections/accounting/view';

export default function Page() {
  return (
    <>
      <title>{`Accounting & General Ledger - ${CONFIG.appName}`}</title>
      <AccountingView />
    </>
  );
}
