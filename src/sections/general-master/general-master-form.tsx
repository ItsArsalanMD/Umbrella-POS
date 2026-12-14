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
import type { GeneralDetail, GeneralDetailFormData } from 'src/sections/general-detail/general-detail-type';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';

import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';

import {
  getGeneralDetails,
  createGeneralDetail,
  updateGeneralDetail,
  deleteGeneralDetail,
} from 'src/sections/general-detail/general-detail-service';

import { useAuth } from 'src/auth/auth-context';

import { generalMasterService } from './general-master-service';

import type { GeneralMasterRequest } from './general-master-type';

export function GeneralMasterForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { companyId: defaultCompanyId } = useAuth();
  const companyId = Number(defaultCompanyId || localStorage.getItem('companyId') || 1);

  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  // Main General Master fields
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [usedFor, setUsedFor] = useState('G');
  const [isActive, setIsActive] = useState(true);

  // General Details section state
  const [generalDetails, setGeneralDetails] = useState<GeneralDetail[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [editingDetail, setEditingDetail] = useState<GeneralDetail | null>(null);

  const [detailCode, setDetailCode] = useState('');
  const [detailName, setDetailName] = useState('');
  const [detailParentId, setDetailParentId] = useState(0);
  const [detailIsActive, setDetailIsActive] = useState(true);
  const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
  const [savingDetail, setSavingDetail] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({
    open: false,
    message: '',
    severity: 'error',
  });

  const fetchDetails = useCallback(async () => {
    if (!id) return;
    try {
      setLoadingDetails(true);
      const data = await getGeneralDetails(companyId, {
        generalId: Number(id),
        includeInactive: true,
      });
      setGeneralDetails(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load general details:', err);
    } finally {
      setLoadingDetails(false);
    }
  }, [id, companyId]);

  useEffect(() => {
    const loadData = async () => {
      try {
        if (id) {
          const currentId = Number(id);
          const item = await generalMasterService.getById(currentId);

          setCode(item.code || '');
          setName(item.name || '');
          setDescription(item.description || '');
          setUsedFor(item.usedFor || 'G');
          setIsActive(item.isActive ?? true);

          await fetchDetails();
        }
      } catch (error: any) {
        console.error(error);
        setSnackbar({
          open: true,
          message:
            error?.response?.data?.message ||
            'Failed to load General Master.',
          severity: 'error',
        });
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, [id, fetchDetails]);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = 'Name is required.';
    }

    if (!description.trim()) {
      newErrors.description = 'Description is required.';
    }

    if (usedFor !== 'G' && usedFor !== 'C') {
      newErrors.usedFor = 'Please select a valid Used For value.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }

    setSubmitting(true);

    const payload: GeneralMasterRequest = {
      code: code.trim(),
      name: name.trim(),
      description: description.trim(),
      parentId: 0,
      usedFor,
      isActive,
    };

    try {
      if (isEdit) {
        await generalMasterService.update(Number(id), payload);
        setSnackbar({
          open: true,
          message: 'General Master updated successfully.',
          severity: 'success',
        });
      } else {
        await generalMasterService.create(payload);
        setSnackbar({
          open: true,
          message: 'General Master created successfully.',
          severity: 'success',
        });
      }

      setTimeout(() => {
        navigate('/administration/general-master');
      }, 150);
    } catch (error: any) {
      console.error(error);
      setSnackbar({
        open: true,
        message:
          error?.response?.data?.message ||
          'Failed to save General Master.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // General Detail Modal Actions
  const handleOpenAddDetail = () => {
    setEditingDetail(null);
    setDetailCode('');
    setDetailName('');
    setDetailParentId(0);
    setDetailIsActive(true);
    setDetailErrors({});
    setDetailDialogOpen(true);
  };

  const handleOpenEditDetail = (detail: GeneralDetail) => {
    setEditingDetail(detail);
    setDetailCode(detail.code || '');
    setDetailName(detail.name || '');
    setDetailParentId(detail.parentId || 0);
    setDetailIsActive(detail.isActive ?? true);
    setDetailErrors({});
    setDetailDialogOpen(true);
  };

  const handleCloseDetailDialog = () => {
    if (savingDetail) return;
    setDetailDialogOpen(false);
    setEditingDetail(null);
    setDetailCode('');
    setDetailName('');
    setDetailParentId(0);
    setDetailIsActive(true);
    setDetailErrors({});
  };

  const handleSaveDetail = async () => {
    const errs: Record<string, string> = {};
    if (!detailCode.trim()) {
      errs.code = 'Code is required.';
    }
    if (!detailName.trim()) {
      errs.name = 'Name is required.';
    }
    if (Object.keys(errs).length > 0) {
      setDetailErrors(errs);
      return;
    }

    if (!id) return;
    setSavingDetail(true);

    try {
      const payload: GeneralDetailFormData = {
        generalId: Number(id),
        code: detailCode.trim(),
        name: detailName.trim(),
        parentId: Number(detailParentId) || 0,
        companyId,
        isActive: detailIsActive,
      };

      if (editingDetail && editingDetail.id) {
        await updateGeneralDetail(editingDetail.id, companyId, payload);
        setSnackbar({
          open: true,
          message: 'General Detail updated successfully.',
          severity: 'success',
        });
      } else {
        await createGeneralDetail(companyId, payload);
        setSnackbar({
          open: true,
          message: 'General Detail created successfully.',
          severity: 'success',
        });
      }

      handleCloseDetailDialog();
      await fetchDetails();
    } catch (err: any) {
      console.error('Failed to save General Detail:', err);
      const responseData = err?.response?.data;
      const message =
        responseData?.message ||
        responseData?.title ||
        responseData?.error ||
        (typeof responseData === 'string' ? responseData : null) ||
        err?.message ||
        'Failed to save General Detail.';
      setSnackbar({
        open: true,
        message,
        severity: 'error',
      });
    } finally {
      setSavingDetail(false);
    }
  };

  const handleToggleDetailActive = async (detail: GeneralDetail) => {
    if (!detail.id) return;
    try {
      await updateGeneralDetail(detail.id, companyId, {
        generalId: detail.generalId,
        code: detail.code,
        name: detail.name,
        parentId: detail.parentId,
        companyId: detail.companyId || companyId,
        isActive: !detail.isActive,
      });

      setGeneralDetails((prev) =>
        prev.map((item) =>
          item.id === detail.id ? { ...item, isActive: !item.isActive } : item
        )
      );

      setSnackbar({
        open: true,
        message: `General Detail ${!detail.isActive ? 'activated' : 'deactivated'} successfully.`,
        severity: 'success',
      });
    } catch (err: any) {
      console.error(err);
      setSnackbar({
        open: true,
        message: err?.response?.data?.message || 'Failed to update status.',
        severity: 'error',
      });
    }
  };

  const handleDeleteDetail = async (detail: GeneralDetail) => {
    if (!detail.id) return;
    const confirmed = window.confirm(
      `Are you sure you want to delete "${detail.name}"?`
    );
    if (!confirmed) return;

    try {
      await deleteGeneralDetail(detail.id, companyId);
      setSnackbar({
        open: true,
        message: 'General Detail deleted successfully.',
        severity: 'success',
      });
      await fetchDetails();
    } catch (err: any) {
      console.error(err);
      setSnackbar({
        open: true,
        message: err?.response?.data?.message || 'Failed to delete General Detail.',
        severity: 'error',
      });
    }
  };

  if (loading) {
    return (
      <DashboardContent>
        <Box
          sx={{
            py: 8,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <CircularProgress />
        </Box>
      </DashboardContent>
    );
  }

  return (
    <>
      <DashboardContent>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4">
              {isEdit ? 'Edit General Master' : 'Add General Master'}
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.5 }}
            >
              Create or update a master type and manage its associated general details.
            </Typography>
          </Box>

          <Card sx={{ p: 3 }}>
            <Grid container spacing={3}>
              {/* FIRST LINE: CODE + NAME + PARENT ID */}
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  label="Code (Optional)"
                  placeholder="Enter code"
                  value={code}
                  onChange={(event) => {
                    setCode(event.target.value);
                    if (errors.code) {
                      setErrors((previous) => ({
                        ...previous,
                        code: '',
                      }));
                    }
                  }}
                  error={Boolean(errors.code)}
                  helperText={errors.code}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  required
                  label="Name"
                  placeholder="Enter name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (errors.name) {
                      setErrors((previous) => ({
                        ...previous,
                        name: '',
                      }));
                    }
                  }}
                  error={Boolean(errors.name)}
                  helperText={errors.name}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  label="Parent ID"
                  value="0"
                  disabled
                />
              </Grid>

              {/* DESCRIPTION */}
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  required
                  multiline
                  minRows={3}
                  label="Description"
                  placeholder="Enter description"
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    if (errors.description) {
                      setErrors((previous) => ({
                        ...previous,
                        description: '',
                      }));
                    }
                  }}
                  error={Boolean(errors.description)}
                  helperText={errors.description}
                />
              </Grid>

              {/* USED FOR */}
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  select
                  label="Used For"
                  value={usedFor}
                  onChange={(event) => setUsedFor(event.target.value)}
                  error={Boolean(errors.usedFor)}
                  helperText={
                    errors.usedFor || 'G = Global, C = Company Specific'
                  }
                >
                  <MenuItem value="G">Global</MenuItem>
                  <MenuItem value="C">Company Specific</MenuItem>
                </TextField>
              </Grid>

              {/* ACTIVE */}
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={isActive}
                      onChange={(event) => setIsActive(event.target.checked)}
                    />
                  }
                  label={isActive ? 'Active' : 'Inactive'}
                />
              </Grid>
            </Grid>

            {/* GENERAL DETAILS SECTION */}
            {isEdit && (
              <>
                <Divider sx={{ my: 4 }} />

                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ mb: 2 }}
                >
                  <Box>
                    <Typography variant="h6">General Details</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Manage the general detail records belonging to this master.
                    </Typography>
                  </Box>

                  <Button
                    variant="contained"
                    startIcon={<Iconify icon="mingcute:add-line" />}
                    onClick={handleOpenAddDetail}
                  >
                    ADD NEW
                  </Button>
                </Stack>

                {loadingDetails ? (
                  <Box
                    sx={{
                      py: 4,
                      display: 'flex',
                      justifyContent: 'center',
                    }}
                  >
                    <CircularProgress size={32} />
                  </Box>
                ) : generalDetails.length === 0 ? (
                  <Box
                    sx={{
                      py: 4,
                      textAlign: 'center',
                      border: '1px dashed',
                      borderColor: 'divider',
                      borderRadius: 1,
                    }}
                  >
                    <Typography color="text.secondary">
                      No General Details found for this master.
                    </Typography>
                  </Box>
                ) : (
                  <Box sx={{ overflowX: 'auto' }}>
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>ID</TableCell>
                            <TableCell>General ID</TableCell>
                            <TableCell>Code</TableCell>
                            <TableCell>Name</TableCell>
                            <TableCell>Parent ID</TableCell>
                            <TableCell>Company ID</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell align="right">Actions</TableCell>
                          </TableRow>
                        </TableHead>

                        <TableBody>
                          {generalDetails.map((detail) => (
                            <TableRow key={detail.id} hover>
                              <TableCell>{detail.id}</TableCell>
                              <TableCell>{detail.generalId}</TableCell>
                              <TableCell>{detail.code || '-'}</TableCell>
                              <TableCell>
                                <Typography fontWeight={600}>
                                  {detail.name}
                                </Typography>
                              </TableCell>
                              <TableCell>{detail.parentId ?? 0}</TableCell>
                              <TableCell>{detail.companyId ?? companyId}</TableCell>
                              <TableCell>
                                <FormControlLabel
                                  sx={{ m: 0 }}
                                  control={
                                    <Switch
                                      size="small"
                                      checked={detail.isActive}
                                      onChange={() =>
                                        void handleToggleDetailActive(detail)
                                      }
                                    />
                                  }
                                  label={detail.isActive ? 'Active' : 'Inactive'}
                                />
                              </TableCell>
                              <TableCell align="right">
                                <IconButton
                                  onClick={() => handleOpenEditDetail(detail)}
                                >
                                  <Iconify icon="solar:pen-bold" />
                                </IconButton>

                                <IconButton
                                  color="error"
                                  onClick={() => void handleDeleteDetail(detail)}
                                >
                                  <Iconify icon="solar:trash-bin-trash-bold" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}
              </>
            )}

            {/* BUTTONS */}
            <Stack direction="row" spacing={2} sx={{ mt: 4 }}>
              <Button
                variant="contained"
                onClick={() => void handleSubmit()}
                disabled={submitting}
              >
                {submitting ? (
                  <CircularProgress size={22} color="inherit" />
                ) : isEdit ? (
                  'Update'
                ) : (
                  'Submit'
                )}
              </Button>

              <Button
                variant="outlined"
                color="inherit"
                onClick={() => navigate('/administration/general-master')}
                disabled={submitting}
              >
                Cancel
              </Button>
            </Stack>
          </Card>
        </Stack>
      </DashboardContent>

      {/* GENERAL DETAIL DIALOG */}
      <Dialog
        open={detailDialogOpen}
        onClose={handleCloseDetailDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {editingDetail ? 'Edit General Detail' : 'Add New General Detail'}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={3} sx={{ pt: 2 }}>
            <TextField
              fullWidth
              label="General ID"
              value={name ? `${name} (ID: ${id})` : `${id}`}
              disabled
            />

            <TextField
              fullWidth
              required
              label="Code"
              placeholder="Enter code"
              value={detailCode}
              onChange={(event) => {
                setDetailCode(event.target.value);
                if (detailErrors.code) {
                  setDetailErrors((prev) => ({
                    ...prev,
                    code: '',
                  }));
                }
              }}
              error={Boolean(detailErrors.code)}
              helperText={detailErrors.code}
            />

            <TextField
              fullWidth
              required
              label="Name"
              placeholder="Enter name"
              value={detailName}
              onChange={(event) => {
                setDetailName(event.target.value);
                if (detailErrors.name) {
                  setDetailErrors((prev) => ({
                    ...prev,
                    name: '',
                  }));
                }
              }}
              error={Boolean(detailErrors.name)}
              helperText={detailErrors.name}
            />

            <TextField
              fullWidth
              label="Parent ID"
              value={detailParentId}
              onChange={(event) =>
                setDetailParentId(Number(event.target.value) || 0)
              }
              type="number"
            />

            <FormControlLabel
              control={
                <Switch
                  checked={detailIsActive}
                  onChange={(event) => setDetailIsActive(event.target.checked)}
                />
              }
              label={detailIsActive ? 'Active' : 'Inactive'}
            />
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={handleCloseDetailDialog}
            color="inherit"
            disabled={savingDetail}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={() => void handleSaveDetail()}
            disabled={savingDetail}
          >
            {savingDetail ? (
              <CircularProgress size={22} color="inherit" />
            ) : editingDetail ? (
              'Update'
            ) : (
              'Save'
            )}
          </Button>
        </DialogActions>
      </Dialog>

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