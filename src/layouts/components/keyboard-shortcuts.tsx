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
import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Modal from '@mui/material/Modal';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Tooltip from '@mui/material/Tooltip';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import { POS_SHORTCUT_DEFINITIONS } from 'src/utils/shortcuts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const SHORTCUTS = [
  {
    category: 'POS Register',
    items: POS_SHORTCUT_DEFINITIONS.map((s) => ({ key: s.keys, label: s.label })),
  },
  {
    category: 'Navigation',
    items: [
      { key: 'Alt + 1', label: 'Dashboard' },
      { key: 'Alt + 2', label: 'Stocks' },
      { key: 'Alt + 3', label: 'Purchases' },
      { key: 'Alt + 4', label: 'Suppliers' },
      { key: 'Alt + 5', label: 'Expenses' },
      { key: 'Alt + 6', label: 'Administration' },
      { key: 'Alt + 7', label: 'Orders / Register' },
      { key: 'Alt + 8', label: 'Customers' },
      { key: 'Alt + 9', label: 'Reports' },
      { key: 'Alt + 0', label: 'Settings' },
    ],
  },
  {
    category: 'General & Forms',
    items: [
      { key: '?', label: 'Keyboard Shortcuts' },
      { key: 'Ctrl + K', label: 'Global Search' },
      { key: 'Ctrl + S', label: 'Save Form' },
      { key: 'Ctrl + Enter', label: 'Submit / Checkout' },
      { key: 'Esc', label: 'Close dialog/popover' },
    ],
  },
];

export function KeyboardShortcutsHelp() {
  const [open, setOpen] = useState(false);
  const theme = useTheme();

  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener('app:open-shortcuts-help', handleOpen);
    return () => {
      window.removeEventListener('app:open-shortcuts-help', handleOpen);
    };
  }, []);

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  return (
    <>
      <Tooltip title="View keyboard shortcuts" arrow>
        <IconButton
          onClick={handleOpen}
          aria-label="Open shortcuts"
          sx={{
            width: 38,
            height: 38,
          }}
        >
          <Iconify icon="solar:keyboard-bold-duotone" />
        </IconButton>
      </Tooltip>

      <Modal open={open} onClose={handleClose} aria-labelledby="shortcuts-modal-title">
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '100%',
            maxWidth: 720,
            p: 2,
          }}
        >
          <Paper
            elevation={24}
            sx={{
              p: 3,
              borderRadius: 2,
              bgcolor: 'background.paper',
            }}
          >
            <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
              <Typography variant="h6" id="shortcuts-modal-title" fontWeight={700}>
                Keyboard Shortcuts
              </Typography>
              <IconButton onClick={handleClose} aria-label="Close shortcuts dialog">
                <Iconify icon="eva:close-fill" />
              </IconButton>
            </Stack>

            <Grid container spacing={3}>
              {SHORTCUTS.map((group) => (
                <Grid size={{ xs: 12, sm: 6 }} key={group.category}>
                  <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1.5 }}>
                    {group.category}
                  </Typography>
                  <Stack spacing={1}>
                    {group.items.map((shortcut) => (
                      <Stack
                        key={shortcut.key + shortcut.label}
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                      >
                        <Typography variant="body2">{shortcut.label}</Typography>
                        <Box
                          sx={{
                            px: 1,
                            py: 0.4,
                            borderRadius: 1,
                            bgcolor: theme.vars?.palette.action.selected || 'action.selected',
                            color: 'primary.main',
                            typography: 'caption',
                            fontWeight: 700,
                            minWidth: 88,
                            textAlign: 'center',
                          }}
                        >
                          {shortcut.key}
                        </Box>
                      </Stack>
                    ))}
                  </Stack>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Box>
      </Modal>
    </>
  );
}
