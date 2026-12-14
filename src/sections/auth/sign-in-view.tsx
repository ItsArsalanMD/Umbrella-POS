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

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import FormControlLabel from '@mui/material/FormControlLabel';

import { useRouter } from 'src/routes/hooks';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

// ----------------------------------------------------------------------

const REMEMBER_ME_KEY = 'rememberMe';
const REMEMBERED_EMAIL_KEY = 'rememberedEmail';
const REMEMBERED_PASSWORD_KEY = 'rememberedPassword';

export function SignInView() {
  const router = useRouter();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load remembered login details when the page opens
  useEffect(() => {
    const savedRememberMe = localStorage.getItem(REMEMBER_ME_KEY) === 'true';

    if (savedRememberMe) {
      setRememberMe(true);
      setEmail(localStorage.getItem(REMEMBERED_EMAIL_KEY) || '');
      setPassword(localStorage.getItem(REMEMBERED_PASSWORD_KEY) || '');
    }
  }, []);

  const handleRememberMe = (checked: boolean) => {
    setRememberMe(checked);

    if (!checked) {
      localStorage.removeItem(REMEMBER_ME_KEY);
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      localStorage.removeItem(REMEMBERED_PASSWORD_KEY);
    }
  };

  const handleSignIn = useCallback(async () => {
    try {
      setError(null);

      // Save or remove remembered login details
      if (rememberMe) {
        localStorage.setItem(REMEMBER_ME_KEY, 'true');
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
        localStorage.setItem(REMEMBERED_PASSWORD_KEY, password);
      } else {
        localStorage.removeItem(REMEMBER_ME_KEY);
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        localStorage.removeItem(REMEMBERED_PASSWORD_KEY);
      }

      await login({ email, password });

      router.push('/dashboard');
    } catch (err: any) {
      const message =
        typeof err === 'string' ? err : err?.message || 'Failed to sign in';

      setError(message);
    }
  }, [email, login, password, rememberMe, router]);

  const renderForm = (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-end',
        flexDirection: 'column',
      }}
    >
      {error && (
        <Typography variant="body2" sx={{ color: 'error.main', mb: 2, width: 1 }}>
          {error}
        </Typography>
      )}

      <TextField
        fullWidth
        name="email"
        label="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        sx={{ mb: 3 }}
        slotProps={{
          inputLabel: { shrink: true },
        }}
      />

      <TextField
        fullWidth
        name="password"
        label="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        type={showPassword ? 'text' : 'password'}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  onClick={() => setShowPassword(!showPassword)}
                  edge="end"
                >
                  <Iconify
                    icon={
                      showPassword
                        ? 'solar:eye-bold'
                        : 'solar:eye-closed-bold'
                    }
                  />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
        sx={{ mb: 1 }}
      />

      <Box
      sx={{
        width: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        mb: 2,
      }}
      >
      <FormControlLabel
      control={
      <Checkbox
        checked={rememberMe}
        onChange={(e) => handleRememberMe(e.target.checked)}
        size="small"
      />
      }
      label="Remember me"
      sx={{
        m: 0,
        '& .MuiFormControlLabel-label': {
        fontSize: '0.875rem',
        },
      }}
      />
      
      <Link
        component="button"
        type="button"
        variant="body2"
        color="inherit"
        onClick={() => router.push('/forgot-password')}
        > 
          Forgot password?
      </Link>
      </Box>

      <Button
        fullWidth
        size="large"
        type="submit"
        color="inherit"
        variant="contained"
        onClick={handleSignIn}
      >
        Sign in
      </Button>
    </Box>
  );

  return (
    <>
      <Box
        sx={{
          gap: 1.5,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          mb: 5,
        }}
      >
        <Typography variant="h5">Sign in</Typography>

        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
          }}
        >
          Don’t have an account?
          <Link
            component="button"
            variant="subtitle2"
            sx={{ ml: 0.5 }}
            onClick={() => router.push('/sign-up')}
          >
            Get started
          </Link>
        </Typography>
      </Box>

      {renderForm}

      <Typography
        variant="caption"
        sx={{
          color: 'text.secondary',
          textAlign: 'center',
          mt: 4,
          display: 'block',
        }}
      >
        © 2026 Umbrella Intelligence Private Limited All Rights Reserved
      </Typography>
    </>
  );
}