import { lazy } from 'react';

const OfflineDataView = lazy(() =>
  import('src/sections/offline/view').then((m) => ({ default: m.OfflineDataView }))
);

export default function OfflinePage() {
  return <OfflineDataView />;
}
