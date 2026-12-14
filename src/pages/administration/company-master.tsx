import { CONFIG } from 'src/config-global';

import { CompanyMasterView } from 'src/sections/administration/view/company-master-view';

export default function Page() {
  return (
    <>
      <title>{`Company Master - ${CONFIG.appName}`}</title>
      <CompanyMasterView />
    </>
  );
}
