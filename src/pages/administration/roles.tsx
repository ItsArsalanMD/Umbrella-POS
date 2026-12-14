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

import { RoleManagementView } from 'src/sections/administration/view/role-management-view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Role Management - ${CONFIG.appName}`}</title>

      <RoleManagementView />
    </>
  );
}
