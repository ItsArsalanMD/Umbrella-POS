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
 * Date: 2026-12-14
 */

import { useRef, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Portal from '@mui/material/Portal';
import { useTheme } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';
import LinearProgress from '@mui/material/LinearProgress';

import { Iconify } from 'src/components/iconify';

import { useAppTour } from './app-tour-context';

import type { TourPlacement } from './tour-steps';

// ----------------------------------------------------------------------

type RectBox = {
  top: number;
  left: number;
  width: number;
  height: number;
};

const SPOTLIGHT_PADDING = 8;
const CARD_GAP = 16;
const VIEWPORT_MARGIN = 16;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(val, max));
}

function computePopoverPosition(
  rect: RectBox | null,
  placement: TourPlacement,
  cardWidth: number,
  cardHeight: number
): { top: number; left: number; isCentered: boolean } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  if (!rect || placement === 'center' || vw < 600) {
    return {
      top: Math.max(VIEWPORT_MARGIN, (vh - cardHeight) / 2),
      left: Math.max(VIEWPORT_MARGIN, (vw - cardWidth) / 2),
      isCentered: true,
    };
  }

  const paddedTop = rect.top - SPOTLIGHT_PADDING;
  const paddedLeft = rect.left - SPOTLIGHT_PADDING;
  const paddedRight = rect.left + rect.width + SPOTLIGHT_PADDING;
  const paddedBottom = rect.top + rect.height + SPOTLIGHT_PADDING;

  const spaceBelow = vh - paddedBottom;
  const spaceAbove = paddedTop;
  const spaceRight = vw - paddedRight;
  const spaceLeft = paddedLeft;

  let resolved: TourPlacement = placement;

  if (placement === 'bottom' && spaceBelow < cardHeight + CARD_GAP && spaceAbove > spaceBelow) {
    resolved = 'top';
  } else if (placement === 'top' && spaceAbove < cardHeight + CARD_GAP && spaceBelow > spaceAbove) {
    resolved = 'bottom';
  } else if (placement === 'right' && spaceRight < cardWidth + CARD_GAP) {
    resolved = spaceLeft >= cardWidth + CARD_GAP ? 'left' : 'bottom';
  } else if (placement === 'left' && spaceLeft < cardWidth + CARD_GAP) {
    resolved = spaceRight >= cardWidth + CARD_GAP ? 'right' : 'bottom';
  }

  let top = 0;
  let left = 0;

  switch (resolved) {
    case 'right':
      left = paddedRight + CARD_GAP;
      top = rect.top + rect.height / 2 - cardHeight / 2;
      break;
    case 'left':
      left = paddedLeft - cardWidth - CARD_GAP;
      top = rect.top + rect.height / 2 - cardHeight / 2;
      break;
    case 'top':
      top = paddedTop - cardHeight - CARD_GAP;
      left = rect.left + rect.width / 2 - cardWidth / 2;
      break;
    case 'bottom':
    default:
      top = paddedBottom + CARD_GAP;
      left = rect.left + rect.width / 2 - cardWidth / 2;
      break;
  }

  return {
    top: clamp(top, VIEWPORT_MARGIN, Math.max(VIEWPORT_MARGIN, vh - cardHeight - VIEWPORT_MARGIN)),
    left: clamp(left, VIEWPORT_MARGIN, Math.max(VIEWPORT_MARGIN, vw - cardWidth - VIEWPORT_MARGIN)),
    isCentered: false,
  };
}

// ----------------------------------------------------------------------

