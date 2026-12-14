import { CONFIG } from 'src/config-global';

import { StoreCategoriesView } from 'src/sections/store/view/store-categories-view';

export default function Page() {
  return (
    <>
      <title>{`Store Categories - ${CONFIG.appName}`}</title>
      <StoreCategoriesView />
    </>
  );
}
