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
 * Date: 2026-12-14
 */

import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';

import { useAppTour } from './app-tour-context';

// ----------------------------------------------------------------------

export function TourTriggerButton() {
  const { startTour } = useAppTour();

  return (
    <Tooltip title="Take a Guided Tour" arrow>
      <IconButton
        onClick={startTour}
        aria-label="Start guided tour"
        sx={{
          width: 38,
          height: 38,
        }}
      >
        <Iconify icon="solar:compass-bold-duotone" />
      </IconButton>
    </Tooltip>
  );
}
