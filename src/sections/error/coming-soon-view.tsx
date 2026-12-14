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
import Typography from '@mui/material/Typography';

import { DashboardContent } from 'src/layouts/dashboard';

// ----------------------------------------------------------------------

export function ComingSoonView({ title }: { title: string }) {
  return (
    <DashboardContent>
      <Typography variant="h4" sx={{ mb: 5 }}>
        {title}
      </Typography>
      <Typography variant="body1">This page is under construction.</Typography>
    </DashboardContent>
  );
}
