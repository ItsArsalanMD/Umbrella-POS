import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import TableContainer from '@mui/material/TableContainer';

import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';

import {
  getGeneralDetails,
  updateGeneralDetail,
  deleteGeneralDetail,
} from './general-detail-service';

import type { GeneralDetail } from './general-detail-type';

export function GeneralDetailListView() {
  const navigate = useNavigate();

  const [details, setDetails] = useState<GeneralDetail[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Temporary company ID source.
  // We will connect this to your actual logged-in company later.
  const companyId = Number(localStorage.getItem('companyId') || 1);

const fetchDetails = async () => {
  try {
    setLoading(true);

    const data = await getGeneralDetails(companyId, {
      includeInactive: true,
      search: search || undefined,
    });

    setDetails(data);
  } catch (error) {
    console.error('Failed to fetch general details:', error);
  } finally {
    setLoading(false);
  }
};

    useEffect(() => {
        fetchDetails();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this General Detail?'
    );

    if (!confirmed) return;

    try {
      await deleteGeneralDetail(id, companyId);
      await fetchDetails();
    } catch (error) {
      console.error('Failed to delete General Detail:', error);
    }
  };

  const handleToggle = async (item: GeneralDetail) => {
    if (!item.id) return;

    try {
      await updateGeneralDetail(item.id, companyId, {
        generalId: item.generalId,
        code: item.code,
        name: item.name,
        parentId: item.parentId,
        companyId,
        isActive: !item.isActive,
      });

      await fetchDetails();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  return (
    <DashboardContent>
      <Box
        sx={{
          mb: 5,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Typography variant="h4" sx={{ flexGrow: 1 }}>
          General Details
        </Typography>

        <Button
          variant="contained"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={() => navigate('/administration/general-detail/add')}
        >
          New General Detail
        </Button>
      </Box>

      <Card>
        <Box sx={{ p: 2 }}>
          <TextField
            fullWidth
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by code or name..."
          />
        </Box>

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
              {details.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.id}</TableCell>
                  <TableCell>{item.generalId}</TableCell>
                  <TableCell>{item.code}</TableCell>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>{item.parentId}</TableCell>
                  <TableCell>{item.companyId}</TableCell>

                  <TableCell>
                    <Switch
                      checked={item.isActive}
                      onChange={() => handleToggle(item)}
                    />
                  </TableCell>

                  <TableCell align="right">
                    <Stack
                      direction="row"
                      spacing={0.5}
                      justifyContent="flex-end"
                    >
                      <Tooltip title="Edit">
                        <IconButton
                          onClick={() =>
                            navigate(
                              `/administration/general-detail/edit/${item.id}`
                            )
                          }
                        >
                          <Iconify icon="solar:pen-bold" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Delete">
                        <IconButton
                          color="error"
                          onClick={() => handleDelete(item.id!)}
                        >
                          <Iconify icon="solar:trash-bin-trash-bold" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}

              {!loading && details.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    No General Details found
                  </TableCell>
                </TableRow>
              )}

              {loading && (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    Loading...
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </DashboardContent>
  );
}