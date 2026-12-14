import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';

import { DashboardContent } from 'src/layouts/dashboard';

import { SearchableAutocomplete } from 'src/components/common';

import { generalMasterService } from '../general-master/general-master-service';
import {
  createGeneralDetail,
  updateGeneralDetail,
  getGeneralDetailById,
} from './general-detail-service';

import type { GeneralDetailFormData } from './general-detail-type';

export function GeneralDetailFormView() {
  const navigate = useNavigate();
  const { id } = useParams();

  const isEdit = Boolean(id);

  const companyId = Number(localStorage.getItem('companyId') || 1);

  const [formData, setFormData] = useState<GeneralDetailFormData>({
    generalId: 0,
    code: '',
    name: '',
    parentId: 0,
    companyId,
    isActive: true,
  });

  const [generalMasters, setGeneralMasters] = useState<
    { id: number; name: string }[]
  >([]);

  const [loading, setLoading] = useState(false);
  const [loadingMasters, setLoadingMasters] = useState(false);

  useEffect(() => {
    const loadGeneralMasters = async () => {
      try {
        setLoadingMasters(true);

        const data = await generalMasterService.getAll({
          includeInactive: true,
        });

        setGeneralMasters(
          data.map((item) => ({
            id: Number(item.id),
            name: item.name,
          }))
        );
      } catch (error) {
        console.error('Failed to load General Master:', error);
      } finally {
        setLoadingMasters(false);
      }
    };

    loadGeneralMasters();
  }, []);

  useEffect(() => {
    if (!id) return;

    const loadDetail = async () => {
      try {
        setLoading(true);

        const data = await getGeneralDetailById(Number(id), companyId);

        setFormData({
          generalId: data.generalId,
          code: data.code,
          name: data.name,
          parentId: data.parentId,
          companyId: data.companyId,
          isActive: data.isActive,
        });
      } catch (error) {
        console.error('Failed to load General Detail:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDetail();
  }, [id, companyId]);

  const handleChange = (
    field: keyof GeneralDetailFormData,
    value: string | number | boolean
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async () => {
    if (!formData.generalId) {
      window.alert('Please select General ID');
      return;
    }

    if (!formData.code.trim()) {
      window.alert('Code is required');
      return;
    }

    if (!formData.name.trim()) {
      window.alert('Name is required');
      return;
    }

    try {
      setLoading(true);

      const payload: GeneralDetailFormData = {
        ...formData,
        companyId,
        generalId: Number(formData.generalId),
        parentId: 0,
      };

      console.log('General Detail payload:', payload);

      if (isEdit) {
        await updateGeneralDetail(Number(id), companyId, payload);
      } else {
        await createGeneralDetail(companyId, payload);
      }

      window.alert(
        isEdit
          ? 'General Detail updated successfully'
          : 'General Detail created successfully'
      );

      navigate('/administration/general-detail');
    }  catch (error: any) {
      console.error('Failed to save General Detail:', error);

      const responseData = error?.response?.data;

      const message =
        responseData?.message ||
        responseData?.title ||
        responseData?.error ||
        (typeof responseData === 'string' ? responseData : null) ||
        error?.message ||
        'Failed to save General Detail';

      window.alert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardContent>
      <Box sx={{ mb: 5 }}>
        <Typography variant="h4">
          {isEdit ? 'Edit General Detail' : 'New General Detail'}
        </Typography>
      </Box>

      <Card sx={{ p: 3 }}>
        <Stack spacing={3}>
          {/* GENERAL ID - FROM GENERAL MASTER LISTING API */}
          <SearchableAutocomplete
            fullWidth
            label="General ID"
            placeholder="Search and select General Master..."
            options={generalMasters}
            value={formData.generalId || ''}
            onChange={(val) => handleChange('generalId', Number(val || 0))}
            getOptionLabel={(item) => item.name}
            getOptionValue={(item) => item.id}
            loading={loadingMasters}
            disabled={loadingMasters || loading}
          />

          <TextField
            label="Code"
            fullWidth
            value={formData.code}
            onChange={(event) => handleChange('code', event.target.value)}
            disabled={loading}
          />

          <TextField
            label="Name"
            fullWidth
            value={formData.name}
            onChange={(event) => handleChange('name', event.target.value)}
            disabled={loading}
          />

          <TextField 
            label="Parent ID"
            fullWidth
            value="0"
            disabled
          />

          <FormControlLabel
            control={
              <Switch
                checked={formData.isActive}
                onChange={(event) =>
                  handleChange('isActive', event.target.checked)
                }
                disabled={loading}
              />
            }
            label="Active"
          />

          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button
              variant="outlined"
              onClick={() => navigate('/administration/general-detail')}
              disabled={loading}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Saving...' : isEdit ? 'Update' : 'Save'}
            </Button>
          </Stack>
        </Stack>
      </Card>
    </DashboardContent>
  );
}