export function AppTourOverlay() {
  const theme = useTheme();
  const {
    isOpen,
    showWelcomePrompt,
    steps,
    currentStepIndex,
    currentStep,
    startTour,
    closeTour,
    nextStep,
    prevStep,
    dismissWelcome,
  } = useAppTour();

  const cardRef = useRef<HTMLDivElement | null>(null);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [cardSize, setCardSize] = useState({ width: 400, height: 300 });

  const findVisibleTarget = useCallback((): HTMLElement | null => {
    if (!isOpen || !currentStep || currentStep.placement === 'center') {
      return null;
    }

    const selectors = [currentStep.target, currentStep.fallbackTarget].filter(Boolean) as string[];
    for (const selector of selectors) {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return el;
        }
      }
    }
    return null;
  }, [isOpen, currentStep]);

  const measureTarget = useCallback(() => {
    const el = findVisibleTarget();
    if (!el) {
      setTargetRect(null);
      return false;
    }

    const rect = el.getBoundingClientRect();
    setTargetRect({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
    return true;
  }, [findVisibleTarget]);

  // Immediately clear stale spotlight & watch DOM for lazy-loaded route targets
  useEffect(() => {
    setTargetRect(null);

    if (!isOpen || !currentStep) {
      return undefined;
    }

    if ((!currentStep.target && !currentStep.fallbackTarget) || currentStep.placement === 'center') {
      return undefined;
    }

    let scrolled = false;
    let settleTimer: number | undefined;

    const tryFind = () => {
      const el = findVisibleTarget();
      if (!el) return false;

      if (!scrolled) {
        scrolled = true;
        const rect = el.getBoundingClientRect();
        const outOfView = rect.top < 0 || rect.bottom > window.innerHeight;
        if (outOfView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
        settleTimer = window.setTimeout(measureTarget, 480);
      }

      measureTarget();
      return true;
    };

    if (tryFind()) {
      return () => {
        if (settleTimer) window.clearTimeout(settleTimer);
      };
    }

    let attempts = 0;
    const maxAttempts = 40;

    const observer = new MutationObserver(() => {
      if (tryFind()) {
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const interval = window.setInterval(() => {
      attempts += 1;
      if (tryFind() || attempts >= maxAttempts) {
        window.clearInterval(interval);
        observer.disconnect();
      }
    }, 100);

    return () => {
      observer.disconnect();
      window.clearInterval(interval);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, [isOpen, currentStep, findVisibleTarget, measureTarget]);

  // Keep spotlight aligned on resize / scroll
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleReposition = () => {
      measureTarget();
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, measureTarget]);

  // Measure rendered popover card for accurate viewport clamping
  useEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.width - rect.width) > 2 || Math.abs(prev.height - rect.height) > 2
          ? { width: rect.width, height: rect.height }
          : prev
      );
    }
  }, [isOpen, currentStepIndex, currentStep]);

  // First-time Welcome Prompt
  if (showWelcomePrompt && !isOpen) {
    return (
      <Dialog
        open
        onClose={dismissWelcome}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2.5,
            p: 1,
            boxShadow: theme.vars.customShadows.z24,
          },
        }}
      >
        <DialogContent sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: 'primary.lighter',
                  color: 'primary.main',
                }}
              >
                <Iconify icon="solar:compass-bold-duotone" width={28} />
              </Box>
              <IconButton size="small" onClick={dismissWelcome} aria-label="Dismiss tour prompt">
                <Iconify icon="mingcute:close-line" width={20} />
              </IconButton>
            </Stack>

            <Box>
              <Typography variant="h5" fontWeight={800} gutterBottom>
                Welcome to Umbrella POS
              </Typography>
              <Typography variant="body2" color="text.secondary">
                New here? Take a quick 1-minute interactive tour to see how the POS Register,
                Inventory, Purchases, and Reports work together.
              </Typography>
            </Box>

            <Stack
              spacing={1}
              sx={{
                p: 1.75,
                borderRadius: 1.5,
                bgcolor: 'background.neutral',
              }}
            >
              {[
                'Fast multi-tab POS billing & barcode shortcuts',
                'Live stock tracking, alerts & supplier purchases',
                'Real-time sales, VAT/tax & shift reports',
              ].map((item) => (
                <Stack key={item} direction="row" spacing={1} alignItems="center">
                  <Iconify
                    icon="solar:check-circle-bold"
                    width={18}
                    sx={{ color: 'success.main', flexShrink: 0 }}
                  />
                  <Typography variant="caption" fontWeight={600} color="text.primary">
                    {item}
                  </Typography>
                </Stack>
              ))}
            </Stack>

            <Stack direction="row" spacing={1.5} justifyContent="flex-end">
              <Button variant="text" color="inherit" onClick={dismissWelcome}>
                Maybe Later
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={startTour}
                startIcon={<Iconify icon="solar:play-bold" width={16} />}
              >
                Start Guided Tour
              </Button>
            </Stack>
          </Stack>
        </DialogContent>
      </Dialog>
    );
  }

  if (!isOpen || !currentStep) {
    return null;
  }

  const totalSteps = steps.length;
  const progress = ((currentStepIndex + 1) / Math.max(totalSteps, 1)) * 100;
  const isFirst = currentStepIndex === 0;
  const isLast = currentStepIndex === totalSteps - 1;

  const { top, left } = computePopoverPosition(
    targetRect,
    currentStep.placement || 'bottom',
    cardSize.width,
    cardSize.height
  );

  const maskId = 'umbrella-pos-tour-spotlight-mask';

  return (
    <Portal>
      {/* Backdrop + Spotlight Cutout */}
      <Box
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 1400,
          pointerEvents: 'auto',
        }}
      >
        <Box
          component="svg"
          sx={{
            position: 'fixed',
            inset: 0,
            width: '100vw',
            height: '100vh',
            display: 'block',
          }}
        >
          <defs>
            <mask id={maskId}>
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {targetRect && (
                <rect
                  x={Math.max(0, targetRect.left - SPOTLIGHT_PADDING)}
                  y={Math.max(0, targetRect.top - SPOTLIGHT_PADDING)}
                  width={targetRect.width + SPOTLIGHT_PADDING * 2}
                  height={targetRect.height + SPOTLIGHT_PADDING * 2}
                  rx={12}
                  ry={12}
                  fill="black"
                  style={{
                    transition: 'all 260ms cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                />
              )}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(20, 26, 33, 0.72)"
            mask={`url(#${maskId})`}
          />
        </Box>

        {/* Highlight Ring around Spotlight Target */}
        {targetRect && (
          <Box
            sx={{
              position: 'fixed',
              top: Math.max(0, targetRect.top - SPOTLIGHT_PADDING),
              left: Math.max(0, targetRect.left - SPOTLIGHT_PADDING),
              width: targetRect.width + SPOTLIGHT_PADDING * 2,
              height: targetRect.height + SPOTLIGHT_PADDING * 2,
              borderRadius: '12px',
              border: `2px solid ${theme.palette.primary.main}`,
              boxShadow: `0 0 0 4px rgba(24, 119, 242, 0.22)`,
              pointerEvents: 'none',
              transition: 'all 260ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />
        )}

        {/* Tour Step Popover Card */}
        <Paper
          ref={cardRef}
          elevation={0}
          role="dialog"
          aria-modal="true"
          aria-labelledby="app-tour-step-title"
          sx={{
            position: 'fixed',
            top,
            left,
            width: { xs: 'calc(100vw - 32px)', sm: 400 },
            maxWidth: 'calc(100vw - 32px)',
            borderRadius: 2,
            overflow: 'hidden',
            bgcolor: 'background.paper',
            border: `1px solid ${theme.vars.palette.divider}`,
            boxShadow: theme.vars.customShadows.z24,
            transition: 'top 260ms cubic-bezier(0.4, 0, 0.2, 1), left 260ms cubic-bezier(0.4, 0, 0.2, 1)',
            zIndex: 1401,
          }}
        >
          <LinearProgress
            variant="determinate"
            value={progress}
            sx={{
              height: 4,
              bgcolor: 'background.neutral',
              '& .MuiLinearProgress-bar': {
                bgcolor: 'primary.main',
              },
            }}
          />

          <Box sx={{ p: 2.5 }}>
            {/* Top Meta Row */}
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  size="small"
                  label={currentStep.category}
                  sx={{
                    height: 22,
                    fontSize: 11,
                    fontWeight: 700,
                    bgcolor: 'primary.lighter',
                    color: 'primary.dark',
                  }}
                />
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Step {currentStepIndex + 1} of {totalSteps}
                </Typography>
              </Stack>

              <IconButton size="small" onClick={closeTour} aria-label="Close guided tour">
                <Iconify icon="mingcute:close-line" width={18} />
              </IconButton>
            </Stack>

            {/* Title & Description */}
            <Typography id="app-tour-step-title" variant="h6" fontWeight={800} sx={{ mb: 0.75 }}>
              {currentStep.title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
              {currentStep.description}
            </Typography>

            {/* Highlights */}
            {currentStep.highlights && currentStep.highlights.length > 0 && (
              <Stack
                spacing={0.75}
                sx={{
                  mt: 1.75,
                  p: 1.5,
                  borderRadius: 1.5,
                  bgcolor: 'background.neutral',
                }}
              >
                {currentStep.highlights.map((tip) => (
                  <Stack key={tip} direction="row" spacing={1} alignItems="flex-start">
                    <Iconify
                      icon="solar:check-circle-bold"
                      width={16}
                      sx={{ color: 'primary.main', mt: 0.25, flexShrink: 0 }}
                    />
                    <Typography variant="caption" color="text.primary" sx={{ lineHeight: 1.45 }}>
                      {tip}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            )}

            {/* Footer Controls */}
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ mt: 2.25, pt: 1.5, borderTop: `1px dashed ${theme.vars.palette.divider}` }}
            >
              <Button
                size="small"
                variant="text"
                color="inherit"
                onClick={closeTour}
                sx={{ color: 'text.secondary', fontWeight: 600 }}
              >
                Skip Tour
              </Button>

              <Stack direction="row" spacing={1}>
                {!isFirst && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="inherit"
                    onClick={prevStep}
                    startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={14} />}
                  >
                    Back
                  </Button>
                )}
                <Button
                  size="small"
                  variant="contained"
                  color="primary"
                  onClick={nextStep}
                  endIcon={
                    !isLast ? (
                      <Iconify icon="eva:arrow-ios-forward-fill" width={14} />
                    ) : (
                      <Iconify icon="solar:check-read-bold" width={16} />
                    )
                  }
                >
                  {isLast ? 'Finish' : 'Next'}
                </Button>
              </Stack>
            </Stack>

            <Typography
              variant="caption"
              color="text.disabled"
              sx={{ display: { xs: 'none', sm: 'block' }, mt: 1, textAlign: 'right', fontSize: 10.5 }}
            >
              Use ← → keys to navigate · Esc to exit
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Portal>
  );
}
