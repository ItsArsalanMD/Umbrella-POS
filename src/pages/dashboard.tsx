/*
 * Project: Umbrella-POS
 * Interactive Operations & Business Dashboard Page
 */
import { CONFIG } from 'src/config-global';

import { OverviewAnalyticsView as DashboardView } from 'src/sections/overview/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Dashboard - ${CONFIG.appName}`}</title>
      <meta
        name="description"
        content="Umbrella-POS operations dashboard for sales analytics, cash drawer reconciliation, and fast stock lookup."
      />

      <DashboardView />
    </>
  );
}
