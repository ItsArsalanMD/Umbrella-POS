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
import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Radio from '@mui/material/Radio';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import Slider from '@mui/material/Slider';
import Switch from '@mui/material/Switch';
import MenuItem from '@mui/material/MenuItem';
import Checkbox from '@mui/material/Checkbox';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';
import InputLabel from '@mui/material/InputLabel';
import RadioGroup from '@mui/material/RadioGroup';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';

import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

export function ComponentsView() {
  const [select, setSelect] = useState('');

  return (
    <DashboardContent>
      <Typography variant="h4" sx={{ mb: { xs: 3, md: 5 } }}>
        Components Showcase
      </Typography>

      <Grid container spacing={3}>
        {/* Custom Template Components */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardHeader
              title="Custom Template Components"
              subheader="Components unique to this template"
            />
            <Stack spacing={3} sx={{ p: 3 }}>
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Labels
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Label color="default">Default</Label>
                  <Label color="primary">Primary</Label>
                  <Label color="secondary">Secondary</Label>
                  <Label color="info">Info</Label>
                  <Label color="success">Success</Label>
                  <Label color="warning">Warning</Label>
                  <Label color="error">Error</Label>
                </Stack>
                <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                  <Label variant="soft" color="primary">
                    Soft
                  </Label>
                  <Label variant="soft" color="info">
                    Soft Info
                  </Label>
                  <Label variant="inverted" color="primary">
                    Inverted
                  </Label>
                </Stack>
              </Box>

              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Icons (Iconify)
                </Typography>
                <Stack direction="row" spacing={2}>
                  <Iconify icon="solar:phone-bold-duotone" width={32} />
                  <Iconify icon="solar:bell-bing-bold-duotone" width={32} color="error.main" />
                  <Iconify
                    icon="solar:chat-round-dots-bold-duotone"
                    width={32}
                    color="primary.main"
                  />
                  <Iconify icon="solar:heart-bold-duotone" width={32} color="secondary.main" />
                </Stack>
              </Box>
            </Stack>
          </Card>
        </Grid>

        {/* Buttons */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardHeader title="Buttons" />
            <Stack spacing={2} sx={{ p: 3 }}>
              <Stack direction="row" spacing={1}>
                <Button variant="contained">Contained</Button>
                <Button variant="outlined">Outlined</Button>
                <Button variant="text">Text</Button>
              </Stack>
              <Stack direction="row" spacing={1}>
                <Button variant="contained" color="secondary">
                  Secondary
                </Button>
                <Button variant="contained" color="success">
                  Success
                </Button>
                <Button variant="contained" color="warning">
                  Warning
                </Button>
                <Button variant="contained" color="error">
                  Error
                </Button>
              </Stack>
            </Stack>
          </Card>
        </Grid>

        {/* Form Inputs */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardHeader title="Form Inputs" />
            <Stack spacing={3} sx={{ p: 3 }}>
              <TextField fullWidth label="Text Field" placeholder="Enter text..." />
              <FormControl fullWidth>
                <InputLabel>Select</InputLabel>
                <Select value={select} label="Select" onChange={(e) => setSelect(e.target.value)}>
                  <MenuItem value={10}>Ten</MenuItem>
                  <MenuItem value={20}>Twenty</MenuItem>
                  <MenuItem value={30}>Thirty</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Card>
        </Grid>

        {/* Selection Controls */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardHeader title="Selection Controls" />
            <Stack spacing={2} sx={{ p: 3 }}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <FormControlLabel control={<Checkbox defaultChecked />} label="Checkbox" />
                <FormControlLabel control={<Switch defaultChecked />} label="Switch" />
              </Stack>
              <RadioGroup row defaultValue="female">
                <FormControlLabel value="female" control={<Radio />} label="Female" />
                <FormControlLabel value="male" control={<Radio />} label="Male" />
                <FormControlLabel value="other" control={<Radio />} label="Other" />
              </RadioGroup>
            </Stack>
          </Card>
        </Grid>

        {/* Others */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardHeader title="Others" />
            <Stack spacing={3} sx={{ p: 3 }}>
              <Box>
                <Typography variant="overline" display="block" gutterBottom>
                  Slider
                </Typography>
                <Slider defaultValue={30} valueLabelDisplay="auto" />
              </Box>
              <Box>
                <Typography variant="overline" display="block" gutterBottom>
                  Typography
                </Typography>
                <Typography variant="h6">Heading 6</Typography>
                <Typography variant="body2" color="text.secondary">
                  Body 2: Lorem ipsum dolor sit amet, consectetur adipiscing elit.
                </Typography>
              </Box>
            </Stack>
          </Card>
        </Grid>
      </Grid>
    </DashboardContent>
  );
}
