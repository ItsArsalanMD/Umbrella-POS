import { CONFIG } from 'src/config-global';

import { StoreLauncherView } from 'src/sections/administration/view/store-launcher-view';

export default function Page() {
  return (
    <>
      <title>{`Store Launcher - ${CONFIG.appName}`}</title>
      <StoreLauncherView />
    </>
  );
}
