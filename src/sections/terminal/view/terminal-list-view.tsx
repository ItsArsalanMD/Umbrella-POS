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
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';
import TablePagination from '@mui/material/TablePagination';

import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';
import { terminalService, type TerminalLocation } from 'src/services/terminal-service';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { TerminalViewDialog } from './terminal-view-dialog';

// ----------------------------------------------------------------------

const TABLE_COLUMNS = [
  { id: 'id', label: 'ID', minWidth: 100 },
  { id: 'branchName', label: 'Branch Name', minWidth: 160 },
  { id: 'address', label: 'Address', minWidth: 220 },
  { id: 'phone', label: 'Phone', minWidth: 140 },
  { id: 'currencySign', label: 'Currency Code', minWidth: 120 },
  { id: 'actions', label: 'Actions', minWidth: 100, align: 'right' as const },
];

// ----------------------------------------------------------------------

export function TerminalListView() {
  const { companyId: defaultCompanyId, role: userRole } = useAuth();
  const isSuperAdmin = userRole === 'SuperAdmin';
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const activeCompanyId = isSuperAdmin ? Number(selectedCompanyId) : defaultCompanyId;

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  const [terminals, setTerminals] = useState<TerminalLocation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  const [selectedTerminal, setSelectedTerminal] = useState<TerminalLocation | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState<boolean>(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [terminalToDelete, setTerminalToDelete] = useState<TerminalLocation | null>(null);

  const router = useRouter();

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const showSnackbar = useCallback(
    (message: string, severity: 'success' | 'error' | 'warning' | 'info') => {
      setSnackbar({
        open: true,
        message,
        severity,
      });
    },
    []
  );

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({
      ...prev,
      open: false,
    }));
  };

  const fetchTerminals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await terminalService.getTerminals(activeCompanyId);
      setTerminals(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch terminal records.';
      showSnackbar(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, showSnackbar]);

  useEffect(() => {
    fetchTerminals();
  }, [fetchTerminals]);

  const filteredTerminals = useMemo(() => {
    if (!searchQuery.trim()) {
      return terminals;
    }
    const query = searchQuery.toLowerCase().trim();
    return terminals.filter((item) => {
      const idStr = String(item.shopId || item.id || '').toLowerCase();
      const branchStr = (item.branchName || '').toLowerCase();
      const addressStr = (item.address || '').toLowerCase();
      const phoneStr = (item.phone || '').toLowerCase();
      const currencyStr = (item.currencySign || '').toLowerCase();

      return (
        idStr.includes(query) ||
        branchStr.includes(query) ||
        addressStr.includes(query) ||
        phoneStr.includes(query) ||
        currencyStr.includes(query)
      );
    });
  }, [terminals, searchQuery]);

  const paginatedTerminals = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredTerminals.slice(start, start + rowsPerPage);
  }, [filteredTerminals, page, rowsPerPage]);

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleOpenView = (terminal: TerminalLocation) => {
    setSelectedTerminal(terminal);
    setViewDialogOpen(true);
  };

  const handleCloseView = () => {
    setViewDialogOpen(false);
    setSelectedTerminal(null);
  };

  const handleEdit = (terminal: TerminalLocation) => {
    router.push(`/dashboard/settings/terminal/${terminal.id || terminal.shopId}/edit`);
  };

  const handleOpenDelete = (terminal: TerminalLocation) => {
    setTerminalToDelete(terminal);
    setDeleteDialogOpen(true);
  };

  const handleCloseDelete = () => {
    setDeleteDialogOpen(false);
    setTerminalToDelete(null);
  };

  const handleDeleteConfirm = async () => {
    if (!terminalToDelete?.id && !terminalToDelete?.shopId) return;

    setLoading(true);
    try {
      await terminalService.deleteTerminalLocation(terminalToDelete.id || terminalToDelete.shopId!);
      showSnackbar('Terminal deleted successfully.', 'success');
      fetchTerminals();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete terminal.';
      showSnackbar(msg, 'error');
    } finally {
      setLoading(false);
      handleCloseDelete();
    }
  };

  return (
    <DashboardContent maxWidth="xl">
      <Box
        sx={{
          mb: 4,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            Terminal List
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage and view configured terminals and locations.
          </Typography>
        </Box>

        <Button
          component={RouterLink}
          href="/dashboard/settings/terminal"
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="mingcute:add-line" />}
          sx={{ height: 44 }}
        >
          Add Terminal
        </Button>
      </Box>

      <Card
        sx={{
          boxShadow: (theme) => theme.customShadows?.card || 2,
          borderRadius: 2,
        }}
      >
        <Box sx={{ p: 2.5, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          {isSuperAdmin && (
            <Box sx={{ minWidth: 220 }}>
              <SearchableAutocomplete
                size="small"
                label="Select Company (Tenant)"
                placeholder="Search company..."
                options={companiesList}
                value={selectedCompanyId}
                onChange={(val) => {
                  setSelectedCompanyId(String(val || ''));
                  setPage(0);
                }}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                getOptionValue={(comp) => String(comp.companyId)}
                sx={{ minWidth: 220 }}
              />
            </Box>
          )}

          <TextField
            placeholder="Search by ID, Branch Name, Address, Phone, Currency..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
            fullWidth
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                  </InputAdornment>
                ),
              },
            }}
            sx={{ maxWidth: { sm: 400 } }}
          />
        </Box>

        <TableContainer sx={{ position: 'relative', overflow: 'unset' }}>
          <Scrollbar>
            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow>
                  {TABLE_COLUMNS.map((column) => (
                    <TableCell
                      key={column.id}
                      align={column.align || 'left'}
                      sx={{ minWidth: column.minWidth, fontWeight: 'bold' }}
                    >
                      {column.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Skeleton width={60} />
                      </TableCell>
                      <TableCell>
                        <Skeleton width={140} />
                      </TableCell>
                      <TableCell>
                        <Skeleton width={200} />
                      </TableCell>
                      <TableCell>
                        <Skeleton width={100} />
                      </TableCell>
                      <TableCell>
                        <Skeleton width={80} />
                      </TableCell>
                      <TableCell align="right">
                        <Skeleton width={40} sx={{ ml: 'auto' }} />
                      </TableCell>
                    </TableRow>
                  ))
                ) : paginatedTerminals.length > 0 ? (
                  paginatedTerminals.map((row, idx) => {
                    const displayId = row.shopId || row.id || `-`;
                    return (
                      <TableRow key={row.id || row.shopId || idx} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{displayId}</TableCell>
                        <TableCell>{row.branchName || '-'}</TableCell>
                        <TableCell>{row.address || '-'}</TableCell>
                        <TableCell>{row.phone || '-'}</TableCell>
                        <TableCell>{row.currencySign || '-'}</TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={1} justifyContent="flex-end">
                            <Tooltip title="View Details">
                              <IconButton color="info" onClick={() => handleOpenView(row)}>
                                <Iconify icon="solar:eye-bold-duotone" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit Terminal">
                              <IconButton onClick={() => handleEdit(row)}>
                                <Iconify icon="solar:pen-bold" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Terminal">
                              <IconButton color="error" onClick={() => handleOpenDelete(row)}>
                                <Iconify icon="solar:trash-bin-trash-bold" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                      <Typography variant="subtitle1" color="text.secondary">
                        {searchQuery
                          ? 'No terminals matching your search'
                          : 'No terminals available'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Scrollbar>
        </TableContainer>

        <TablePagination
          component="div"
          count={filteredTerminals.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25]}
        />
      </Card>

      <TerminalViewDialog
        open={viewDialogOpen}
        terminal={selectedTerminal}
        onClose={handleCloseView}
      />

      <Dialog open={deleteDialogOpen} onClose={handleCloseDelete}>
        <DialogTitle>Delete Terminal</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete terminal &quot;
            {terminalToDelete?.branchName || terminalToDelete?.id || terminalToDelete?.shopId}
            &quot;? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDelete} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
