import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Linking,
  Platform,
  Share,
  Modal,
} from 'react-native';
import { useNavigation, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../src/theme/colors';
import {
  useWalnutCloud,
  GrowerExperienceLevel,
} from '../src/providers/ConvexClerkProvider';
import { useAppTheme } from '../src/providers/ThemeProvider';
import { AccountType } from '../src/data/marketplaceDemo';
import { HelpButton } from '../src/components/HelpModal';
import { ThemeModeSelectorCard } from '../src/components/ThemeModeSelectorCard';
import { LegalLinksRow } from '../src/components/LegalLinksRow';
import { CountryCodeHelpButton } from '../src/components/CountryCodeHelpButton';
import { safeGoBack } from '../src/utils/safeGoBack';
import {
  buildAdminWhatsAppResetUrl,
  getMobilePhoneValidationError,
  isValidMobilePhoneDigits,
  MIN_AUTH_PASSWORD_LENGTH,
  normalizeMobilePhoneWithPlus,
  validateRegistrationFields,
} from '../src/domain/auth/authValidation';
import { applyDialCodeToPhoneInput } from '../src/domain/auth/countryCallingCodes';

const EXPERIENCE_LEVELS: {
  id: GrowerExperienceLevel;
  label: string;
  desc: string;
}[] = [
    {
      id: 'beginner',
      label: 'Beginner',
      desc: 'Step-by-step pruning, watering & seasonal reminders.',
    },
    {
      id: 'experienced',
      label: 'Experienced',
      desc: 'Balanced seasonal care, blight alerts & harvest windows.',
    },
    {
      id: 'expert',
      label: 'Expert',
      desc: 'SWP irrigation bars, chill hours, ethephon & R&D updates.',
    },
  ];

const NOTIFICATION_TOPIC_OPTIONS = [
  { id: 'weather', label: 'Weather Alerts' },
  { id: 'fertilizing', label: 'Fertilizing Season' },
  { id: 'blight_pest', label: 'Blight & Pests' },
  { id: 'seminars_expo', label: 'Seminars & Expos' },
  { id: 'maintenance', label: 'Pruning & Maintenance' },
  { id: 'news', label: 'Community News' },
];

export default function GrowerAccountScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { colors: Colors, isDark, setThemePreference } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const {
    isSignedIn,
    userProfile,
    myWholesalerProfile,
    buyRequests,
    marketplaceThreads,
    trees,
    careSetup,
    localCache,
    pendingUploadCount,
    lastSyncMessage,
    signInWithGoogle,
    signInWithEmail,
    registerWithPhone,
    signInWithPhone,
    requestPasswordResetHelp,
    saveAccountSettings,
    signOutToOfflineMode,
    deleteAccountAndData,
    syncPendingToConvex,
    openOnboardingTour,
  } = useWalnutCloud();

  const [authTab, setAuthTab] = useState<'register' | 'phone_login' | 'email_login'>('phone_login');
  const [roleChoice, setRoleChoice] = useState<AccountType>('producer');
  const [alsoOrchardMode, setAlsoOrchardMode] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');

  // Explicit signed-in draft state (committed via "Save Account Settings")
  const [draftRole, setDraftRole] = useState<AccountType>(
    userProfile.accountType || 'producer'
  );
  const [draftEnableOrchardTools, setDraftEnableOrchardTools] = useState<boolean>(
    Boolean(userProfile.enableOrchardTools)
  );
  const [draftDisplayName, setDraftDisplayName] = useState(
    userProfile.displayName || ''
  );
  const [draftPhone, setDraftPhone] = useState(userProfile.phone || '');
  const [draftEmail, setDraftEmail] = useState(userProfile.email || '');
  const [draftExperienceLevel, setDraftExperienceLevel] =
    useState<GrowerExperienceLevel>(userProfile.experienceLevel);
  const [draftNotificationTopics, setDraftNotificationTopics] = useState<string[]>(
    userProfile.notificationTopics
  );
  const [draftPushEnabled, setDraftPushEnabled] = useState<boolean>(
    userProfile.pushNotificationsEnabled
  );
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [authActionFeedback, setAuthActionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [showEditProfileCard, setShowEditProfileCard] = useState(false);
  const [showEditCareCard, setShowEditCareCard] = useState(false);
  const [pendingNavAction, setPendingNavAction] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetNoteInput, setResetNoteInput] = useState('');
  const [isSubmittingReset, setIsSubmittingReset] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [autoSaveToast, setAutoSaveToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const flashAutoSaveToast = (
    message: string,
    type: 'success' | 'error' = 'success'
  ) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setAutoSaveToast({ type, message });
    toastTimerRef.current = setTimeout(() => {
      setAutoSaveToast(null);
      setSaveFeedback((prev) => (prev?.type === 'success' ? null : prev));
    }, 3500);
  };

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev));
  };

  const allowLeaveRef = useRef(false);
  const userEditedRef = useRef(false);

  const isPureWholesaler =
    isSignedIn &&
    userProfile.accountType === 'wholesaler' &&
    !userProfile.enableOrchardTools;
  const isDualRole =
    isSignedIn &&
    userProfile.accountType === 'wholesaler' &&
    userProfile.enableOrchardTools;
  const draftShowOrchardTools =
    isSignedIn && (draftRole === 'producer' || draftEnableOrchardTools);

  const normalizedSavedTopics = useMemo(
    () => [...userProfile.notificationTopics].sort().join(','),
    [userProfile.notificationTopics]
  );
  const normalizedDraftTopics = useMemo(
    () => [...draftNotificationTopics].sort().join(','),
    [draftNotificationTopics]
  );

  const comparablePhone = (val: string) => {
    try {
      return normalizeMobilePhoneWithPlus(val);
    } catch {
      return val.trim();
    }
  };

  const hasUnsavedChanges = useMemo(() => {
    if (!isSignedIn) {
      return false;
    }
    const effectiveDraftOrchard =
      draftRole === 'wholesaler' ? draftEnableOrchardTools : false;
    const effectiveSavedOrchard =
      userProfile.accountType === 'wholesaler'
        ? userProfile.enableOrchardTools
        : false;
    const baseDirty =
      draftRole !== userProfile.accountType ||
      effectiveDraftOrchard !== effectiveSavedOrchard ||
      draftDisplayName.trim() !== userProfile.displayName.trim() ||
      comparablePhone(draftPhone) !== comparablePhone(userProfile.phone || '') ||
      draftEmail.trim().toLowerCase() !==
        (userProfile.email || '').trim().toLowerCase();
    if (baseDirty) return true;

    if (draftRole === 'producer' || draftEnableOrchardTools) {
      return (
        draftExperienceLevel !== userProfile.experienceLevel ||
        draftPushEnabled !== userProfile.pushNotificationsEnabled ||
        normalizedDraftTopics !== normalizedSavedTopics
      );
    }
    return false;
  }, [
    isSignedIn,
    draftRole,
    draftEnableOrchardTools,
    draftDisplayName,
    draftPhone,
    draftEmail,
    draftExperienceLevel,
    draftPushEnabled,
    normalizedDraftTopics,
    normalizedSavedTopics,
    userProfile.accountType,
    userProfile.enableOrchardTools,
    userProfile.displayName,
    userProfile.phone,
    userProfile.email,
    userProfile.experienceLevel,
    userProfile.pushNotificationsEnabled,
  ]);

  useEffect(() => {
    userEditedRef.current = false;
    setShowEditProfileCard(false);
    setShowEditCareCard(false);
  }, [isSignedIn, userProfile.clerkId]);

  const handleToggleEditCare = () => {
    if (!showEditCareCard) {
      setDraftExperienceLevel(userProfile.experienceLevel);
      setDraftNotificationTopics(userProfile.notificationTopics);
      setDraftPushEnabled(userProfile.pushNotificationsEnabled);
      setShowEditCareCard(true);
    } else {
      setShowEditCareCard(false);
    }
  };

  const savedExperienceLabel =
    EXPERIENCE_LEVELS.find((lvl) => lvl.id === userProfile.experienceLevel)
      ?.label ?? 'Experienced';
  const savedTopicLabels = NOTIFICATION_TOPIC_OPTIONS.filter((topic) =>
    userProfile.notificationTopics.includes(topic.id)
  ).map((topic) => topic.label);

  const handleToggleEditProfile = () => {
    if (!showEditProfileCard) {
      userEditedRef.current = false;
      setDraftRole(userProfile.accountType || 'producer');
      setDraftEnableOrchardTools(Boolean(userProfile.enableOrchardTools));
      setDraftDisplayName(userProfile.displayName || '');
      setDraftPhone(userProfile.phone || '');
      setDraftEmail(userProfile.email || '');
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy.draftDisplayName;
        delete copy.draftPhone;
        delete copy.draftEmail;
        return copy;
      });
      setSaveFeedback(null);
      setShowEditProfileCard(true);
    } else {
      setShowEditProfileCard(false);
    }
  };

  useEffect(() => {
    if (!userEditedRef.current) {
      setDraftRole(userProfile.accountType || 'producer');
      setDraftEnableOrchardTools(Boolean(userProfile.enableOrchardTools));
      setDraftDisplayName(userProfile.displayName || '');
      setDraftPhone(userProfile.phone || '');
      setDraftEmail(userProfile.email || '');
      setDraftExperienceLevel(userProfile.experienceLevel);
      setDraftNotificationTopics(userProfile.notificationTopics);
      setDraftPushEnabled(userProfile.pushNotificationsEnabled);
    }
  }, [
    isSignedIn,
    userProfile.clerkId,
    userProfile.accountType,
    userProfile.enableOrchardTools,
    userProfile.displayName,
    userProfile.phone,
    userProfile.email,
    userProfile.experienceLevel,
    userProfile.notificationTopics,
    userProfile.pushNotificationsEnabled,
  ]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (allowLeaveRef.current || !hasUnsavedChanges) {
        return;
      }
      e.preventDefault();
      setPendingNavAction(e.data.action);
      setShowUnsavedModal(true);
    });
    return unsubscribe;
  }, [navigation, hasUnsavedChanges]);

  const handleDiscardDrafts = () => {
    userEditedRef.current = false;
    setSaveFeedback(null);
    if (isSignedIn) {
      setDraftRole(userProfile.accountType || 'producer');
      setDraftEnableOrchardTools(Boolean(userProfile.enableOrchardTools));
      setDraftDisplayName(userProfile.displayName || '');
      setDraftPhone(userProfile.phone || '');
      setDraftEmail(userProfile.email || '');
      setDraftExperienceLevel(userProfile.experienceLevel);
      setDraftNotificationTopics(userProfile.notificationTopics);
      setDraftPushEnabled(userProfile.pushNotificationsEnabled);
    } else {
      setRoleChoice('producer');
      setAlsoOrchardMode(false);
      setNameInput('');
      setPhoneInput('');
      setEmailInput('');
      setPasswordInput('');
    }
  };

  const navigateToRoleHome = (
    targetRole: AccountType,
    targetOrchardTools: boolean
  ) => {
    allowLeaveRef.current = true;
    const pureWholesaler = targetRole === 'wholesaler' && !targetOrchardTools;
    router.replace(pureWholesaler ? '/(tabs)/marketplace' : '/(tabs)');
  };

  const handleGoogleSignIn = async () => {
    setFieldErrors({});
    setAuthActionFeedback(null);
    const res = await signInWithGoogle();
    if (!res.ok) {
      setAuthActionFeedback({
        type: 'error',
        message:
          res.error || 'Google sign-in failed. Please try again or use Email Sign In.',
      });
    }
  };

  const handleRegisterSubmit = async () => {
    const errs = validateRegistrationFields({
      displayName: nameInput,
      phone: phoneInput,
      email: emailInput,
      password: passwordInput,
    });
    const errorList = Object.values(errs).filter(Boolean) as string[];
    setFieldErrors(errs as Record<string, string>);
    if (errorList.length > 0) {
      setAuthActionFeedback(
        errorList.length > 1
          ? {
              type: 'error',
              message: `Please fix the ${errorList.length} fields highlighted in red above.`,
            }
          : null
      );
      return;
    }
    setAuthActionFeedback(null);
    const res = await registerWithPhone({
      displayName: nameInput,
      phone: phoneInput,
      password: passwordInput,
      email: emailInput,
      accountType: roleChoice,
      enableOrchardTools: roleChoice === 'wholesaler' ? alsoOrchardMode : false,
    });
    if (!res.ok) {
      const message =
        res.error || 'Could not create account. Please check the highlighted fields above.';
      const nextErrs: Record<string, string> = {};
      if (res.errorField === 'name') nextErrs.regName = message;
      else if (res.errorField === 'phone') nextErrs.regPhone = message;
      else if (res.errorField === 'email') nextErrs.regEmail = message;
      else if (res.errorField === 'password') nextErrs.regPassword = message;
      setFieldErrors(nextErrs);
      setAuthActionFeedback(
        Object.keys(nextErrs).length === 0
          ? { type: 'error', message }
          : null
      );
    } else {
      setFieldErrors({});
      setThemePreference('light');
    }
  };

  const handlePhoneLoginSubmit = async () => {
    const errs: Record<string, string> = {};
    const phoneErr = getMobilePhoneValidationError(phoneInput);
    if (phoneErr) {
      errs.loginPhone = phoneErr;
    }
    if (!passwordInput) {
      errs.loginPassword = 'Enter your account password.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setAuthActionFeedback(
        Object.keys(errs).length > 1
          ? {
              type: 'error',
              message: 'Please enter both your mobile number and password.',
            }
          : null
      );
      return;
    }
    setAuthActionFeedback(null);
    const res = await signInWithPhone(phoneInput, passwordInput);
    if (!res.ok) {
      const message =
        res.error || 'Mobile sign-in failed. Check your mobile number and password.';
      const nextErrs: Record<string, string> = {};
      if (res.errorField === 'phone') nextErrs.loginPhone = message;
      else if (res.errorField === 'password') nextErrs.loginPassword = message;
      else {
        nextErrs.loginPhone = 'Check your mobile number.';
        nextErrs.loginPassword = 'Check your password.';
      }
      setFieldErrors(nextErrs);
      setAuthActionFeedback(
        res.errorField === 'phone' || res.errorField === 'password'
          ? null
          : { type: 'error', message }
      );
    }
  };

  const handleEmailLoginSubmit = async () => {
    const errs: Record<string, string> = {};
    if (!emailInput.trim() || !emailInput.includes('@')) {
      errs.loginEmail = 'Enter a valid email address.';
    }
    if (!passwordInput) {
      errs.loginPassword = 'Enter your account password.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setAuthActionFeedback(
        Object.keys(errs).length > 1
          ? {
              type: 'error',
              message: 'Please enter both your email address and password.',
            }
          : null
      );
      return;
    }
    setAuthActionFeedback(null);
    const res = await signInWithEmail(emailInput, passwordInput, nameInput);
    if (!res.ok) {
      const message =
        res.error || 'Email sign-in failed. Check your email address and password.';
      const nextErrs: Record<string, string> = {};
      if (res.errorField === 'email') nextErrs.loginEmail = message;
      else if (res.errorField === 'password') nextErrs.loginPassword = message;
      else {
        nextErrs.loginEmail = 'Check your email address.';
        nextErrs.loginPassword = 'Check your password.';
      }
      setFieldErrors(nextErrs);
      setAuthActionFeedback(
        res.errorField === 'email' || res.errorField === 'password'
          ? null
          : { type: 'error', message }
      );
    }
  };

  const resolveForgotPasswordInput = () => {
    if (isValidMobilePhoneDigits(phoneInput)) {
      return { phone: phoneInput.trim(), note: resetNoteInput.trim() };
    }
    if (isValidMobilePhoneDigits(resetNoteInput)) {
      return { phone: resetNoteInput.trim(), note: '' };
    }
    return null;
  };

  const handleRequestAdminReset = async () => {
    const resolved = resolveForgotPasswordInput();
    if (!resolved) {
      const msg =
        getMobilePhoneValidationError(phoneInput || resetNoteInput) ??
        'Enter your registered mobile number with + and country code (e.g. +44 77… or +90 57…).';
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy.loginPhone;
        copy.resetPhone = msg;
        return copy;
      });
      setResetFeedback({ type: 'error', message: msg });
      return;
    }
    setIsSubmittingReset(true);
    setResetFeedback(null);
    const res = await requestPasswordResetHelp({
      phone: resolved.phone,
      channel: 'in_app',
      note: resolved.note,
    });
    setIsSubmittingReset(false);
    if (!res.ok) {
      const msg =
        res.error || 'Could not send password reset request to Admin.';
      if (res.errorField === 'phone') {
        setFieldErrors((prev) => {
          const copy = { ...prev };
          delete copy.loginPhone;
          copy.resetPhone = msg;
          return copy;
        });
      }
      setResetFeedback({ type: 'error', message: msg });
      return;
    }
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.loginPhone;
      delete copy.resetPhone;
      return copy;
    });
    setResetFeedback({
      type: 'success',
      message: `Reset request sent to Admin for ${resolved.phone}. Admin will verify and help you reset your password.`,
    });
  };

  const handleWhatsAppAdminReset = async () => {
    const resolved = resolveForgotPasswordInput();
    if (!resolved) {
      const msg =
        getMobilePhoneValidationError(phoneInput || resetNoteInput) ??
        'Enter your registered mobile number with + and country code (e.g. +44 77… or +90 57…).';
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy.loginPhone;
        copy.resetPhone = msg;
        return copy;
      });
      setResetFeedback({ type: 'error', message: msg });
      return;
    }
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.loginPhone;
      delete copy.resetPhone;
      return copy;
    });
    setResetFeedback(null);
    void requestPasswordResetHelp({
      phone: resolved.phone,
      channel: 'whatsapp',
      note: resolved.note,
    });
    const { url, message } = buildAdminWhatsAppResetUrl({
      adminPhoneRaw: process.env.EXPO_PUBLIC_ADMIN_WHATSAPP_NUMBER,
      growerPhone: resolved.phone,
      note: resolved.note,
    });
    try {
      if (url && (await Linking.canOpenURL(url))) {
        await Linking.openURL(url);
        setResetFeedback({
          type: 'success',
          message: 'Opened WhatsApp with your password reset request to Admin.',
        });
        return;
      }
      await Share.share({ title: 'WalnutIQ Password Help', message });
      setResetFeedback({
        type: 'success',
        message: 'Prepared your WhatsApp message to share with Admin.',
      });
    } catch {
      setResetFeedback({
        type: 'error',
        message: 'Could not open WhatsApp on this device. Please try sending the in-app request above.',
      });
    }
  };

  const autoSaveAccountField = async (
    fieldLabel: string,
    overrides?: Partial<{
      role: AccountType;
      enableOrchardTools: boolean;
      displayName: string;
      phone: string;
      email: string;
      experienceLevel: GrowerExperienceLevel;
      notificationTopics: string[];
      pushNotificationsEnabled: boolean;
    }>
  ) => {
    if (!isSignedIn) return;
    const nextRole = overrides?.role ?? draftRole;
    const nextEnableOrchardTools =
      nextRole === 'wholesaler'
        ? (overrides?.enableOrchardTools ?? draftEnableOrchardTools)
        : false;
    const nextName = (overrides?.displayName ?? draftDisplayName).trim();
    const nextPhone = (overrides?.phone ?? draftPhone).trim();
    const nextEmail = (overrides?.email ?? draftEmail).trim().toLowerCase();
    const nextExperienceLevel =
      overrides?.experienceLevel ?? draftExperienceLevel;
    const nextTopics = overrides?.notificationTopics ?? draftNotificationTopics;
    const nextPushEnabled =
      overrides?.pushNotificationsEnabled ?? draftPushEnabled;

    const errs: Record<string, string> = {};
    if (nextName.length < 2) {
      errs.draftDisplayName =
        'Enter Display / Company Name (at least 2 characters).';
    }
    const phoneErr = getMobilePhoneValidationError(nextPhone);
    if (phoneErr) {
      errs.draftPhone = phoneErr;
    }
    if (nextEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      errs.draftEmail = 'Enter a valid email address or leave this field blank.';
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errs }));
      setSaveFeedback(null);
      const firstErr = Object.values(errs)[0];
      if (firstErr) {
        flashAutoSaveToast(firstErr, 'error');
      }
      return;
    }

    const savedOrchard =
      userProfile.accountType === 'wholesaler'
        ? userProfile.enableOrchardTools
        : false;
    const savedTopicsKey = [...userProfile.notificationTopics].sort().join(',');
    const nextTopicsKey = [...nextTopics].sort().join(',');
    const hasDiff =
      !userProfile.isMarketplaceOnboardingComplete ||
      nextRole !== userProfile.accountType ||
      nextEnableOrchardTools !== savedOrchard ||
      nextName !== userProfile.displayName.trim() ||
      comparablePhone(nextPhone) !== comparablePhone(userProfile.phone || '') ||
      nextEmail !== (userProfile.email || '').trim().toLowerCase() ||
      nextExperienceLevel !== userProfile.experienceLevel ||
      nextPushEnabled !== userProfile.pushNotificationsEnabled ||
      nextTopicsKey !== savedTopicsKey;

    if (!hasDiff) {
      return;
    }

    const sanitizedPhone = normalizeMobilePhoneWithPlus(nextPhone);
    if (sanitizedPhone !== draftPhone) {
      setDraftPhone(sanitizedPhone);
    }

    setIsSavingSettings(true);
    setSaveFeedback(null);
    const result = await saveAccountSettings({
      displayName: nextName,
      phone: sanitizedPhone,
      email: nextEmail,
      accountType: nextRole,
      enableOrchardTools: nextEnableOrchardTools,
      experienceLevel: nextExperienceLevel,
      notificationTopics: nextTopics,
      pushNotificationsEnabled: nextPushEnabled,
    });
    setIsSavingSettings(false);

    if (!result.ok) {
      const msg = result.error || 'Could not save changes.';
      if (/phone|mobile/i.test(msg)) {
        setFieldErrors((prev) => ({ ...prev, draftPhone: msg }));
        setSaveFeedback(null);
      } else if (/email/i.test(msg)) {
        setFieldErrors((prev) => ({ ...prev, draftEmail: msg }));
        setSaveFeedback(null);
      } else {
        setSaveFeedback({ type: 'error', message: msg });
      }
      flashAutoSaveToast(msg, 'error');
      return;
    }

    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.draftDisplayName;
      delete copy.draftPhone;
      delete copy.draftEmail;
      return copy;
    });
    userEditedRef.current = false;
    setSaveFeedback({ type: 'success', message: `${fieldLabel} Saved` });
    flashAutoSaveToast(`${fieldLabel} Saved`, 'success');
  };

  const handleSaveAccountSettings = async (navigateAfter = true) => {
    const cleanName = (draftDisplayName || userProfile.displayName || '').trim();
    const errs: Record<string, string> = {};
    if (cleanName.length < 2) {
      errs.draftDisplayName = 'Enter Display / Company Name (at least 2 characters).';
    }
    const phoneErr = getMobilePhoneValidationError(draftPhone);
    if (phoneErr) {
      errs.draftPhone = phoneErr;
    }
    const cleanEmail = draftEmail.trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.draftEmail = 'Enter a valid email address or leave this field blank.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setShowUnsavedModal(false);
      setSaveFeedback({
        type: 'error',
        message: `Please fix ${Object.keys(errs).length} required field(s) highlighted in red above before saving.`,
      });
      return;
    }

    setIsSavingSettings(true);
    setSaveFeedback(null);
    const effectiveOrchard =
      draftRole === 'wholesaler' ? draftEnableOrchardTools : false;
    const result = await saveAccountSettings({
      displayName: cleanName,
      phone: draftPhone,
      email: cleanEmail,
      accountType: draftRole,
      enableOrchardTools: effectiveOrchard,
      experienceLevel: draftExperienceLevel,
      notificationTopics: draftNotificationTopics,
      pushNotificationsEnabled: draftPushEnabled,
    });
    setIsSavingSettings(false);

    if (!result.ok) {
      setShowUnsavedModal(false);
      setSaveFeedback({
        type: 'error',
        message: result.error || 'Failed to save account settings.',
      });
      return;
    }

    userEditedRef.current = false;
    setShowUnsavedModal(false);
    setPendingNavAction(null);
    setSaveFeedback({
      type: 'success',
      message: 'Account settings saved and tabs updated.',
    });

    if (navigateAfter) {
      navigateToRoleHome(draftRole, effectiveOrchard);
    }
  };

  const handleHeaderBackPress = () => {
    if (hasUnsavedChanges) {
      setPendingNavAction(null);
      setShowUnsavedModal(true);
      return;
    }
    allowLeaveRef.current = true;
    if (isPureWholesaler) {
      router.replace('/(tabs)/marketplace');
    } else {
      safeGoBack(router, isPureWholesaler ? '/(tabs)/marketplace' : '/(tabs)');
    }
  };

  const handleExportData = async () => {
    const payload = isPureWholesaler
      ? JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          userProfile,
          myWholesalerProfile,
          buyRequests: buyRequests.filter(
            (r) => r.userId === userProfile.clerkId
          ),
          marketplaceThreads,
        },
        null,
        2
      )
      : JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          userProfile,
          careSetup,
          trees,
          localCache,
          myWholesalerProfile,
          marketplaceThreads,
        },
        null,
        2
      );
    await Share.share({
      title: isPureWholesaler
        ? 'WalnutIQ Wholesaler Data Export (JSON)'
        : 'WalnutIQ Orchard & Trade Data Export (JSON)',
      message: payload,
    });
  };

  const handleDeleteAccount = () => {
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  const handleConfirmDeleteAccount = async () => {
    setIsDeletingAccount(true);
    setDeleteError(null);
    setThemePreference('light');
    const ok = await deleteAccountAndData();
    setIsDeletingAccount(false);
    if (ok) {
      setShowDeleteModal(false);
      allowLeaveRef.current = true;
      flashAutoSaveToast('Account and all data permanently deleted.', 'success');
    } else {
      setDeleteError(
        lastSyncMessage ||
          'Could not complete account deletion. Please sign in again and retry.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={handleHeaderBackPress}
          >
            <Ionicons
              name="arrow-back"
              size={18}
              color={Colors.walnutGreen[900]}
            />
            <Text style={styles.backBtnText}>
              {isPureWholesaler ? 'Back to Marketplace' : 'Back to Orchard'}
            </Text>
          </TouchableOpacity>

          <View
            style={[
              styles.statusPill,
              !isSignedIn && styles.statusPillOffline,
            ]}
          >
            <Ionicons
              name={isSignedIn ? 'cloud-done' : 'cloud-offline'}
              size={14}
              color={
                isSignedIn ? Colors.walnutGreen[800] : Colors.walnutShell[700]
              }
            />
            <Text style={styles.statusPillText}>
              {!isSignedIn
                ? 'OFFLINE DEMO MODE'
                : isPureWholesaler
                  ? 'ACCOUNT SYNCED'
                  : 'BACKUP ACTIVE'}
            </Text>
          </View>
        </View>

        {isSignedIn && (
          <>
            <Text style={styles.title}>
              {isPureWholesaler
                ? 'Wholesaler Account & Trade Settings'
                : isDualRole
                  ? 'Dual-Role Buyer & Orchard Account'
                  : 'Grower Account & Orchard Backup'}
            </Text>
            <Text style={styles.subtitle}>
              {isPureWholesaler
                ? 'Manage your wholesale buyer role, mobile contact, GDPR export, and Marketplace access.'
                : isDualRole
                  ? 'Connected for wholesale buying alongside personal orchard care and crop listings.'
                  : 'Back up your walnut tree counts, crop listings, sensor readings, and care schedule across devices.'}
            </Text>

            {/* Active Account Card (expands in-place on Edit) */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>
                Account Type, Role & Mobile Number
              </Text>
              <Text style={styles.sectionDesc}>
                {showEditProfileCard
                  ? 'Changes save automatically when you select an option or leave a text box.'
                  : 'Your saved account identity, role, and contact details.'}
              </Text>

              {!showEditProfileCard ? (
                <View style={styles.careSummaryBox}>
                  <View style={styles.profileTop}>
                    <View style={styles.avatarCircle}>
                      <Ionicons
                        name={
                          userProfile.authProvider === 'google'
                            ? 'logo-google'
                            : userProfile.authProvider === 'phone'
                              ? 'call'
                              : 'mail'
                        }
                        size={22}
                        color="#FFFFFF"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.profileName}>
                        {userProfile.displayName}
                      </Text>
                      <Text style={styles.profileEmail}>
                        {[userProfile.phone, userProfile.email].filter(Boolean).join(' • ') ||
                          'Tap Edit to add mobile number'}
                      </Text>
                      <Text style={styles.profileMeta}>
                        {`${userProfile.accountType === 'wholesaler' ? (isDualRole ? 'Wholesaler + Grower' : 'Wholesaler Buyer') : 'Producer / Grower'} • 👍 ${userProfile.trustedSellerCount + userProfile.trustedBuyerCount} Trust Badges`}
                      </Text>
                    </View>
                  </View>
                </View>
              ) : (
                <>
                  <Text style={styles.inputLabel}>Account Type *</Text>
                  <View style={styles.roleRow}>
                    <TouchableOpacity
                      style={[
                        styles.roleCard,
                        draftRole === 'producer' && styles.roleCardActive,
                      ]}
                      onPress={() => {
                        setDraftRole('producer');
                        setSaveFeedback(null);
                        void autoSaveAccountField('Account Type', { role: 'producer' });
                      }}
                    >
                      <Text style={styles.roleTitle}>🌳 Producer (Grower)</Text>
                      <Text style={styles.roleDesc}>
                        Orchard fields, care calendar, Camera AI & crop listings
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.roleCard,
                        draftRole === 'wholesaler' && styles.roleCardActive,
                      ]}
                      onPress={() => {
                        setDraftRole('wholesaler');
                        setSaveFeedback(null);
                        void autoSaveAccountField('Account Type', { role: 'wholesaler' });
                      }}
                    >
                      <Text style={styles.roleTitle}>🏪 Wholesaler (Buyer)</Text>
                      <Text style={styles.roleDesc}>
                        Clean Buyer Hub: Marketplace, Buyers Hall & Buyer Desk
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {draftRole === 'wholesaler' && (
                    <TouchableOpacity
                      style={styles.optInRow}
                      onPress={() => {
                        const next = !draftEnableOrchardTools;
                        setDraftEnableOrchardTools(next);
                        setSaveFeedback(null);
                        void autoSaveAccountField('Grower / Orchard Mode', {
                          enableOrchardTools: next,
                        });
                      }}
                    >
                      <Ionicons
                        name={draftEnableOrchardTools ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={Colors.walnutGreen[800]}
                      />
                      <Text style={styles.optInText}>
                        Also Enable Grower / Orchard Mode (unlocks personal Orchard,
                        Care Plan & Camera AI tabs alongside buying)
                      </Text>
                    </TouchableOpacity>
                  )}

                  <Text style={styles.inputLabel}>Display / Company Name *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      Boolean(fieldErrors.draftDisplayName) && styles.inputError,
                    ]}
                    value={draftDisplayName}
                    onChangeText={(text) => {
                      userEditedRef.current = true;
                      setDraftDisplayName(text);
                      clearFieldError('draftDisplayName');
                      setSaveFeedback(null);
                    }}
                    onBlur={() => void autoSaveAccountField('Display / Company Name')}
                    placeholder="Your name or business name"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.draftDisplayName) && (
                    <Text style={styles.fieldErrorText}>
                      {fieldErrors.draftDisplayName}
                    </Text>
                  )}

                  <View style={styles.labelWithHelpRow}>
                    <Text style={[styles.inputLabel, { flex: 1, marginBottom: 0 }]}>
                      Compulsory Mobile Number (with + and country code) *
                    </Text>
                    <CountryCodeHelpButton
                      onSelectCode={(code) => {
                        userEditedRef.current = true;
                        const next = applyDialCodeToPhoneInput(draftPhone, code);
                        setDraftPhone(next);
                        clearFieldError('draftPhone');
                        setSaveFeedback(null);
                        if (isValidMobilePhoneDigits(next)) {
                          void autoSaveAccountField('Mobile Number', { phone: next });
                        }
                      }}
                    />
                  </View>
                  <TextInput
                    style={[
                      styles.input,
                      Boolean(fieldErrors.draftPhone) && styles.inputError,
                    ]}
                    value={draftPhone}
                    onChangeText={(text) => {
                      userEditedRef.current = true;
                      setDraftPhone(text);
                      clearFieldError('draftPhone');
                      setSaveFeedback(null);
                    }}
                    onBlur={() => void autoSaveAccountField('Mobile Number')}
                    keyboardType="phone-pad"
                    placeholder="+447712345678 or +905712345678"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.draftPhone) ? (
                    <Text style={styles.fieldErrorText}>{fieldErrors.draftPhone}</Text>
                  ) : (
                    <Text style={styles.fieldHelperText}>
                      Use +countrycode number (e.g. +44 77… or +90 57…). Tap ? for all country codes.
                    </Text>
                  )}

                  <Text style={styles.inputLabel}>
                    Email Address (Optional — leave blank if no email)
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      Boolean(fieldErrors.draftEmail) && styles.inputError,
                    ]}
                    value={draftEmail}
                    onChangeText={(text) => {
                      userEditedRef.current = true;
                      setDraftEmail(text);
                      clearFieldError('draftEmail');
                      setSaveFeedback(null);
                    }}
                    onBlur={() => void autoSaveAccountField('Email Address')}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="Optional (e.g. you@example.com)"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.draftEmail) && (
                    <Text style={styles.fieldErrorText}>{fieldErrors.draftEmail}</Text>
                  )}

                  {saveFeedback && (
                    <View
                      style={[
                        styles.feedbackBox,
                        saveFeedback.type === 'error'
                          ? styles.feedbackError
                          : styles.feedbackSuccess,
                      ]}
                    >
                      <View style={styles.feedbackRow}>
                        <Ionicons
                          name={
                            saveFeedback.type === 'error'
                              ? 'alert-circle'
                              : 'checkmark-circle'
                          }
                          size={18}
                          color={
                            saveFeedback.type === 'error'
                              ? isDark
                                ? '#FCA5A5'
                                : '#B91C1C'
                              : Colors.walnutGreen[700]
                          }
                        />
                        <Text
                          style={[
                            styles.feedbackText,
                            saveFeedback.type === 'error' && styles.feedbackTextError,
                          ]}
                        >
                          {saveFeedback.message}
                        </Text>
                      </View>
                    </View>
                  )}
                </>
              )}

              <View style={styles.cardCornerEditRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    showEditProfileCard ? 'Done editing account' : 'Edit account details'
                  }
                  style={[
                    styles.profileEditBtn,
                    showEditProfileCard
                      ? styles.profileDoneBtn
                      : styles.profileEditBtnAmber,
                  ]}
                  onPress={handleToggleEditProfile}
                >
                  <Ionicons
                    name={showEditProfileCard ? 'checkmark' : 'create-outline'}
                    size={15}
                    color="#FFFFFF"
                  />
                  <Text style={styles.profileEditBtnText}>
                    {showEditProfileCard ? 'Done' : 'Edit'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {!isSignedIn && (
          <>
            {/* Phone-First Registration / Login */}
            <View style={styles.sectionCard}>
              <View style={styles.modeSwitchRow}>
                {(
                  [
                    { id: 'phone_login', label: 'Mobile Sign In' },
                    { id: 'email_login', label: 'Email Sign In' },
                    { id: 'register', label: 'Create Account' },
                  ] as const
                ).map((t) => (
                  <TouchableOpacity
                    key={t.id}
                    style={[
                      styles.modePill,
                      authTab === t.id && styles.modePillActive,
                    ]}
                    onPress={() => {
                      setAuthTab(t.id);
                      setFieldErrors({});
                      setAuthActionFeedback(null);
                      setShowForgotPassword(false);
                      setResetFeedback(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modePillText,
                        authTab === t.id && styles.modePillTextActive,
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {authTab === 'register' && (
                <>
                  <Text style={styles.sectionTitle}>
                    Register with Mobile Number
                  </Text>
                  <Text style={styles.inputLabel}>Select Your Account Type *</Text>
                  <View style={styles.roleRow}>
                    <TouchableOpacity
                      style={[
                        styles.roleCard,
                        roleChoice === 'producer' && styles.roleCardActive,
                      ]}
                      onPress={() => setRoleChoice('producer')}
                    >
                      <Text style={styles.roleTitle}>🌳 Producer (Grower)</Text>
                      <Text style={styles.roleDesc}>
                        Track walnut fields, scan yields & sell crops in Marketplace
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.roleCard,
                        roleChoice === 'wholesaler' && styles.roleCardActive,
                      ]}
                      onPress={() => setRoleChoice('wholesaler')}
                    >
                      <Text style={styles.roleTitle}>🏪 Wholesaler (Buyer)</Text>
                      <Text style={styles.roleDesc}>
                        Browse grower crops, post Buy Requests & publish how you work
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {roleChoice === 'wholesaler' && (
                    <TouchableOpacity
                      style={styles.optInRow}
                      onPress={() => setAlsoOrchardMode((v) => !v)}
                    >
                      <Ionicons
                        name={alsoOrchardMode ? 'checkbox' : 'square-outline'}
                        size={18}
                        color={Colors.walnutGreen[800]}
                      />
                      <Text style={styles.optInText}>
                        Also Enable Grower / Orchard Mode (I grow walnut trees too)
                      </Text>
                    </TouchableOpacity>
                  )}

                  <Text style={styles.inputLabel}>
                    Full Name / Orchard or Company Name *
                  </Text>
                  <TextInput
                    style={[styles.input, Boolean(fieldErrors.regName) && styles.inputError]}
                    value={nameInput}
                    onChangeText={(t) => {
                      setNameInput(t);
                      clearFieldError('regName');
                      setAuthActionFeedback(null);
                    }}
                    placeholder="e.g. Valley Walnut Farms"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.regName) && (
                    <Text style={styles.fieldErrorText}>{fieldErrors.regName}</Text>
                  )}

                  <View style={styles.labelWithHelpRow}>
                    <Text style={[styles.inputLabel, { flex: 1, marginBottom: 0 }]}>
                      Mobile Phone Number (Compulsory, with + and country code) *
                    </Text>
                    <CountryCodeHelpButton
                      onSelectCode={(code) => {
                        setPhoneInput((prev) =>
                          applyDialCodeToPhoneInput(prev, code)
                        );
                        clearFieldError('regPhone');
                        setAuthActionFeedback(null);
                      }}
                    />
                  </View>
                  <TextInput
                    style={[styles.input, Boolean(fieldErrors.regPhone) && styles.inputError]}
                    value={phoneInput}
                    onChangeText={(t) => {
                      setPhoneInput(t);
                      clearFieldError('regPhone');
                      setAuthActionFeedback(null);
                    }}
                    keyboardType="phone-pad"
                    placeholder="+447712345678 or +905712345678"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.regPhone) && (
                    <Text style={styles.fieldErrorText}>{fieldErrors.regPhone}</Text>
                  )}

                  <Text style={styles.inputLabel}>
                    Email Address (Optional — leave blank if no email)
                  </Text>
                  <TextInput
                    style={[styles.input, Boolean(fieldErrors.regEmail) && styles.inputError]}
                    value={emailInput}
                    onChangeText={(t) => {
                      setEmailInput(t);
                      clearFieldError('regEmail');
                      setAuthActionFeedback(null);
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="Optional (not required)"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.regEmail) && (
                    <Text style={styles.fieldErrorText}>{fieldErrors.regEmail}</Text>
                  )}

                  <Text style={styles.inputLabel}>
                    Password (minimum {MIN_AUTH_PASSWORD_LENGTH} characters) *
                  </Text>
                  <TextInput
                    style={[styles.input, Boolean(fieldErrors.regPassword) && styles.inputError]}
                    value={passwordInput}
                    onChangeText={(t) => {
                      setPasswordInput(t);
                      clearFieldError('regPassword');
                      setAuthActionFeedback(null);
                    }}
                    secureTextEntry
                    placeholder={`At least ${MIN_AUTH_PASSWORD_LENGTH} characters`}
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.regPassword) && (
                    <Text style={styles.fieldErrorText}>{fieldErrors.regPassword}</Text>
                  )}

                  <TouchableOpacity
                    style={styles.emailBtn}
                    onPress={() => void handleRegisterSubmit()}
                  >
                    <Ionicons name="call-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.emailBtnText}>
                      Create {roleChoice === 'wholesaler' ? 'Wholesaler' : 'Producer'} Account
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {authTab === 'phone_login' && (
                <>
                  <Text style={styles.sectionTitle}>
                    Sign In with Mobile Number
                  </Text>
                  <View style={styles.labelWithHelpRow}>
                    <Text style={[styles.inputLabel, { flex: 1, marginBottom: 0 }]}>
                      Mobile Phone Number *
                    </Text>
                    <CountryCodeHelpButton
                      onSelectCode={(code) => {
                        setPhoneInput((prev) =>
                          applyDialCodeToPhoneInput(prev, code)
                        );
                        clearFieldError('loginPhone');
                        setAuthActionFeedback(null);
                      }}
                    />
                  </View>
                  <TextInput
                    style={[styles.input, Boolean(fieldErrors.loginPhone) && styles.inputError]}
                    value={phoneInput}
                    onChangeText={(t) => {
                      setPhoneInput(t);
                      clearFieldError('loginPhone');
                      setAuthActionFeedback(null);
                    }}
                    keyboardType="phone-pad"
                    placeholder="+447712345678 or +905712345678"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.loginPhone) && (
                    <Text style={styles.fieldErrorText}>{fieldErrors.loginPhone}</Text>
                  )}

                  <Text style={styles.inputLabel}>Password *</Text>
                  <TextInput
                    style={[styles.input, Boolean(fieldErrors.loginPassword) && styles.inputError]}
                    value={passwordInput}
                    onChangeText={(t) => {
                      setPasswordInput(t);
                      clearFieldError('loginPassword');
                      setAuthActionFeedback(null);
                    }}
                    secureTextEntry
                    placeholder="Your account password"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.loginPassword) && (
                    <Text style={styles.fieldErrorText}>{fieldErrors.loginPassword}</Text>
                  )}

                  <TouchableOpacity
                    style={styles.emailBtn}
                    onPress={() => void handlePhoneLoginSubmit()}
                  >
                    <Ionicons name="log-in-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.emailBtnText}>Sign In with Mobile</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.forgotToggleBtn}
                    onPress={() => {
                      setShowForgotPassword((v) => !v);
                      setResetFeedback(null);
                    }}
                  >
                    <Ionicons
                      name="help-buoy-outline"
                      size={16}
                      color={Colors.walnutGreen[800]}
                    />
                    <Text style={styles.forgotToggleText}>
                      Forgot Password? Ask Admin for Help
                    </Text>
                  </TouchableOpacity>

                  {showForgotPassword && (
                    <View style={styles.forgotBox}>
                      <Text style={styles.forgotTitle}>
                        Forgot Password — Contact Admin
                      </Text>
                      <Text style={styles.forgotDesc}>
                        Your request is saved straight to the Admin queue
                        (auto-approved for Admin review only — never
                        self-approved for security) or you can message Admin on
                        WhatsApp.
                      </Text>
                      <TextInput
                        style={[
                          styles.input,
                          Boolean(fieldErrors.resetPhone) && styles.inputError,
                        ]}
                        value={resetNoteInput}
                        onChangeText={(t) => {
                          setResetNoteInput(t);
                          clearFieldError('resetPhone');
                          clearFieldError('loginPhone');
                          setResetFeedback(null);
                        }}
                        placeholder="Mobile number (with + and country code), name or orchard"
                        placeholderTextColor={Colors.text.muted}
                      />
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={isSubmittingReset}
                        style={[
                          styles.emailBtn,
                          { marginTop: 4 },
                          isSubmittingReset && { opacity: 0.7 },
                        ]}
                        onPress={() => void handleRequestAdminReset()}
                      >
                        <Ionicons
                          name="send-outline"
                          size={17}
                          color="#FFFFFF"
                        />
                        <Text style={styles.emailBtnText}>
                          {isSubmittingReset
                            ? 'Sending Request...'
                            : 'Send Reset Request to Admin'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.whatsappBtn}
                        onPress={() => void handleWhatsAppAdminReset()}
                      >
                        <Ionicons
                          name="logo-whatsapp"
                          size={18}
                          color="#FFFFFF"
                        />
                        <Text style={styles.emailBtnText}>
                          Message Admin on WhatsApp
                        </Text>
                      </TouchableOpacity>

                      {resetFeedback && (
                        <View
                          style={[
                            styles.feedbackBox,
                            resetFeedback.type === 'error'
                              ? styles.feedbackError
                              : styles.feedbackSuccess,
                          ]}
                        >
                          <View style={styles.feedbackRow}>
                            <Ionicons
                              name={
                                resetFeedback.type === 'error'
                                  ? 'alert-circle'
                                  : 'checkmark-circle'
                              }
                              size={18}
                              color={
                                resetFeedback.type === 'error'
                                  ? isDark
                                    ? '#FCA5A5'
                                    : '#B91C1C'
                                  : Colors.walnutGreen[700]
                              }
                            />
                            <Text
                              style={[
                                styles.feedbackText,
                                resetFeedback.type === 'error' &&
                                  styles.feedbackTextError,
                              ]}
                            >
                              {resetFeedback.message}
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  )}
                </>
              )}

              {authTab === 'email_login' && (
                <>
                  <Text style={styles.sectionTitle}>Sign In with Email</Text>
                  <Text style={styles.inputLabel}>Email Address *</Text>
                  <TextInput
                    style={[styles.input, Boolean(fieldErrors.loginEmail) && styles.inputError]}
                    value={emailInput}
                    onChangeText={(t) => {
                      setEmailInput(t);
                      clearFieldError('loginEmail');
                      setAuthActionFeedback(null);
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="you@example.com"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.loginEmail) && (
                    <Text style={styles.fieldErrorText}>{fieldErrors.loginEmail}</Text>
                  )}

                  <Text style={styles.inputLabel}>Password *</Text>
                  <TextInput
                    style={[styles.input, Boolean(fieldErrors.loginPassword) && styles.inputError]}
                    value={passwordInput}
                    onChangeText={(t) => {
                      setPasswordInput(t);
                      clearFieldError('loginPassword');
                      setAuthActionFeedback(null);
                    }}
                    secureTextEntry
                    placeholder="Your account password"
                    placeholderTextColor={Colors.text.muted}
                  />
                  {Boolean(fieldErrors.loginPassword) && (
                    <Text style={styles.fieldErrorText}>{fieldErrors.loginPassword}</Text>
                  )}

                  <TouchableOpacity
                    style={styles.emailBtn}
                    onPress={() => void handleEmailLoginSubmit()}
                  >
                    <Ionicons name="mail-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.emailBtnText}>Sign In with Email</Text>
                  </TouchableOpacity>

                  <View style={styles.orDividerRow}>
                    <View style={styles.orDividerLine} />
                    <Text style={styles.orDividerText}>OR</Text>
                    <View style={styles.orDividerLine} />
                  </View>

                  <View style={styles.googleInlineBox}>
                    <Text style={styles.googleInlineLabel}>Quick Sign-In</Text>
                    <TouchableOpacity
                      style={styles.googleBtn}
                      onPress={() => void handleGoogleSignIn()}
                    >
                      <Ionicons name="logo-google" size={18} color="#FFFFFF" />
                      <Text style={styles.googleBtnText}>Continue with Google</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}

              {authActionFeedback && (
                <View
                  style={[
                    styles.feedbackBox,
                    authActionFeedback.type === 'error'
                      ? styles.feedbackError
                      : styles.feedbackSuccess,
                  ]}
                >
                  <View style={styles.feedbackRow}>
                    <Ionicons
                      name={
                        authActionFeedback.type === 'error'
                          ? 'alert-circle'
                          : 'checkmark-circle'
                      }
                      size={18}
                      color={
                        authActionFeedback.type === 'error'
                          ? isDark
                            ? '#FCA5A5'
                            : '#B91C1C'
                          : Colors.walnutGreen[700]
                      }
                    />
                    <Text
                      style={[
                        styles.feedbackText,
                        authActionFeedback.type === 'error' &&
                          styles.feedbackTextError,
                      ]}
                    >
                      {authActionFeedback.message}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={styles.offlineToggleBtn}
              onPress={handleHeaderBackPress}
            >
              <Ionicons
                name="cloud-offline-outline"
                size={16}
                color={Colors.walnutShell[700]}
              />
              <Text style={styles.offlineToggleText}>
                Continue in Offline Demo Mode
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* Grower Care Level & Notification Preferences (Producer or Opt-in Orchard Mode) */}
        {draftShowOrchardTools && (
          <View style={styles.sectionCard}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={styles.sectionTitle}>
                Care Level & Notification Alerts
              </Text>
              <HelpButton
                help={{
                  title: 'Care Level & Notification Alerts',
                  whatItDoes:
                    'Lets you pick your walnut growing experience level (Beginner, Experienced, or Expert) and choose which seasonal care, weather, seminar, and expo updates you want to receive.',
                  howToDoIt: [
                    'Tap Beginner, Experienced, or Expert to tailor guidance complexity.',
                    'Toggle Push Alerts On/Off and tap topic chips (Weather, Fertilizing Season, Blight, Seminars & Expos, Maintenance, News).',
                    'Changes save automatically as soon as you select a level or alert topic.',
                  ],
                  whatToExpect:
                    'Changes save immediately to your account profile and update your alert preferences.',
                }}
              />
            </View>
            <Text style={styles.sectionDesc}>
              {showEditCareCard
                ? 'Choose your orchard experience tier and which WalnutIQ alerts you want pushed to your phone.'
                : 'Your current orchard experience tier and notification alert settings.'}
            </Text>

            {!showEditCareCard ? (
              <View style={styles.careSummaryBox}>
                <View style={styles.careSummaryRow}>
                  <Text style={styles.careSummaryLabel}>Experience Level</Text>
                  <Text style={styles.careSummaryValue}>
                    {savedExperienceLabel}
                  </Text>
                </View>
                <View style={styles.careSummaryRow}>
                  <Text style={styles.careSummaryLabel}>Push Alerts</Text>
                  <Text style={styles.careSummaryValue}>
                    {userProfile.pushNotificationsEnabled
                      ? 'Enabled (ON)'
                      : 'Paused'}
                  </Text>
                </View>
                <View style={styles.careSummaryRow}>
                  <Text style={styles.careSummaryLabel}>
                    Active Topics ({savedTopicLabels.length})
                  </Text>
                  <Text style={[styles.careSummaryValue, { flex: 1, textAlign: 'right' }]}>
                    {savedTopicLabels.length > 0
                      ? savedTopicLabels.join(' • ')
                      : 'None selected'}
                  </Text>
                </View>
              </View>
            ) : (
              <>
                <Text style={styles.prefSubheading}>Experience Level</Text>
                <View style={styles.levelRow}>
                  {EXPERIENCE_LEVELS.map((lvl) => {
                    const active = draftExperienceLevel === lvl.id;
                    return (
                      <TouchableOpacity
                        key={lvl.id}
                        style={[styles.levelBtn, active && styles.levelBtnActive]}
                        onPress={() => {
                          setDraftExperienceLevel(lvl.id);
                          setSaveFeedback(null);
                          void autoSaveAccountField('Experience Level', {
                            experienceLevel: lvl.id,
                          });
                        }}
                      >
                        <Text
                          style={[
                            styles.levelBtnTitle,
                            active && styles.levelBtnTitleActive,
                          ]}
                        >
                          {lvl.label}
                        </Text>
                        <Text style={styles.levelBtnDesc}>{lvl.desc}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.pushToggleRow}>
                  <Text style={styles.prefSubheading}>
                    Notification Topics ({draftPushEnabled ? 'Enabled' : 'Paused'})
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.pushPill,
                      draftPushEnabled && styles.pushPillActive,
                    ]}
                    onPress={() => {
                      const next = !draftPushEnabled;
                      setDraftPushEnabled(next);
                      setSaveFeedback(null);
                      void autoSaveAccountField('Notification Alerts', {
                        pushNotificationsEnabled: next,
                      });
                    }}
                  >
                    <Text
                      style={[
                        styles.pushPillText,
                        draftPushEnabled && styles.pushPillTextActive,
                      ]}
                    >
                      {draftPushEnabled ? 'Alerts ON' : 'Paused'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.topicWrap}>
                  {NOTIFICATION_TOPIC_OPTIONS.map((topic) => {
                    const selected = draftNotificationTopics.includes(topic.id);
                    return (
                      <TouchableOpacity
                        key={topic.id}
                        style={[styles.topicChip, selected && styles.topicChipActive]}
                        onPress={() => {
                          const next = selected
                            ? draftNotificationTopics.filter((t) => t !== topic.id)
                            : [...draftNotificationTopics, topic.id];
                          setDraftNotificationTopics(next);
                          setSaveFeedback(null);
                          void autoSaveAccountField('Notification Topics', {
                            notificationTopics: next,
                          });
                        }}
                      >
                        <Ionicons
                          name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                          size={14}
                          color={
                            selected
                              ? Colors.walnutGreen[800]
                              : Colors.walnutShell[500]
                          }
                        />
                        <Text
                          style={[
                            styles.topicChipText,
                            selected && styles.topicChipTextActive,
                          ]}
                        >
                          {topic.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <View style={styles.cardCornerEditRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={
                  showEditCareCard
                    ? 'Done editing care level and notifications'
                    : 'Edit care level and notifications'
                }
                style={[
                  styles.profileEditBtn,
                  showEditCareCard
                    ? styles.profileDoneBtn
                    : styles.profileEditBtnAmber,
                ]}
                onPress={handleToggleEditCare}
              >
                <Ionicons
                  name={showEditCareCard ? 'checkmark' : 'create-outline'}
                  size={15}
                  color="#FFFFFF"
                />
                <Text style={styles.profileEditBtnText}>
                  {showEditCareCard ? 'Done' : 'Edit'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Account Data, Export & Backup Controls */}
        {isSignedIn && (
          <View style={styles.sectionCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.sectionTitle}>
                {isPureWholesaler
                  ? 'Account Data, Export & Security'
                  : 'Orchard & Trade Cloud Backup'}
              </Text>
              <HelpButton
                help={{
                  title: isPureWholesaler
                    ? 'Account Data, GDPR Export & Deletion'
                    : 'Cloud Backup, GDPR Export & Deletion',
                  whatItDoes: isPureWholesaler
                    ? 'Manages GDPR JSON export of your Wholesaler profile, Buy Requests, and trade threads, plus Log Out and permanent account deletion.'
                    : 'Manages manual Convex backup, GDPR JSON data export, Log Out, and permanent account deletion.',
                  howToDoIt: isPureWholesaler
                    ? [
                      'Tap "Export My Buyer Data (GDPR JSON)" to download or share your marketplace records.',
                      'Tap "Log Out" to sign out safely, or "Delete Account & Data" to erase all cloud + local records.',
                    ]
                    : [
                      'Tap "Back Up Pending Orchard Logs" to upload queued SQLite records immediately.',
                      'Tap "Export My Orchard & Trade Data (GDPR JSON)" to download or share a copy of your records.',
                      'Tap "Log Out" to lock orchard menus, or "Delete Account & Data" to erase all cloud + local records.',
                    ],
                  whatToExpect:
                    'Account deletion permanently removes your Convex records, marketplace listings/profiles, messages, local SQLite cache, and Clerk login.',
                }}
              />
            </View>
            <Text style={styles.sectionDesc}>
              {isPureWholesaler
                ? 'Your buyer profile, buy requests, and trade messages sync securely with Convex Cloud.'
                : 'Your tree counts, crop drafts, and care logs work offline in the grove and back up automatically when signal returns.'}
            </Text>

            {!isPureWholesaler && (
              <TouchableOpacity
                style={styles.syncActionBtn}
                onPress={() => void syncPendingToConvex()}
              >
                <Ionicons name="cloud-upload" size={16} color="#FFFFFF" />
                <Text style={styles.syncActionBtnText}>
                  Back Up Pending Orchard Logs ({pendingUploadCount})
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.offlineToggleBtn,
                !isPureWholesaler && { marginTop: 10 },
              ]}
              onPress={() => void handleExportData()}
            >
              <Ionicons
                name="download-outline"
                size={16}
                color={Colors.walnutGreen[800]}
              />
              <Text style={styles.offlineToggleText}>
                {isPureWholesaler
                  ? 'Export My Buyer Data (GDPR JSON)'
                  : 'Export My Orchard & Trade Data (GDPR JSON)'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.offlineToggleBtn}
              onPress={() => {
                setThemePreference('light');
                void signOutToOfflineMode();
              }}
            >
              <Ionicons
                name="log-out-outline"
                size={16}
                color={Colors.walnutShell[700]}
              />
              <Text style={styles.offlineToggleText}>
                {isPureWholesaler ? 'Log Out' : 'Log Out (Lock Orchard Menus)'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteDangerBtn}
              onPress={handleDeleteAccount}
            >
              <Ionicons
                name="trash-outline"
                size={16}
                color={isDark ? '#FCA5A5' : '#9B1C1C'}
              />
              <Text style={styles.deleteDangerBtnText}>
                Delete Account &amp; Data
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick How-To Guide, Help & Contact */}
        {isSignedIn && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Quick How-To Guide &amp; Help</Text>
            <Text style={styles.sectionDesc}>
              Review the animated onboarding walkthrough anytime, browse FAQs, or reach support.
            </Text>

            <TouchableOpacity
              accessibilityRole="button"
              style={styles.guidePrimaryBtn}
              onPress={openOnboardingTour}
            >
              <Ionicons name="play-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.guidePrimaryBtnText}>
                Replay Onboarding Slides (How-To Guide)
              </Text>
            </TouchableOpacity>

            <View style={styles.guideSecondaryRow}>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.guideSecondaryBtn}
                onPress={() => router.push('/help')}
              >
                <Ionicons
                  name="help-circle-outline"
                  size={18}
                  color={Colors.walnutGreen[900]}
                />
                <Text style={styles.guideSecondaryBtnText}>Help &amp; FAQ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.guideSecondaryBtn}
                onPress={() => router.push('/contact')}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={Colors.walnutGreen[900]}
                />
                <Text style={styles.guideSecondaryBtnText}>Contact &amp; Support</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* App Appearance & Theme (below Quick How-To Guide & Help) */}
        {isSignedIn && <ThemeModeSelectorCard />}

        <LegalLinksRow />
      </ScrollView>

      {autoSaveToast && (
        <View
          pointerEvents="none"
          style={[
            styles.autoSaveToast,
            autoSaveToast.type === 'error'
              ? styles.autoSaveToastError
              : styles.autoSaveToastSuccess,
          ]}
        >
          <Ionicons
            name={
              autoSaveToast.type === 'error'
                ? 'alert-circle'
                : 'checkmark-circle'
            }
            size={18}
            color="#FFFFFF"
          />
          <Text style={styles.autoSaveToastText}>{autoSaveToast.message}</Text>
        </View>
      )}

      {/* Cross-Platform Unsaved Changes Confirmation Modal */}
      <Modal
        visible={showUnsavedModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowUnsavedModal(false);
          setPendingNavAction(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="warning" size={22} color="#B45309" />
              <Text style={styles.modalTitle}>Unsaved Account Changes</Text>
            </View>
            <Text style={styles.modalDesc}>
              {isSignedIn
                ? 'You changed your account type, mobile number, or preferences without saving. Do you want to save and apply these changes now?'
                : 'You entered registration details without creating the account yet. Discard changes or keep editing?'}
            </Text>

            {isSignedIn && (
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                disabled={isSavingSettings}
                onPress={() => void handleSaveAccountSettings(true)}
              >
                <Text style={styles.modalPrimaryText}>
                  {isSavingSettings ? 'Saving...' : 'Save Changes & Leave'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.modalDangerBtn}
              onPress={() => {
                handleDiscardDrafts();
                setShowUnsavedModal(false);
                allowLeaveRef.current = true;
                const action = pendingNavAction;
                setPendingNavAction(null);
                if (action) {
                  navigation.dispatch(action);
                } else if (isPureWholesaler) {
                  router.replace('/(tabs)/marketplace');
                } else {
                  safeGoBack(router, isPureWholesaler ? '/(tabs)/marketplace' : '/(tabs)');
                }
              }}
            >
              <Text style={styles.modalDangerText}>Discard & Leave</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalSecondaryBtn}
              onPress={() => {
                setShowUnsavedModal(false);
                setPendingNavAction(null);
              }}
            >
              <Text style={styles.modalSecondaryText}>Keep Editing</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Cross-Platform Delete Account Confirmation Modal (Web, Android & iOS) */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isDeletingAccount) {
            setShowDeleteModal(false);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="trash" size={22} color="#DC2626" />
              <Text style={styles.modalTitle}>Delete Account &amp; All Data?</Text>
            </View>
            <Text style={styles.modalDesc}>
              This will permanently delete your WalnutIQ login, orchard fields,
              harvest batches, scans, care logs, marketplace records, password
              reset requests, and local offline data. This cannot be undone.
            </Text>

            {deleteError && (
              <View style={[styles.feedbackBox, styles.feedbackError]}>
                <View style={styles.feedbackRow}>
                  <Ionicons
                    name="alert-circle"
                    size={18}
                    color={isDark ? '#FCA5A5' : '#B91C1C'}
                  />
                  <Text style={[styles.feedbackText, styles.feedbackTextError]}>
                    {deleteError}
                  </Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              accessibilityRole="button"
              disabled={isDeletingAccount}
              style={[
                styles.modalDangerBtn,
                isDeletingAccount && { opacity: 0.7 },
              ]}
              onPress={() => void handleConfirmDeleteAccount()}
            >
              <Text style={styles.modalDangerText}>
                {isDeletingAccount
                  ? 'Deleting Account & Data...'
                  : 'Delete Permanently'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              disabled={isDeletingAccount}
              style={styles.modalSecondaryBtn}
              onPress={() => setShowDeleteModal(false)}
            >
              <Text style={styles.modalSecondaryText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: Colors.walnutGreen[50],
    },
    container: {
      flex: 1,
    },
    content: {
      padding: 16,
      paddingBottom: 40,
    },
    topRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    backBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.surface.card,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      gap: 6,
    },
    backBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.walnutGreen[200],
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      gap: 5,
    },
    statusPillOffline: {
      backgroundColor: Colors.walnutShell[100],
    },
    statusPillText: {
      fontSize: 10,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    title: {
      fontSize: 22,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    subtitle: {
      fontSize: 12,
      color: Colors.text.secondary,
      marginTop: 4,
      marginBottom: 16,
      lineHeight: 18,
    },
    profileCard: {
      backgroundColor: Colors.walnutGreen[200],
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[400],
      marginBottom: 14,
    },
    profileTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },
    profileEditBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      borderWidth: 1,
    },
    profileEditBtnAmber: {
      backgroundColor: '#D97706',
      borderColor: '#B45309',
    },
    profileDoneBtn: {
      backgroundColor: Colors.walnutGreen[700],
      borderColor: Colors.walnutGreen[800],
    },
    profileEditBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    avatarCircle: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: Colors.walnutGreen[700],
      alignItems: 'center',
      justifyContent: 'center',
    },
    profileName: {
      fontSize: 15,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    profileEmail: {
      fontSize: 12,
      fontWeight: '600',
      color: Colors.walnutGreen[800],
      marginTop: 2,
    },
    profileMeta: {
      fontSize: 11,
      color: Colors.text.secondary,
      marginTop: 2,
    },
    noticeBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.walnutGreen[100],
      borderRadius: 12,
      padding: 11,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[400],
      gap: 8,
      marginBottom: 14,
    },
    noticeText: {
      flex: 1,
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[900],
      lineHeight: 17,
    },
    sectionCard: {
      backgroundColor: Colors.surface.card,
      borderRadius: 16,
      padding: 15,
      borderWidth: 1,
      borderColor: Colors.surface.border,
      marginBottom: 14,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
      marginBottom: 4,
    },
    sectionDesc: {
      fontSize: 12,
      color: Colors.text.secondary,
      lineHeight: 17,
      marginBottom: 12,
    },
    googleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.walnutGreen[700],
      paddingVertical: 13,
      borderRadius: 12,
      gap: 8,
    },
    googleBtnText: {
      fontSize: 13,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    inputLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: Colors.walnutGreen[800],
      marginBottom: 4,
    },
    input: {
      backgroundColor: Colors.walnutGreen[50],
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 13,
      color: Colors.walnutGreen[900],
      marginBottom: 10,
    },
    emailBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.walnutShell[500],
      paddingVertical: 13,
      borderRadius: 12,
      gap: 8,
      marginTop: 2,
    },
    emailBtnText: {
      fontSize: 13,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    syncActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.walnutGreen[600],
      paddingVertical: 12,
      borderRadius: 10,
      gap: 6,
    },
    syncActionBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    offlineToggleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.walnutShell[50],
      borderWidth: 1,
      borderColor: Colors.walnutShell[200],
      paddingVertical: 10,
      borderRadius: 10,
      gap: 6,
      marginTop: 10,
    },
    offlineToggleText: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutShell[700],
    },
    prefSubheading: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
      marginBottom: 8,
    },
    levelRow: {
      gap: 8,
      marginBottom: 14,
    },
    levelBtn: {
      padding: 10,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: Colors.walnutShell[200],
      backgroundColor: Colors.walnutShell[50],
    },
    levelBtnActive: {
      borderColor: Colors.walnutGreen[700],
      backgroundColor: Colors.walnutGreen[50],
    },
    levelBtnTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.walnutShell[700],
      marginBottom: 2,
    },
    levelBtnTitleActive: {
      color: Colors.walnutGreen[900],
    },
    levelBtnDesc: {
      fontSize: 11,
      color: Colors.walnutShell[500],
    },
    pushToggleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    pushPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.walnutShell[200],
      backgroundColor: Colors.walnutShell[100],
    },
    pushPillActive: {
      borderColor: Colors.walnutGreen[700],
      backgroundColor: Colors.walnutGreen[700],
    },
    pushPillText: {
      fontSize: 11,
      fontWeight: '800',
      color: Colors.walnutShell[700],
    },
    pushPillTextActive: {
      color: '#FFFFFF',
    },
    topicWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    topicChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: Colors.walnutShell[200],
      backgroundColor: Colors.surface.card,
    },
    topicChipActive: {
      borderColor: Colors.walnutGreen[600],
      backgroundColor: Colors.walnutGreen[50],
    },
    topicChipText: {
      fontSize: 11,
      fontWeight: '600',
      color: Colors.walnutShell[700],
    },
    topicChipTextActive: {
      color: Colors.walnutGreen[900],
      fontWeight: '800',
    },
    recoveryCard: {
      backgroundColor: isDark ? '#2A2112' : '#FFF7E6',
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: isDark ? '#8C6223' : '#E5B869',
      marginBottom: 14,
      gap: 6,
    },
    recoveryTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: isDark ? '#FCD34D' : '#7A4B07',
    },
    recoveryCode: {
      fontSize: 18,
      fontWeight: '900',
      color: isDark ? '#FEF3C7' : '#25421B',
      letterSpacing: 1.5,
    },
    recoveryNote: {
      fontSize: 11,
      color: isDark ? '#E5C38A' : '#6E5023',
      lineHeight: 16,
    },
    recoveryDoneBtn: {
      alignSelf: 'flex-start',
      backgroundColor: Colors.walnutGreen[700],
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    recoveryDoneText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
    },
    modeSwitchRow: {
      flexDirection: 'row',
      gap: 6,
      marginBottom: 10,
    },
    modePill: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: Colors.walnutShell[100],
      alignItems: 'center',
    },
    modePillActive: {
      backgroundColor: Colors.walnutGreen[700],
    },
    modePillText: {
      fontSize: 11,
      fontWeight: '800',
      color: Colors.walnutShell[700],
    },
    modePillTextActive: {
      color: '#FFFFFF',
    },
    roleRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 4,
      marginBottom: 8,
    },
    roleCard: {
      flex: 1,
      padding: 10,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: Colors.walnutShell[200],
      backgroundColor: Colors.surface.card,
    },
    roleCardActive: {
      borderColor: Colors.walnutGreen[700],
      backgroundColor: Colors.walnutGreen[50],
    },
    roleTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    roleDesc: {
      fontSize: 10,
      color: Colors.text.secondary,
      marginTop: 3,
      lineHeight: 14,
    },
    optInRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 8,
    },
    optInText: {
      flex: 1,
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[900],
    },
    unsavedBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: isDark ? '#33240B' : '#FEF3C7',
      borderWidth: 1,
      borderColor: '#F59E0B',
      borderRadius: 12,
      padding: 10,
      marginBottom: 12,
    },
    unsavedBannerText: {
      flex: 1,
      fontSize: 12,
      fontWeight: '700',
      color: isDark ? '#FCD34D' : '#92400E',
      lineHeight: 17,
    },
    saveBtnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 6,
    },
    resetDraftBtn: {
      paddingHorizontal: 14,
      paddingVertical: 13,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.walnutShell[200],
      backgroundColor: Colors.walnutShell[50],
    },
    resetDraftBtnText: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.walnutShell[700],
    },
    feedbackBox: {
      marginTop: 12,
      padding: 12,
      borderRadius: 10,
      borderWidth: 1.5,
    },
    feedbackError: {
      backgroundColor: isDark ? '#3A1515' : '#FEF2F2',
      borderColor: '#DC2626',
    },
    feedbackSuccess: {
      backgroundColor: isDark ? '#12311E' : '#DCFCE7',
      borderColor: '#4ADE80',
    },
    feedbackRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    feedbackText: {
      flex: 1,
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[900],
      lineHeight: 17,
    },
    feedbackTextError: {
      color: isDark ? '#FCA5A5' : '#991B1B',
    },
    orDividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 14,
      marginBottom: 10,
    },
    orDividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: Colors.surface.border,
    },
    orDividerText: {
      fontSize: 11,
      fontWeight: '800',
      color: Colors.text.muted,
    },
    googleInlineBox: {
      gap: 6,
    },
    googleInlineLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.text.secondary,
    },
    deleteDangerBtn: {
      marginTop: 10,
      borderRadius: 10,
      paddingVertical: 11,
      paddingHorizontal: 14,
      backgroundColor: isDark ? '#3A1515' : '#FDECEC',
      borderWidth: 1,
      borderColor: isDark ? '#7F1D1D' : '#F5C2C7',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    deleteDangerBtnText: {
      color: isDark ? '#FCA5A5' : '#9B1C1C',
      fontSize: 12,
      fontWeight: '800',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(17, 24, 15, 0.55)',
      justifyContent: 'center',
      padding: 20,
    },
    modalCard: {
      backgroundColor: Colors.surface.card,
      borderRadius: 16,
      padding: 18,
      gap: 10,
    },
    modalTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    modalDesc: {
      fontSize: 13,
      color: Colors.text.secondary,
      lineHeight: 19,
    },
    modalPrimaryBtn: {
      backgroundColor: Colors.walnutGreen[700],
      paddingVertical: 12,
      borderRadius: 12,
      alignItems: 'center',
    },
    modalPrimaryText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },
    modalDangerBtn: {
      backgroundColor: isDark ? '#3A1515' : '#FEE2E2',
      borderWidth: 1,
      borderColor: isDark ? '#7F1D1D' : '#FCA5A5',
      paddingVertical: 11,
      borderRadius: 12,
      alignItems: 'center',
    },
    modalDangerText: {
      color: isDark ? '#FCA5A5' : '#991B1B',
      fontSize: 13,
      fontWeight: '800',
    },
    modalSecondaryBtn: {
      backgroundColor: Colors.walnutGreen[50],
      borderWidth: 1,
      borderColor: Colors.surface.border,
      paddingVertical: 11,
      borderRadius: 12,
      alignItems: 'center',
    },
    modalSecondaryText: {
      color: Colors.walnutGreen[900],
      fontSize: 13,
      fontWeight: '700',
    },
    inputError: {
      borderColor: '#DC2626',
      borderWidth: 2,
      backgroundColor: isDark ? '#321414' : '#FEF2F2',
    },
    fieldErrorText: {
      fontSize: 11,
      fontWeight: '700',
      color: isDark ? '#FCA5A5' : '#B91C1C',
      marginTop: -6,
      marginBottom: 8,
    },
    guidePrimaryBtn: {
      minHeight: 48,
      backgroundColor: Colors.walnutGreen[700],
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginBottom: 8,
    },
    guidePrimaryBtnText: {
      fontSize: 13,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    guideSecondaryRow: {
      flexDirection: 'row',
      gap: 8,
    },
    guideSecondaryBtn: {
      flex: 1,
      minHeight: 48,
      backgroundColor: Colors.walnutGreen[50],
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[300],
      paddingVertical: 12,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    guideSecondaryBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    forgotToggleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      marginTop: 12,
      paddingVertical: 8,
    },
    forgotToggleText: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.walnutGreen[800],
      textDecorationLine: 'underline',
    },
    forgotBox: {
      marginTop: 8,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[300],
      backgroundColor: Colors.walnutGreen[50],
      gap: 6,
    },
    forgotTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    forgotDesc: {
      fontSize: 12,
      color: Colors.text.secondary,
      lineHeight: 17,
      marginBottom: 4,
    },
    whatsappBtn: {
      minHeight: 48,
      backgroundColor: '#15803D',
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginTop: 6,
    },
    autoSaveToast: {
      position: Platform.OS === 'web' ? ('fixed' as any) : 'absolute',
      bottom: 24,
      left: 16,
      right: 16,
      zIndex: 9999,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: 12,
      elevation: 10,
    },
    autoSaveToastSuccess: {
      backgroundColor: Colors.walnutGreen[800],
    },
    autoSaveToastError: {
      backgroundColor: '#B91C1C',
    },
    autoSaveToastText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },
    labelWithHelpRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 5,
    },
    fieldHelperText: {
      fontSize: 11,
      color: Colors.text.muted,
      marginTop: -6,
      marginBottom: 8,
    },
    careSummaryBox: {
      backgroundColor: Colors.walnutGreen[50],
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      borderRadius: 12,
      padding: 12,
      gap: 8,
    },
    careSummaryRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
    },
    careSummaryLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.text.secondary,
    },
    careSummaryValue: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    cardCornerEditRow: {
      marginTop: 12,
      alignItems: 'flex-end',
    },
  });
