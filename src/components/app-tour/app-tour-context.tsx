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

import { useLocation, useNavigate } from 'react-router-dom';
import {
  useMemo,
  useState,
  useEffect,
  useContext,
  useCallback,
  createContext,
} from 'react';

import { useAuth } from 'src/auth/auth-context';

import { AppTourOverlay } from './app-tour-overlay';
import { type TourStep, APP_TOUR_STEPS } from './tour-steps';

// ----------------------------------------------------------------------

const TOUR_STORAGE_KEY = 'umbrella_pos_tour_seen_v1';
const PUBLIC_PATHS = ['/sign-in', '/sign-up', '/forgot-password', '/404'];

export type AppTourContextValue = {
  isOpen: boolean;
  showWelcomePrompt: boolean;
  steps: TourStep[];
  currentStepIndex: number;
  currentStep: TourStep | null;
  startTour: () => void;
  closeTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
  dismissWelcome: () => void;
};

const AppTourContext = createContext<AppTourContextValue | undefined>(undefined);

export function AppTourProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isSuperAdmin, hasPermission, hasAnyPermission } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [showWelcomePrompt, setShowWelcomePrompt] = useState(false);

  const steps = useMemo(
    () =>
      APP_TOUR_STEPS.filter((step) => {
        if (!step.permission || isSuperAdmin) return true;
        if (Array.isArray(step.permission)) {
          return hasAnyPermission(step.permission);
        }
        return hasPermission(step.permission);
      }),
    [isSuperAdmin, hasPermission, hasAnyPermission]
  );

  const markTourSeen = useCallback(() => {
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    } catch {
      // ignore storage errors
    }
  }, []);

  // Show first-time welcome prompt once when authenticated on app routes
  useEffect(() => {
    const isPublic = PUBLIC_PATHS.some((p) => location.pathname.startsWith(p));
    if (!isAuthenticated || isPublic) {
      setShowWelcomePrompt(false);
      return undefined;
    }

    try {
      const seen = localStorage.getItem(TOUR_STORAGE_KEY);
      if (seen !== 'true') {
        const timer = window.setTimeout(() => {
          setShowWelcomePrompt(true);
        }, 700);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }

    return undefined;
  }, [isAuthenticated, location.pathname]);

  const currentStep = useMemo(
    () => (isOpen && steps.length > 0 ? steps[currentStepIndex] ?? null : null),
    [isOpen, steps, currentStepIndex]
  );

  // Navigate to the step's route if needed
  useEffect(() => {
    if (!isOpen || !currentStep?.route) return;
    if (location.pathname !== currentStep.route) {
      navigate(currentStep.route);
    }
  }, [isOpen, currentStep, location.pathname, navigate]);

  const startTour = useCallback(() => {
    setShowWelcomePrompt(false);
    markTourSeen();
    setCurrentStepIndex(0);
    setIsOpen(true);
  }, [markTourSeen]);

  const closeTour = useCallback(() => {
    setIsOpen(false);
    setShowWelcomePrompt(false);
    markTourSeen();
  }, [markTourSeen]);

  const dismissWelcome = useCallback(() => {
    setShowWelcomePrompt(false);
    markTourSeen();
  }, [markTourSeen]);

  const nextStep = useCallback(() => {
    if (currentStepIndex >= steps.length - 1) {
      closeTour();
      return;
    }
    setCurrentStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
  }, [currentStepIndex, steps.length, closeTour]);

  const prevStep = useCallback(() => {
    setCurrentStepIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  const goToStep = useCallback(
    (index: number) => {
      if (index >= 0 && index < steps.length) {
        setCurrentStepIndex(index);
      }
    },
    [steps.length]
  );

  // Keyboard navigation while tour is open
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      const isEditable =
        tagName === 'input' || tagName === 'textarea' || Boolean(target?.isContentEditable);

      if (event.key === 'Escape') {
        event.preventDefault();
        closeTour();
        return;
      }

      if (isEditable) return;

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        nextStep();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        prevStep();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeTour, nextStep, prevStep]);

  const value = useMemo<AppTourContextValue>(
    () => ({
      isOpen,
      showWelcomePrompt,
      steps,
      currentStepIndex,
      currentStep,
      startTour,
      closeTour,
      nextStep,
      prevStep,
      goToStep,
      dismissWelcome,
    }),
    [
      isOpen,
      showWelcomePrompt,
      steps,
      currentStepIndex,
      currentStep,
      startTour,
      closeTour,
      nextStep,
      prevStep,
      goToStep,
      dismissWelcome,
    ]
  );

  return (
    <AppTourContext.Provider value={value}>
      {children}
      <AppTourOverlay />
    </AppTourContext.Provider>
  );
}

export function useAppTour(): AppTourContextValue {
  const ctx = useContext(AppTourContext);
  if (!ctx) {
    throw new Error('useAppTour must be used within an AppTourProvider');
  }
  return ctx;
}
