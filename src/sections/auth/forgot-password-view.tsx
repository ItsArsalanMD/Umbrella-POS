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

import { useState, useCallback } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';

import { Iconify } from 'src/components/iconify';

import { authService } from 'src/auth/auth-service';

// ----------------------------------------------------------------------

type Step = 'verify-email' | 'reset-password' | 'success';

export function ForgotPasswordView() {
  const router = useRouter();

  // Step tracking
  const [step, setStep] = useState<Step>('verify-email');

  // Verify-email step state
  const [email, setEmail] = useState('');

  // Reset-password step state
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Shared state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Step 1: Verify Email ────────────────────────────────────────────

  const handleVerifyEmail = useCallback(async () => {
    setError(null);

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    try {
      setLoading(true);
      await authService.forgotPasswordVerifyEmail(trimmedEmail);
      setStep('reset-password');
    } catch (err: any) {
      const message =
        typeof err === 'string' ? err : err?.message || 'Email verification failed. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [email]);

  // ── Step 2: Reset Password ──────────────────────────────────────────

  const handleResetPassword = useCallback(async () => {
    setError(null);

    if (!newPassword.trim()) {
      setError('Please enter a new password.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await authService.forgotPasswordResetPassword({
        email: email.trim(),
        newPassword,
        confirmNewPassword,
      });
      setStep('success');
    } catch (err: any) {
      // Surface the actual backend validation message if available
      const backendMsg =
        err?.response?.data?.message ??
        err?.response?.data?.detail ??
        err?.response?.data?.error ??
        (typeof err?.response?.data === 'string' ? err.response.data : null);
      const message =
        backendMsg ??
        (typeof err === 'string' ? err : err?.message) ??
        'Password reset failed. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [email, newPassword, confirmNewPassword]);

  // ── Renders ─────────────────────────────────────────────────────────

  const renderVerifyEmailForm = (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <TextField
        fullWidth
        name="email"
        label="Email address"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (error) setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleVerifyEmail();
        }}
        disabled={loading}
        sx={{ mb: 3 }}
        slotProps={{
          inputLabel: { shrink: true },
        }}
      />

      <Button
        fullWidth
        size="large"
        type="submit"
        color="inherit"
        variant="contained"
        onClick={handleVerifyEmail}
        disabled={loading}
        startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
      >
        {loading ? 'Verifying...' : 'Verify Email'}
      </Button>

      <Link
        component="button"
        type="button"
        variant="body2"
        color="inherit"
        onClick={() => router.push('/sign-in')}
        sx={{ mt: 2, alignSelf: 'center' }}
      >
        Back to Sign in
      </Link>
    </Box>
  );

  const renderResetPasswordForm = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {error && (
        <Alert severity="error">
          {error}
        </Alert>
      )}

      <TextField
        fullWidth
        name="newPassword"
        label="New Password"
        value={newPassword}
        onChange={(e) => {
          setNewPassword(e.target.value);
          if (error) setError(null);
        }}
        type={showNewPassword ? 'text' : 'password'}
        disabled={loading}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  edge="end"
                >
                  <Iconify
                    icon={showNewPassword ? 'solar:eye-bold' : 'solar:eye-closed-bold'}
                  />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />

      <TextField
        fullWidth
        name="confirmPassword"
        label="Confirm Password"
        value={confirmNewPassword}
        onChange={(e) => {
          setConfirmNewPassword(e.target.value);
          if (error) setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleResetPassword();
        }}
        type={showConfirmPassword ? 'text' : 'password'}
        disabled={loading}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  edge="end"
                >
                  <Iconify
                    icon={showConfirmPassword ? 'solar:eye-bold' : 'solar:eye-closed-bold'}
                  />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />

      <Button
        fullWidth
        size="large"
        type="submit"
        color="inherit"
        variant="contained"
        onClick={handleResetPassword}
        disabled={loading}
        startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
      >
        {loading ? 'Resetting...' : 'Reset Password'}
      </Button>

      <Link
        component="button"
        type="button"
        variant="body2"
        color="inherit"
        onClick={() => {
          setStep('verify-email');
          setNewPassword('');
          setConfirmNewPassword('');
          setError(null);
        }}
        sx={{ alignSelf: 'center' }}
      >
        ← Change email
      </Link>
    </Box>
  );

  const renderSuccess = (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <Alert severity="success" sx={{ width: 1 }}>
        Your password has been reset successfully.
      </Alert>

      <Button
        fullWidth
        size="large"
        color="inherit"
        variant="contained"
        onClick={() => router.push('/sign-in')}
      >
        Back to Sign in
      </Button>
    </Box>
  );

  // ── Header copy per step ─────────────────────────────────────────────

  const headingMap: Record<Step, { title: string; subtitle: string }> = {
    'verify-email': {
      title: 'Forgot Password?',
      subtitle: 'Enter your registered email address to continue.',
    },
    'reset-password': {
      title: 'Reset Password',
      subtitle: `Set a new password for ${email || 'your account'}.`,
    },
    success: {
      title: 'Password Reset!',
      subtitle: 'You can now sign in with your new password.',
    },
  };

  const { title, subtitle } = headingMap[step];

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
        <Typography variant="h5">{title}</Typography>

        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
            textAlign: 'center',
          }}
        >
          {subtitle}
        </Typography>
      </Box>

      {step === 'verify-email' && renderVerifyEmailForm}
      {step === 'reset-password' && renderResetPasswordForm}
      {step === 'success' && renderSuccess}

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