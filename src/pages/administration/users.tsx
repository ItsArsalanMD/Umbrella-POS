/*
 * Project: Umbrella-POS 
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 *
 * Unauthorized copying, distribution, or modification of this file
 * is strictly prohibited.
 *
 * Developed by: Umbrella Intelligence Private Limited
 * Date: 2026-04-15
 */
import { CONFIG } from 'src/config-global';

import { UserManagementView } from 'src/sections/administration/view/user-management-view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`User Management - ${CONFIG.appName}`}</title>

      <UserManagementView />
    </>
  );
}
