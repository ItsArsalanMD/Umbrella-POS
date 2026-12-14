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
import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Menu from '@mui/material/Menu';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import Skeleton from '@mui/material/Skeleton';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';
import TablePagination from '@mui/material/TablePagination';

import { getAppImageUrl } from 'src/services/uploadService';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

import type { CategoryItem } from './category-types';

interface CategoryTableProps {
  categories: CategoryItem[];
  loading: boolean;
  onEdit: (category: CategoryItem) => void;
  onDelete: (category: CategoryItem) => void;
  onRefresh: () => void;
}

export function CategoryTable({
  categories,
  loading,
  onEdit,
  onDelete,
  onRefresh,
}: CategoryTableProps) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [activeCategory, setActiveCategory] = useState<CategoryItem | null>(null);

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>, category: CategoryItem) => {
    setAnchorEl(event.currentTarget);
    setActiveCategory(category);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  const filteredCategories = useMemo(
    () =>
      categories.filter((cat) =>
        cat.categoryName.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    [categories, searchQuery]
  );

  const paginatedCategories = useMemo(
    () => filteredCategories.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredCategories, page, rowsPerPage]
  );

  return (
    <Card>
      <Box
        sx={{
          p: { xs: 2, sm: 2.5 },
          pb: 1.5,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Typography variant="h6">Category List</Typography>
        <Stack
          direction={{ xs: 'row', sm: 'row' }}
          spacing={1.5}
          alignItems="center"
          sx={{ width: { xs: '100%', sm: 'auto' } }}
        >
          <TextField
            size="small"
            placeholder="Search Category..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
            sx={{ flex: 1, minWidth: { sm: 220 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="solar:magnifer-linear" width={18} />
                </InputAdornment>
              ),
            }}
          />
          <Button
            variant="outlined"
            color="primary"
            size="small"
            startIcon={<Iconify icon="solar:refresh-bold" />}
            onClick={onRefresh}
            sx={{ minHeight: 40, px: 2, whiteSpace: 'nowrap' }}
          >
            Refresh
          </Button>
        </Stack>
      </Box>

      <Scrollbar>
        <TableContainer sx={{ overflow: 'unset', minWidth: 700 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Image</TableCell>
                <TableCell>Category ID</TableCell>
                <TableCell>Category Name</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created By</TableCell>
                <TableCell>Created Date</TableCell>
                <TableCell>Modified By</TableCell>
                <TableCell>Modified Date</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow key={idx}>
                    {Array.from({ length: 9 }).map((__, colIdx) => (
                      <TableCell key={colIdx}>
                        <Skeleton variant="text" height={28} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : paginatedCategories.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <Box sx={{ textAlign: 'center' }}>
                      <Iconify
                        icon="solar:box-minimalistic-bold-duotone"
                        width={48}
                        sx={{ color: 'text.disabled', mb: 1 }}
                      />
                      <Typography variant="subtitle1" color="text.secondary">
                        No Categories Found
                      </Typography>
                      <Typography variant="body2" color="text.disabled">
                        No category matches your search or none have been added yet.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedCategories.map((row) => (
                  <TableRow key={row.categoryId} hover>
                    <TableCell>
                      <Avatar
                        src={getAppImageUrl(row.imageUrl)}
                        variant="rounded"
                        sx={{ width: 36, height: 36, bgcolor: 'background.neutral' }}
                      >
                        <Iconify icon="solar:folder-bold-duotone" width={20} />
                      </Avatar>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2">#{row.categoryId}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">
                        {row.categoryName}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Label color={row.isActive ? 'success' : 'error'}>
                        {row.isActive ? 'Active' : 'Inactive'}
                      </Label>
                    </TableCell>
                    <TableCell>{row.createdBy || '-'}</TableCell>
                    <TableCell>{row.createdOn || '-'}</TableCell>
                    <TableCell>{row.modifiedBy || '-'}</TableCell>
                    <TableCell>{row.modifiedOn || '-'}</TableCell>
                    <TableCell align="right">
                      <IconButton onClick={(e) => handleOpenMenu(e, row)}>
                        <Iconify icon="eva:more-vertical-fill" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Scrollbar>

      <TablePagination
        component="div"
        count={filteredCategories.length}
        page={page}
        rowsPerPage={rowsPerPage}
        onPageChange={(_, newPage) => setPage(newPage)}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(parseInt(e.target.value, 10));
          setPage(0);
        }}
        rowsPerPageOptions={[5, 10, 25]}
      />

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleCloseMenu}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => {
            if (activeCategory) onEdit(activeCategory);
            handleCloseMenu();
          }}
        >
          <Iconify icon="solar:pen-bold" sx={{ mr: 1 }} /> Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (activeCategory) onDelete(activeCategory);
            handleCloseMenu();
          }}
          sx={{ color: 'error.main' }}
        >
          <Iconify icon="solar:trash-bin-trash-bold" sx={{ mr: 1 }} /> Delete
        </MenuItem>
      </Menu>
    </Card>
  );
}
