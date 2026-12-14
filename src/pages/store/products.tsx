import { CONFIG } from 'src/config-global';

import { StoreProductsView } from 'src/sections/store/view/store-products-view';

export default function Page() {
  return (
    <>
      <title>{`Store Products - ${CONFIG.appName}`}</title>
      <StoreProductsView />
    </>
  );
}
