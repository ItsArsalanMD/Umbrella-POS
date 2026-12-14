import {  useMemo, useState, useEffect, useCallback,} from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Switch from '@mui/material/Switch';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';

import { useRouter } from 'src/routes/hooks';

import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';

import { generalMasterService } from './general-master-service';

import type { GeneralMaster } from './general-master-type';

export function GeneralMasterListView() {
  const router = useRouter();

  const [items, setItems] = useState<GeneralMaster[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error',
  });

  const showSnackbar = useCallback(
    (message: string, severity: 'success' | 'error') => {
      setSnackbar({
        open: true,
        message,
        severity,
      });
    },
    []
  );

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const data = await generalMasterService.getAll({
        includeInactive,
        search: search.trim() || undefined,
      });

      setItems(data);
    } catch (error: any) {
      console.error(error);

      showSnackbar(
        error?.response?.data?.message ||
          'Failed to load General Master records.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [includeInactive, search, showSnackbar]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const parentNameMap = useMemo(() => {
    const map = new Map<number, string>();

    items.forEach((item) => {
      map.set(item.id, item.name);
    });

    return map;
  }, [items]);

  const paginatedItems = useMemo(
    () =>
      items.slice(
        page * rowsPerPage,
        page * rowsPerPage + rowsPerPage
      ),
    [items, page, rowsPerPage]
  );

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this General Master item?'
    );

    if (!confirmed) {
      return;
    }

    try {
      await generalMasterService.delete(id);

      showSnackbar(
        'General Master deleted successfully.',
        'success'
      );

      await loadData();
    } catch (error: any) {
      console.error(error);

      showSnackbar(
        error?.response?.data?.message ||
          'Failed to delete General Master.',
        'error'
      );
    }
  };

  const handleToggleActive = async (item: GeneralMaster) => {
    try {
      await generalMasterService.patch(item.id, {
        isActive: !item.isActive,
      });

      setItems((previous) =>
        previous.map((current) =>
          current.id === item.id
            ? {
                ...current,
                isActive: !current.isActive,
              }
            : current
        )
      );

      showSnackbar(
        `Item ${
          !item.isActive ? 'activated' : 'deactivated'
        } successfully.`,
        'success'
      );
    } catch (error: any) {
      console.error(error);

      showSnackbar(
        error?.response?.data?.message ||
          'Failed to update status.',
        'error'
      );
    }
  };

  return (
    <>
      <DashboardContent>
        <Stack spacing={3}>
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
          >
            <Box>
              <Typography variant="h4">
                General Master
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Manage master types and dropdown options
              </Typography>
            </Box>

            <Button
              variant="contained"
              startIcon={
                <Iconify icon="mingcute:add-line" />
              }
              onClick={() =>
                router.push('/administration/general-master/add')
              }
            >
              Add New
            </Button>
          </Box>

          <Card sx={{ p: 2 }}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              alignItems={{
                xs: 'stretch',
                md: 'center',
              }}
            >
              <TextField
                fullWidth
                label="Search"
                placeholder="Search by name or description"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(0);
                }}
              />

              <FormControlLabel
                sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                control={
                  <Switch
                    checked={includeInactive}
                    onChange={(event) => {
                      setIncludeInactive(
                        event.target.checked
                      );
                      setPage(0);
                    }}
                  />
                }
                label="Show Inactive"
              />
            </Stack>
          </Card>

          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>ID</TableCell>
                    <TableCell>Code</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell>Parent</TableCell>
                    <TableCell>Used For</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center">
                        <Box
                          sx={{
                            py: 5,
                            display: 'flex',
                            justifyContent: 'center',
                          }}
                        >
                          <CircularProgress />
                        </Box>
                      </TableCell>
                    </TableRow>
                  ) : paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center">
                        <Box sx={{ py: 5 }}>
                          <Typography color="text.secondary">
                            No General Master records found.
                          </Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedItems.map((item) => (
                      <TableRow key={item.id} hover>
                        <TableCell>
                          {item.id}
                        </TableCell>

                        <TableCell>
                          {item.code || '-'}
                        </TableCell>

                        <TableCell>
                          <Typography fontWeight={600}>
                            {item.name}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          {item.description || '-'}
                        </TableCell>

                        <TableCell>
                          {item.parentId === 0
                            ? 'Root'
                            : parentNameMap.get(
                                item.parentId
                              ) || item.parentId}
                        </TableCell>

                        <TableCell>
                          {item.usedFor === 'G'
                            ? 'Global'
                            : item.usedFor === 'C'
                              ? 'Company Specific'
                              : item.usedFor || '-'}
                        </TableCell>

                        <TableCell>
                          <FormControlLabel
                            sx={{ m: 0 }}
                            control={
                              <Switch
                                size="small"
                                checked={item.isActive}
                                onChange={() =>
                                  void handleToggleActive(
                                    item
                                  )
                                }
                              />
                            }
                            label={
                              item.isActive
                                ? 'Active'
                                : 'Inactive'
                            }
                          />
                        </TableCell>

                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <IconButton
                              onClick={() =>
                                router.push(`/administration/general-master/edit/${item.id}`)
                              }
                            >
                              <Iconify icon="solar:pen-bold" />
                            </IconButton>

                            <IconButton
                              color="error"
                              onClick={() =>
                                void handleDelete(item.id)
                              }
                            >
                              <Iconify icon="solar:trash-bin-trash-bold" />
                            </IconButton>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={items.length}
              page={page}
              rowsPerPage={rowsPerPage}
              onPageChange={(_, newPage) =>
                setPage(newPage)
              }
              onRowsPerPageChange={(event) => {
                setRowsPerPage(
                  Number(event.target.value)
                );
                setPage(0);
              }}
              rowsPerPageOptions={[10, 25, 50]}
            />
          </Card>
        </Stack>
      </DashboardContent>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() =>
          setSnackbar((previous) => ({
            ...previous,
            open: false,
          }))
        }
      >
        <Alert severity={snackbar.severity}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}