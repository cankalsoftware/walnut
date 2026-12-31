import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();
import {
  ClerkProvider,
  useAuth,
  useOAuth,
  useSignIn,
  useSignUp,
  useUser,
} from '@clerk/expo';
import {
  ConvexReactClient,
  useAction,
  useConvex,
  useConvexAuth,
  useMutation,
  useQuery,
} from 'convex/react';
import { anyApi } from 'convex/server';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import {
  computePayloadHash,
  ConnectionQuality,
  evaluateStaleUnsyncedWarning,
  generateOfflineRecordId,
  LOCAL_RETENTION_DAYS,
  LocalCachedRecord,
  purgeExpiredSyncedCache,
  runSequentialSyncQueue,
  SingleSyncAckResult,
  StaleUnsyncedWarningState,
} from '../services/offlineSyncService';
import {
  detectConnectionQuality,
  formatConnectionQualityLabel,
  isStrongConnectionForSync,
  subscribeConnectionQuality,
} from '../services/networkQualityService';
import { fetchSanitizedImageBlob } from '../services/photoUploadSanitizer';
import {
  hasCompletedOnboardingTour,
  markOnboardingTourCompleted,
} from '../services/onboardingTourService';
import { getLaunchRingFlags } from '../config/launchRing';
import {
  clearAllSqliteCache,
  countPendingRecordsInSqlite,
  deleteMarketplaceDraftInSqlite,
  deleteSyncedRecordInSqlite,
  getLastSqliteWriteError,
  getNextPendingRecordInSqlite,
  insertOfflineRecordToSqlite,
  loadMarketplaceDraftsFromSqlite,
  loadOfflineCacheFromSqlite,
  markMarketplaceDraftSyncedInSqlite,
  markRecordInFlightInSqlite,
  markRecordNeedsReviewInSqlite,
  markRecordPendingRetryInSqlite,
  markSingleRecordSyncedInSqlite,
  MarketplaceDraftRecord,
  purgeExpiredSyncedInSqlite,
  purgeLegacySyncedInSqlite,
  recoverStaleInFlightRecordsInSqlite,
  upsertMarketplaceDraftInSqlite,
} from '../services/sqliteCache';
import { type CloudHarvestBatchInput } from '../domain/contracts/harvestCsv';
import {
  type AuthActionResult,
  classifyAuthErrorField,
  MIN_AUTH_PASSWORD_LENGTH,
  normalizeAuthErrorMessage,
  normalizeMobilePhoneWithPlus,
  toClerkPhoneUsername,
} from '../domain/auth/authValidation';
import {
  BoundaryPin,
  buildFieldSections,
  DEFAULT_TREE_SPACING_METERS,
} from '../utils/orchardGeometry';
import {
  MapTileProviderId,
  normalizeMapProviderId,
} from '../utils/mapTileProviders';
import {
  CareTask,
  INITIAL_CARE_TASKS,
  INITIAL_TREES,
  TUYA_SENSOR_NODES,
  TuyaSensorNode,
  WalnutTree,
} from '../data/walnutLifecycle';
import {
  applyLiveWeatherToSensors,
  fetchLiveOrchardWeather,
  geocodeOrchardLocation,
  OrchardLiveWeatherSnapshot,
  WeatherProviderMode,
} from '../services/weatherApiService';
import {
  AccountType,
  CurrencyCode,
  CropForm,
  DEMO_BUY_REQUESTS,
  DEMO_MARKETPLACE_LISTINGS,
  DEMO_MARKET_PULSE,
  DEMO_WHOLESALERS,
  DryingMethod,
  KernelGrade,
  LoadingLogistics,
  LotStage,
  MarketplaceListingItem,
  MarketplaceMessageItem,
  MarketplaceThreadItem,
  MarketPulseItem,
  PackagingType,
  PhotoSlotKey,
  RoleGroupMessageItem,
  TrustFeedbackPublicItem,
  WholesalerBuyRequestItem,
  WholesalerDirectoryItem,
} from '../data/marketplaceDemo';
import type { SyncAckResult } from '../../convex/sync';

/**
 * Expo SecureStore Token Cache for Clerk Authentication on Android & iOS
 */
export const clerkTokenCache = {
  async getToken(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web') return null;
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async saveToken(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === 'web') return;
      await SecureStore.setItemAsync(key, value);
    } catch {
      // Ignore storage errors in restricted environments
    }
  },
};

export type GrowerExperienceLevel = 'beginner' | 'experienced' | 'expert';

export const DEFAULT_NOTIFICATION_TOPICS = [
  'weather',
  'fertilizing',
  'blight_pest',
  'seminars_expo',
  'maintenance',
  'news',
] as const;

export interface GrowerUserProfile {
  clerkId: string;
  displayName: string;
  email: string;
  phone: string;
  whatsapp?: string;
  authProvider: 'google' | 'email' | 'phone';
  accountType: AccountType;
  enableOrchardTools: boolean;
  isMarketplaceOnboardingComplete: boolean;
  isWholesalerProfileComplete: boolean;
  trustedSellerCount: number;
  trustedBuyerCount: number;
  region: string;
  orchardName: string;
  experienceLevel: GrowerExperienceLevel;
  notificationTopics: string[];
  pushNotificationsEnabled: boolean;
}

export interface OrchardCareSetup {
  soilType: 'loam' | 'clay' | 'sandy';
  locationZone: string;
  irrigationIntervalDays: number;
  targetSoilMoisturePct: number;
  chillHoursTarget: number;
  isCustomizedByUser: boolean;
}

export type QuadrantId = string;

export interface QuadrantSample {
  quadrantId: QuadrantId;
  allocatedTrees?: number;
  sampledTreeLabel: string;
  scannedNutsPerTree: number;
  estimatedWeightKgPerTree: number;
  note: string;
  evidenceCount: number;
  evidenceLocalUris: string[];
  updatedAtMs: number;
}

export interface OrchardFieldBlock {
  id: string;
  name: string;
  locationName?: string;
  variety: WalnutTree['variety'];
  plantedYear: number;
  treeCount: number;
  areaHectares: number;
  canopyDensity: 'open' | 'standard' | 'dense';
  seasonYear: number;
  latitude?: number;
  longitude?: number;
  treeSpacingMeters?: number;
  boundaryPins?: BoundaryPin[];
  fieldNote: string;
  quadrants: QuadrantSample[];
}

export interface CareFeedItem {
  _id: string;
  title: string;
  body: string;
  category: string;
  createdAtMs: number;
}

export interface PublishCropListingInput {
  listingId?: string;
  localDraftId?: string;
  orchardFieldLocalId?: string;
  title: string;
  description: string;
  variety: string;
  lotStage: LotStage;
  form: CropForm;
  availableKg: number;
  minOrderKg?: number;
  avgDiameterMm?: number;
  kernelGrade: KernelGrade;
  moisturePct?: number;
  packagingType: PackagingType;
  dryingMethod: DryingMethod;
  loadingLogistics: LoadingLogistics;
  pricingMode: 'fixed_per_kg' | 'contact_for_quote';
  pricePerKg?: number;
  currency: CurrencyCode;
  region: string;
  rawLat?: number;
  rawLng?: number;
  contactPhone?: string;
  contactWhatsapp?: string;
  contactEmail?: string;
  showPhone: boolean;
  showWhatsapp: boolean;
  showEmail: boolean;
  allowInAppChat: boolean;
  photoUris: Array<{ slotKey: PhotoSlotKey; localUri: string; storageId?: string }>;
}

export interface WholesalerProfileInput {
  companyName: string;
  contactName: string;
  region: string;
  rawLat?: number;
  rawLng?: number;
  bio: string;
  howWeWork: string;
  preferredVarieties: string[];
  minPurchaseKg?: number;
  maxPurchaseKg?: number;
  phone?: string;
  whatsapp?: string;
  email?: string;
  showPhone: boolean;
  showWhatsapp: boolean;
  showEmail: boolean;
  allowInAppChat: boolean;
}

export interface BuyRequestInput {
  requestId?: string;
  title: string;
  variety: string;
  form: CropForm;
  kernelGrade?: KernelGrade;
  minDiameterMm?: number;
  targetKg: number;
  targetPricePerKg?: number;
  currency: CurrencyCode;
  region: string;
  note: string;
  status: 'active' | 'closed';
}

const makeDefaultQuadrants = (seedNuts = 0): QuadrantSample[] => [
  {
    quadrantId: 'NW',
    sampledTreeLabel: 'NW Sample Tree #1',
    scannedNutsPerTree: seedNuts,
    estimatedWeightKgPerTree: Number((seedNuts * 0.013).toFixed(1)),
    note: '',
    evidenceCount: 0,
    evidenceLocalUris: [],
    updatedAtMs: Date.now(),
  },
  {
    quadrantId: 'NE',
    sampledTreeLabel: 'NE Sample Tree #1',
    scannedNutsPerTree: seedNuts > 0 ? seedNuts + 18 : 0,
    estimatedWeightKgPerTree: Number(
      ((seedNuts > 0 ? seedNuts + 18 : 0) * 0.013).toFixed(1)
    ),
    note: '',
    evidenceCount: 0,
    evidenceLocalUris: [],
    updatedAtMs: Date.now(),
  },
  {
    quadrantId: 'SW',
    sampledTreeLabel: 'SW Sample Tree #1',
    scannedNutsPerTree: seedNuts > 0 ? Math.max(0, seedNuts - 12) : 0,
    estimatedWeightKgPerTree: Number(
      (Math.max(0, seedNuts > 0 ? seedNuts - 12 : 0) * 0.013).toFixed(1)
    ),
    note: '',
    evidenceCount: 0,
    evidenceLocalUris: [],
    updatedAtMs: Date.now(),
  },
  {
    quadrantId: 'SE',
    sampledTreeLabel: 'SE Sample Tree #1',
    scannedNutsPerTree: seedNuts > 0 ? seedNuts + 6 : 0,
    estimatedWeightKgPerTree: Number(
      ((seedNuts > 0 ? seedNuts + 6 : 0) * 0.013).toFixed(1)
    ),
    note: '',
    evidenceCount: 0,
    evidenceLocalUris: [],
    updatedAtMs: Date.now(),
  },
];

const INITIAL_FIELDS: OrchardFieldBlock[] = [
  {
    id: 'field-north-01',
    name: 'North Block • Main Chandler',
    locationName: 'Tavas 1 • Main Road',
    variety: 'Chandler',
    plantedYear: 2019,
    treeCount: 120,
    areaHectares: 2.5,
    canopyDensity: 'standard',
    seasonYear: new Date().getFullYear(),
    latitude: 38.5449,
    longitude: -121.7405,
    fieldNote: 'Drip irrigated • 4-quadrant annual yield baseline',
    quadrants: makeDefaultQuadrants(410),
  },
  {
    id: 'field-south-02',
    name: 'South Slope • Howard Mix',
    locationName: 'Tavas 2 • South Slope',
    variety: 'Howard',
    plantedYear: 2021,
    treeCount: 80,
    areaHectares: 1.6,
    canopyDensity: 'open',
    seasonYear: 2026,
    latitude: 38.5412,
    longitude: -121.7378,
    fieldNote: 'Year 5 onset block • verify spring blight moisture',
    quadrants: makeDefaultQuadrants(175),
  },
  {
    id: 'field-west-03',
    name: 'West Nursery • Young Chandler',
    locationName: 'Tavas 3 • West Nursery',
    variety: 'Chandler',
    plantedYear: 2024,
    treeCount: 60,
    areaHectares: 1.2,
    canopyDensity: 'open',
    seasonYear: 2026,
    latitude: 38.5465,
    longitude: -121.7432,
    fieldNote: 'Year 2 non-bearing establishment • 0 nuts until Years 4–5',
    quadrants: makeDefaultQuadrants(0),
  },
];

export interface RecordedCameraScan {
  id: string;
  fieldId: string;
  fieldName: string;
  quadrantId: QuadrantId;
  treeName: string;
  variety: string;
  mode: 'canopy' | 'ground' | 'growth';
  detectedInFrame: number;
  estimatedTreeNuts: number;
  estimatedTreeKg: number;
  avgNutDiameterMm: number;
  recordedAtMs: number;
}

const INITIAL_RECORDED_SCANS: RecordedCameraScan[] = [
  {
    id: 'scan-seed-1',
    fieldId: 'field-north-01',
    fieldName: 'North Block • Main Chandler',
    quadrantId: 'NW',
    treeName: 'Tree #01 • North Grove',
    variety: 'Chandler',
    mode: 'canopy',
    detectedInFrame: 64,
    estimatedTreeNuts: 410,
    estimatedTreeKg: 5.3,
    avgNutDiameterMm: 36.4,
    recordedAtMs: Date.now() - 2 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'scan-seed-2',
    fieldId: 'field-north-01',
    fieldName: 'North Block • Main Chandler',
    quadrantId: 'NE',
    treeName: 'Tree #02 • Creek Side',
    variety: 'Chandler',
    mode: 'canopy',
    detectedInFrame: 72,
    estimatedTreeNuts: 428,
    estimatedTreeKg: 5.6,
    avgNutDiameterMm: 36.8,
    recordedAtMs: Date.now() - 26 * 60 * 60 * 1000,
  },
  {
    id: 'scan-seed-3',
    fieldId: 'field-south-02',
    fieldName: 'South Slope • Howard Mix',
    quadrantId: 'SW',
    treeName: 'Tree #03 • Sunny Slope',
    variety: 'Howard',
    mode: 'growth',
    detectedInFrame: 44,
    estimatedTreeNuts: 163,
    estimatedTreeKg: 2.1,
    avgNutDiameterMm: 35.0,
    recordedAtMs: Date.now() - 18 * 60 * 60 * 1000,
  },
];

export interface WalnutCloudContextValue {
  isCloudConfigured: boolean;
  isSignedIn: boolean;
  isOnlineSyncReady: boolean;
  userProfile: GrowerUserProfile;
  lastRecoveryCode: string | null;
  clearLastRecoveryCode: () => void;
  trees: WalnutTree[];
  addOrchardTree: (name: string, variety: WalnutTree['variety']) => void;
  careTasks: CareTask[];
  toggleCareTask: (taskId: string) => void;
  toggleCareTaskPushAlert: (taskId: string) => void;
  overdueAlertDismissed: boolean;
  dismissOverdueAlert: () => void;
  archivedNotificationIds: string[];
  archiveMobileNotification: (id: string) => void;
  archiveAllMobileNotifications: (ids: string[]) => void;
  restoreArchivedMobileNotification: (id: string) => void;
  recordedScans: RecordedCameraScan[];
  recordCameraScanToStatistics: (
    input: Omit<RecordedCameraScan, 'id' | 'recordedAtMs'>
  ) => Promise<void>;
  sensors: TuyaSensorNode[];
  toggleSensorFrontDisplay: (sensorId: string) => void;
  setSensorTestStatus: (
    sensorId: string,
    status: TuyaSensorNode['statusLabel']
  ) => void;
  liveWeather: OrchardLiveWeatherSnapshot | null;
  isFetchingWeather: boolean;
  weatherProviderMode: WeatherProviderMode;
  setWeatherProviderMode: (mode: WeatherProviderMode) => void;
  mapProvider: MapTileProviderId;
  setMapProvider: (provider: MapTileProviderId) => void;
  refreshOrchardLiveWeather: (custom?: {
    query?: string;
    latitude?: number;
    longitude?: number;
    provider?: WeatherProviderMode;
  }) => Promise<void>;
  fields: OrchardFieldBlock[];
  addOrchardField: (
    field: Omit<OrchardFieldBlock, 'id' | 'quadrants'>
  ) => Promise<string>;
  updateOrchardField: (
    fieldId: string,
    patch: Partial<Omit<OrchardFieldBlock, 'id'>>
  ) => Promise<void>;
  updateQuadrantSample: (
    fieldId: string,
    quadrantId: QuadrantId,
    patch: Partial<QuadrantSample>
  ) => Promise<void>;
  attachQuadrantEvidenceBlob: (
    fieldId: string,
    quadrantId: QuadrantId,
    photoUri: string
  ) => Promise<void>;
  careSetup: OrchardCareSetup;
  updateCareSetup: (patch: Partial<OrchardCareSetup>) => void;
  resetCareSetupToDefaults: () => void;
  updateGrowerPreferences: (patch: {
    experienceLevel?: GrowerExperienceLevel;
    notificationTopics?: string[];
    pushNotificationsEnabled?: boolean;
  }) => Promise<void>;
  publishedCareBanner: string | null;
  careFeed: CareFeedItem[];
  localCache: LocalCachedRecord[];
  marketplaceDrafts: MarketplaceDraftRecord[];
  syncMode: 'auto' | 'manual';
  setSyncMode: (mode: 'auto' | 'manual') => void;
  pendingUploadCount: number;
  unsyncedLocalCount: number;
  staleUnsyncedWarning: StaleUnsyncedWarningState;
  showStaleUnsyncedModal: boolean;
  dismissStaleUnsyncedModal: () => void;
  showOnboardingTour: boolean;
  openOnboardingTour: () => void;
  closeOnboardingTour: () => void;
  cloudHarvestBatches: CloudHarvestBatchInput[];
  fetchCloudHarvestBatches: () => Promise<CloudHarvestBatchInput[]>;
  eligibleForPurgeCount: number;
  lastSyncMessage: string | null;
  signInWithGoogle: () => Promise<AuthActionResult>;
  signInWithEmail: (
    email: string,
    password?: string,
    displayName?: string
  ) => Promise<AuthActionResult>;
  registerWithPhone: (params: {
    displayName: string;
    phone: string;
    password: string;
    email?: string;
    accountType: AccountType;
    enableOrchardTools?: boolean;
  }) => Promise<AuthActionResult>;
  signInWithPhone: (phone: string, password: string) => Promise<AuthActionResult>;
  requestPasswordResetHelp: (params: {
    phone: string;
    channel: 'in_app' | 'whatsapp';
    note?: string;
  }) => Promise<AuthActionResult>;
  completeMarketplaceOnboarding: (params: {
    displayName: string;
    phone: string;
    whatsapp?: string;
    email?: string;
    accountType: AccountType;
    enableOrchardTools?: boolean;
  }) => Promise<boolean>;
  setEnableOrchardTools: (enabled: boolean) => Promise<void>;
  saveAccountSettings: (params: {
    displayName: string;
    phone: string;
    whatsapp?: string;
    email?: string;
    accountType: AccountType;
    enableOrchardTools: boolean;
    experienceLevel?: GrowerExperienceLevel;
    notificationTopics?: string[];
    pushNotificationsEnabled?: boolean;
  }) => Promise<{ ok: boolean; error?: string; recoveryCode?: string }>;
  signOutToOfflineMode: () => Promise<void>;
  deleteAccountAndData: () => Promise<boolean>;
  syncPendingToConvex: () => Promise<{ syncedCount: number }>;
  runFourteenDayAutoPurge: () => { purgedCount: number; freedMb: number };
  connectionQuality: ConnectionQuality;
  addOfflineFieldRecord: (
    recordType: LocalCachedRecord['recordType'],
    title: string,
    sizeKb?: number,
    options?: {
      orchardFieldId?: string;
      payloadJson?: string;
    }
  ) => void;
  addOfflineHarvestBatch: (params: {
    orchardFieldId?: string;
    lotCode: string;
    variety: string;
    weightKg: number;
    moisturePct?: number;
    hullSplitPct?: number;
    notes?: string;
  }) => void;
  // Marketplace state & actions
  marketplaceListings: MarketplaceListingItem[];
  myListings: MarketplaceListingItem[];
  wholesalers: WholesalerDirectoryItem[];
  myWholesalerProfile: WholesalerProfileInput | null;
  buyRequests: WholesalerBuyRequestItem[];
  marketplaceThreads: MarketplaceThreadItem[];
  activeThreadId: string | null;
  setActiveThreadId: (threadId: string | null) => void;
  activeThreadMessages: MarketplaceMessageItem[];
  roleGroupMessages: RoleGroupMessageItem[];
  marketPulse: MarketPulseItem[];
  inspectingUserId: string | null;
  setInspectingUserId: (userId: string | null) => void;
  inspectingTrustFeedback: TrustFeedbackPublicItem[];
  publishOrUpdateCropListing: (input: PublishCropListingInput) => Promise<string | null>;
  saveOfflineCropDraft: (
    input: PublishCropListingInput,
    draftState: 'EDITING' | 'QUEUED_PUBLISH'
  ) => string;
  deleteOfflineCropDraft: (localDraftId: string) => void;
  syncPendingMarketplaceDrafts: () => Promise<{ syncedCount: number }>;
  updateListingStatus: (
    listingId: string,
    status: 'active' | 'negotiating' | 'sold' | 'archived'
  ) => Promise<void>;
  saveWholesalerBuyerProfile: (input: WholesalerProfileInput) => Promise<boolean>;
  saveWholesalerBuyRequest: (input: BuyRequestInput) => Promise<void>;
  openOrCreateB2BThread: (params: {
    listingId?: string;
    buyRequestId?: string;
    counterpartyUserId: string;
  }) => Promise<string | null>;
  revealContactAndStartThread: (params: {
    listingId?: string;
    counterpartyUserId: string;
  }) => Promise<{
    threadId: string | null;
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
  } | null>;
  sendB2BMessage: (threadId: string, body: string) => Promise<void>;
  sendB2BStructuredAction: (
    threadId: string,
    payload:
      | { kind: 'sample_request'; sampleWeightKg: number; addressNote: string }
      | {
          kind: 'price_offer';
          quantityKg: number;
          pricePerKg: number;
          currency: CurrencyCode;
          pickupWindow: string;
        }
      | {
          kind: 'exact_gps_pin';
          latitude: number;
          longitude: number;
          fieldLabel: string;
        }
  ) => Promise<void>;
  postRoleGroupMessage: (text: string) => Promise<void>;
  awardCounterpartyBadge: (params: {
    threadId: string;
    recipientUserId: string;
    badgeType: 'trusted_seller' | 'trusted_buyer';
    comment: string;
  }) => Promise<boolean>;
  submitBadgeDispute: (feedbackId: string, disputeReason: string) => Promise<void>;
  submitContentReport: (params: {
    targetType:
      | 'listing'
      | 'wholesaler_profile'
      | 'buy_request'
      | 'thread_message'
      | 'group_message';
    targetId: string;
    reportedUserId: string;
    reason: string;
  }) => Promise<void>;
  blockUserAccount: (targetUserId: string) => Promise<void>;
}

const DEFAULT_CARE_SETUP: OrchardCareSetup = {
  soilType: 'loam',
  locationZone: 'Zone 8b • Temperate Orchard',
  irrigationIntervalDays: 7,
  targetSoilMoisturePct: 65,
  chillHoursTarget: 800,
  isCustomizedByUser: false,
};

const DEFAULT_PROFILE: GrowerUserProfile = {
  clerkId: 'user_walnutiq_grower_01',
  displayName: 'Orchard Grower',
  email: '',
  phone: '',
  authProvider: 'phone',
  accountType: 'producer',
  enableOrchardTools: false,
  isMarketplaceOnboardingComplete: false,
  isWholesalerProfileComplete: false,
  trustedSellerCount: 0,
  trustedBuyerCount: 0,
  region: 'Central Valley / Zone 8b',
  orchardName: 'My Walnut Orchard',
  experienceLevel: 'experienced',
  notificationTopics: [...DEFAULT_NOTIFICATION_TOPICS],
  pushNotificationsEnabled: true,
};

const WalnutCloudContext = createContext<WalnutCloudContextValue | undefined>(
  undefined
);

function generateRecoveryCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () =>
    Array.from({ length: 4 }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length))
    ).join('');
  return `WQ-${seg()}-${seg()}`;
}

function normalizePhoneDigits(raw: string): string {
  return normalizeMobilePhoneWithPlus(raw);
}

const rawConvexUrl = process.env.EXPO_PUBLIC_CONVEX_URL ?? '';
const rawClerkKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

const hasLiveConvexAndClerkKeys =
  Boolean(rawConvexUrl) &&
  !rawConvexUrl.includes('your-project-name') &&
  Boolean(rawClerkKey) &&
  !rawClerkKey.includes('your_clerk_publishable_key');

const convexClient = hasLiveConvexAndClerkKeys
  ? new ConvexReactClient(rawConvexUrl)
  : null;

function useOrchardCareAndScanState(params: {
  fields: OrchardFieldBlock[];
  careSetup: OrchardCareSetup;
  setFields: React.Dispatch<React.SetStateAction<OrchardFieldBlock[]>>;
  setTrees: React.Dispatch<React.SetStateAction<WalnutTree[]>>;
  onAddOfflineScanRecord: (title: string, sizeKb?: number) => void;
  onSyncField?: (field: OrchardFieldBlock) => Promise<void>;
  setLastSyncMessage: (msg: string | null) => void;
}) {
  const [careTasks, setCareTasks] = useState<CareTask[]>(INITIAL_CARE_TASKS);
  const [recordedScans, setRecordedScans] = useState<RecordedCameraScan[]>(
    INITIAL_RECORDED_SCANS
  );
  const [sensors, setSensors] = useState<TuyaSensorNode[]>(TUYA_SENSOR_NODES);
  const [liveWeather, setLiveWeather] =
    useState<OrchardLiveWeatherSnapshot | null>(null);
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);
  const [weatherProviderMode, setWeatherProviderMode] =
    useState<WeatherProviderMode>('auto_nokey');
  const [mapProvider, setMapProvider] =
    useState<MapTileProviderId>('esri_satellite');
  const [overdueAlertDismissed, setOverdueAlertDismissed] = useState(false);
  const [archivedNotificationIds, setArchivedNotificationIds] = useState<string[]>([]);

  const dismissOverdueAlert = () => setOverdueAlertDismissed(true);
  const archiveMobileNotification = (id: string) =>
    setArchivedNotificationIds((prev) =>
      prev.includes(id) ? prev : [...prev, id]
    );
  const archiveAllMobileNotifications = (ids: string[]) =>
    setArchivedNotificationIds((prev) =>
      Array.from(new Set([...prev, ...ids]))
    );
  const restoreArchivedMobileNotification = (id: string) =>
    setArchivedNotificationIds((prev) => prev.filter((item) => item !== id));

  const toggleSensorFrontDisplay = (sensorId: string) => {
    setSensors((prev) =>
      prev.map((s) =>
        s.id === sensorId
          ? { ...s, enabledOnFrontDisplay: !s.enabledOnFrontDisplay }
          : s
      )
    );
  };

  const setSensorTestStatus = (
    sensorId: string,
    status: TuyaSensorNode['statusLabel']
  ) => {
    setSensors((prev) =>
      prev.map((s) => (s.id === sensorId ? { ...s, statusLabel: status } : s))
    );
  };

  const refreshOrchardLiveWeather = async (custom?: {
    query?: string;
    latitude?: number;
    longitude?: number;
    provider?: WeatherProviderMode;
  }) => {
    setIsFetchingWeather(true);
    try {
      const primaryField = params.fields[0];
      let targetLat = custom?.latitude ?? primaryField?.latitude ?? 38.5449;
      let targetLng = custom?.longitude ?? primaryField?.longitude ?? -121.7405;
      let resolvedName =
        custom?.query?.trim() ||
        primaryField?.locationName ||
        primaryField?.name ||
        params.careSetup.locationZone ||
        'Orchard GPS';

      const queryText =
        custom?.query ??
        (params.careSetup.isCustomizedByUser
          ? params.careSetup.locationZone
          : undefined);
      if (queryText && custom?.latitude === undefined) {
        const geo = await geocodeOrchardLocation(queryText);
        if (geo) {
          targetLat = geo.latitude;
          targetLng = geo.longitude;
          resolvedName = geo.resolvedName;
        }
      }

      const snapshot = await fetchLiveOrchardWeather({
        latitude: targetLat,
        longitude: targetLng,
        locationName: resolvedName,
        preferredProvider: custom?.provider ?? weatherProviderMode,
      });

      setLiveWeather(snapshot);
      setSensors((prev) => applyLiveWeatherToSensors(prev, snapshot));
      params.setLastSyncMessage(
        `Updated live weather & 14-day alerts from ${snapshot.providerLabel}.`
      );
    } catch {
      params.setLastSyncMessage(
        'Offline / API unavailable: showing cached seasonal baseline sensor values.'
      );
    } finally {
      setIsFetchingWeather(false);
    }
  };

  useEffect(() => {
    void refreshOrchardLiveWeather();
  }, []);

  const toggleCareTask = (taskId: string) => {
    setCareTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: !t.completed,
              countdownLabel: !t.completed
                ? 'Completed'
                : `Year ${t.treeAgeYear} Active`,
            }
          : t
      )
    );
  };

  const toggleCareTaskPushAlert = (taskId: string) => {
    setCareTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, pushNotificationEnabled: !t.pushNotificationEnabled }
          : t
      )
    );
  };

  const recordCameraScanToStatistics = async (
    input: Omit<RecordedCameraScan, 'id' | 'recordedAtMs'>
  ) => {
    const newScan: RecordedCameraScan = {
      ...input,
      id: `scan-${Date.now()}`,
      recordedAtMs: Date.now(),
    };
    setRecordedScans((prev) => [newScan, ...prev]);

    let updatedFieldForSync: OrchardFieldBlock | null = null;
    params.setFields((prev) =>
      prev.map((f) => {
        if (f.id !== input.fieldId) return f;
        const targetExists = f.quadrants.some(
          (q) => q.quadrantId === input.quadrantId
        );
        const nextQuadrants = targetExists
          ? f.quadrants.map((q) =>
              q.quadrantId === input.quadrantId
                ? {
                    ...q,
                    sampledTreeLabel: input.treeName,
                    scannedNutsPerTree: input.estimatedTreeNuts,
                    estimatedWeightKgPerTree: input.estimatedTreeKg,
                    note: `Camera AI (${input.mode}): ${input.detectedInFrame} detected • Avg ${input.avgNutDiameterMm} mm`,
                    updatedAtMs: newScan.recordedAtMs,
                  }
                : q
            )
          : f.quadrants;
        updatedFieldForSync = { ...f, quadrants: nextQuadrants };
        return updatedFieldForSync;
      })
    );

    params.setTrees((prev) =>
      prev.map((t) =>
        t.name === input.treeName || t.variety === input.variety
          ? {
              ...t,
              lastCanopyCount: input.detectedInFrame,
              estimatedTotalNuts: input.estimatedTreeNuts,
              estimatedWeightKg: input.estimatedTreeKg,
              avgNutDiameterMm: input.avgNutDiameterMm,
              lastScannedLabel: 'Just now',
            }
          : t
      )
    );

    params.onAddOfflineScanRecord(
      `${input.fieldName} (${input.quadrantId}) • ${input.estimatedTreeNuts} nuts / ${input.estimatedTreeKg} kg`,
      1620
    );

    if (updatedFieldForSync && params.onSyncField) {
      await params.onSyncField(updatedFieldForSync);
    }

    params.setLastSyncMessage(
      `Saved Camera AI scan to ${input.fieldName} (${input.quadrantId}).`
    );
  };

  return {
    careTasks,
    toggleCareTask,
    toggleCareTaskPushAlert,
    overdueAlertDismissed,
    dismissOverdueAlert,
    archivedNotificationIds,
    archiveMobileNotification,
    archiveAllMobileNotifications,
    restoreArchivedMobileNotification,
    recordedScans,
    recordCameraScanToStatistics,
    sensors,
    toggleSensorFrontDisplay,
    setSensorTestStatus,
    liveWeather,
    isFetchingWeather,
    weatherProviderMode,
    setWeatherProviderMode,
    mapProvider,
    setMapProvider,
    refreshOrchardLiveWeather,
  };
}

/**
 * Live Clerk + Convex + SQLite State Provider
 */
function LiveClerkConvexStateProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isSignedIn: clerkSignedIn, signOut } = useAuth();
  const { isAuthenticated: convexAuthenticated } = useConvexAuth();
  const { user } = useUser();
  const { startOAuthFlow } = useOAuth({ strategy: 'oauth_google' });
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();

  const isSignedIn = Boolean(clerkSignedIn);
  const canQueryCloud = Boolean(isSignedIn && convexAuthenticated);

  const syncUserMutation = useMutation(anyApi.users.syncCurrentUser);
  const completeOnboardingMutation = useMutation(
    anyApi.users.completeMarketplaceOnboarding
  );
  const requestAdminPasswordResetMutation = useMutation(
    anyApi.passwordReset.requestAdminPasswordReset
  );
  const updateDualRoleMutation = useMutation(
    anyApi.users.updateDualRolePreference
  );
  const updateAccountSettingsMutation = useMutation(
    anyApi.users.updateAccountSettings
  );
  const updateCarePreferencesMutation = useMutation(
    anyApi.users.updateGrowerCarePreferences
  );
  const deleteAccountMutation = useMutation(anyApi.users.deleteMyAccountData);
  const deleteClerkAndConvexAction = useAction(
    anyApi.users.deleteClerkAndConvexAccount
  );
  const syncSingleOfflineRecordMutation = useMutation(
    anyApi.sync.syncSingleOfflineRecord
  );
  const convex = useConvex();
  const [cloudHarvestBatches, setCloudHarvestBatches] = useState<
    CloudHarvestBatchInput[]
  >([]);
  const fetchCloudHarvestBatches = async (): Promise<
    CloudHarvestBatchInput[]
  > => {
    if (!canQueryCloud) return [];
    const rows = (await convex.query(
      anyApi.sync.listMyHarvestBatches,
      {}
    )) as CloudHarvestBatchInput[];
    const normalized = Array.isArray(rows) ? rows : [];
    setCloudHarvestBatches(normalized);
    return normalized;
  };
  const upsertFieldMutation = useMutation(
    anyApi.orchardFields.upsertOrchardField
  );
  const generateEvidenceUrlMutation = useMutation(
    anyApi.orchardFields.generateEvidenceUploadUrl
  );
  const attachEvidenceMutation = useMutation(
    anyApi.orchardFields.attachQuadrantEvidence
  );

  // Marketplace mutations
  const generateListingPhotoUrlMutation = useMutation(
    anyApi.marketplace.generateListingPhotoUrl
  );
  const createOrUpdateListingMutation = useMutation(
    anyApi.marketplace.createOrUpdateListing
  );
  const markListingStatusMutation = useMutation(
    anyApi.marketplace.markListingStatus
  );
  const upsertWholesalerProfileMutation = useMutation(
    anyApi.marketplace.upsertWholesalerProfile
  );
  const upsertBuyRequestMutation = useMutation(
    anyApi.marketplace.upsertBuyRequest
  );
  const getOrCreateThreadMutation = useMutation(
    anyApi.marketplace.getOrCreateThread
  );
  const revealContactMutation = useMutation(
    anyApi.marketplace.revealContactAndEnsureThread
  );
  const sendThreadMessageMutation = useMutation(
    anyApi.marketplace.sendThreadMessage
  );
  const sendStructuredActionMutation = useMutation(
    anyApi.marketplace.sendStructuredAction
  );
  const sendRoleGroupMessageMutation = useMutation(
    anyApi.marketplace.sendRoleGroupMessage
  );
  const awardTrustBadgeMutation = useMutation(
    anyApi.marketplace.awardTrustBadge
  );
  const requestDisputeMutation = useMutation(
    anyApi.marketplace.requestBadgeRemovalDispute
  );
  const reportContentMutation = useMutation(
    anyApi.marketplace.reportMarketplaceContent
  );
  const blockUserMutation = useMutation(anyApi.marketplace.blockMarketplaceUser);

  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [inspectingUserId, setInspectingUserId] = useState<string | null>(null);
  const [lastRecoveryCode, setLastRecoveryCode] = useState<string | null>(null);
  const [optimisticAccountType, setOptimisticAccountType] =
    useState<AccountType | null>(null);
  const [optimisticOrchardTools, setOptimisticOrchardTools] = useState<
    boolean | null
  >(null);

  // Cloud queries — always 'skip' when unauthenticated so guests never hit live DB
  const liveUserRoleInfo = useQuery(
    anyApi.users.getUserRole,
    canQueryCloud ? {} : 'skip'
  ) as
    | {
        role: 'admin' | 'grower';
        isAdmin: boolean;
        accountType: AccountType | null;
        phone: string | null;
        whatsapp: string | null;
        email: string | null;
        displayName: string | null;
        enableOrchardTools: boolean;
        marketplaceOnboardingComplete: boolean;
        trustedSellerCount: number;
        trustedBuyerCount: number;
        isWholesalerProfileComplete: boolean;
      }
    | undefined;

  const liveCareDefaults = useQuery(anyApi.careBroadcasts.getCareDefaults) as
    | {
        dailyGuidanceNote?: string;
        mapProvider?: string;
      }
    | null
    | undefined;
  const liveCareFeed = useQuery(
    anyApi.careBroadcasts.listMyCareFeed,
    canQueryCloud ? {} : 'skip'
  ) as CareFeedItem[] | undefined;

  const liveListings = useQuery(
    anyApi.marketplace.listMarketplaceListings,
    canQueryCloud ? {} : 'skip'
  ) as MarketplaceListingItem[] | undefined;

  const liveMyListings = useQuery(
    anyApi.marketplace.listMyListings,
    canQueryCloud ? {} : 'skip'
  ) as MarketplaceListingItem[] | undefined;

  const liveWholesalers = useQuery(
    anyApi.marketplace.listWholesalers,
    canQueryCloud ? {} : 'skip'
  ) as WholesalerDirectoryItem[] | undefined;

  const liveMyWholesalerProfile = useQuery(
    anyApi.marketplace.getMyWholesalerProfile,
    canQueryCloud ? {} : 'skip'
  ) as
    | {
        companyName: string;
        contactName: string;
        region: string;
        bio: string;
        howWeWork: string;
        preferredVarieties: string[];
        minPurchaseKg?: number;
        maxPurchaseKg?: number;
        contact: {
          phone: string;
          whatsapp?: string;
          email?: string;
          showPhone: boolean;
          showWhatsapp: boolean;
          showEmail: boolean;
          allowInAppChat: boolean;
        };
      }
    | null
    | undefined;

  const liveBuyRequests = useQuery(
    anyApi.marketplace.listActiveBuyRequests,
    canQueryCloud ? {} : 'skip'
  ) as WholesalerBuyRequestItem[] | undefined;

  const liveThreads = useQuery(
    anyApi.marketplace.listMyThreads,
    canQueryCloud ? {} : 'skip'
  ) as MarketplaceThreadItem[] | undefined;

  const liveThreadMessages = useQuery(
    anyApi.marketplace.listThreadMessages,
    canQueryCloud && activeThreadId ? { threadId: activeThreadId } : 'skip'
  ) as MarketplaceMessageItem[] | undefined;

  const currentAccountType: AccountType =
    optimisticAccountType ?? liveUserRoleInfo?.accountType ?? 'producer';
  const currentEnableOrchardTools =
    optimisticOrchardTools ?? liveUserRoleInfo?.enableOrchardTools ?? false;
  const roleChannelId: 'sellers_only' | 'buyers_only' =
    currentAccountType === 'wholesaler' ? 'buyers_only' : 'sellers_only';

  useEffect(() => {
    if (
      optimisticAccountType &&
      liveUserRoleInfo?.accountType === optimisticAccountType
    ) {
      setOptimisticAccountType(null);
    }
    if (
      optimisticOrchardTools !== null &&
      liveUserRoleInfo?.enableOrchardTools === optimisticOrchardTools
    ) {
      setOptimisticOrchardTools(null);
    }
  }, [
    liveUserRoleInfo?.accountType,
    liveUserRoleInfo?.enableOrchardTools,
    optimisticAccountType,
    optimisticOrchardTools,
  ]);

  const liveRoleMessages = useQuery(
    anyApi.marketplace.listRoleGroupMessages,
    canQueryCloud && liveUserRoleInfo?.accountType
      ? { channelId: roleChannelId }
      : 'skip'
  ) as RoleGroupMessageItem[] | undefined;

  const liveMarketPulse = useQuery(
    anyApi.marketplace.getMarketPulseStats,
    canQueryCloud ? {} : 'skip'
  ) as MarketPulseItem[] | undefined;

  const liveTrustFeedback = useQuery(
    anyApi.marketplace.listTrustFeedbackForUser,
    canQueryCloud && inspectingUserId ? { targetUserId: inspectingUserId } : 'skip'
  ) as TrustFeedbackPublicItem[] | undefined;

  const [trees, setTrees] = useState<WalnutTree[]>(INITIAL_TREES);
  const [fields, setFields] = useState<OrchardFieldBlock[]>(INITIAL_FIELDS);
  const [localCache, setLocalCache] = useState<LocalCachedRecord[]>(() => {
    purgeLegacySyncedInSqlite();
    return loadOfflineCacheFromSqlite();
  });
  const [warningClockMs, setWarningClockMs] = useState<number>(() => Date.now());
  const [staleWarningDismissed, setStaleWarningDismissed] = useState(false);
  const [showOnboardingTour, setShowOnboardingTour] = useState(false);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setWarningClockMs(Date.now());
        setStaleWarningDismissed(false);
        setLocalCache(loadOfflineCacheFromSqlite());
      }
    });
    return () => sub.remove();
  }, []);
  const [connectionQuality, setConnectionQuality] =
    useState<ConnectionQuality>(() => detectConnectionQuality());
  const syncInFlightRef = useRef(false);
  const [marketplaceDrafts, setMarketplaceDrafts] = useState<
    MarketplaceDraftRecord[]
  >(() => loadMarketplaceDraftsFromSqlite());
  const [syncMode, setSyncMode] = useState<'auto' | 'manual'>('auto');
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);
  const [careSetup, setCareSetup] =
    useState<OrchardCareSetup>(DEFAULT_CARE_SETUP);
  const [experienceLevel, setExperienceLevel] =
    useState<GrowerExperienceLevel>('experienced');
  const [notificationTopics, setNotificationTopics] = useState<string[]>([
    ...DEFAULT_NOTIFICATION_TOPICS,
  ]);
  const [pushNotificationsEnabled, setPushNotificationsEnabled] =
    useState<boolean>(true);

  const userProfile: GrowerUserProfile = useMemo(() => {
    if (!user) {
      return {
        ...DEFAULT_PROFILE,
        experienceLevel,
        notificationTopics,
        pushNotificationsEnabled,
      };
    }
    const clerkEmail = user.primaryEmailAddress?.emailAddress ?? '';
    const safeEmail =
      liveUserRoleInfo?.email ||
      (clerkEmail.endsWith('@phone.walnutiq.app') ? '' : clerkEmail);
    const name =
      liveUserRoleInfo?.displayName ||
      user.fullName ||
      user.firstName ||
      'WalnutIQ User';
    const hasGoogle = user.externalAccounts?.some(
      (acc) => acc.provider === 'google'
    );
    const clerkFallbackPhone = user.username?.startsWith('phone_')
      ? `+${user.username.slice('phone_'.length)}`
      : '';
    return {
      clerkId: user.id,
      displayName: name,
      email: safeEmail,
      phone: liveUserRoleInfo?.phone ?? clerkFallbackPhone,
      whatsapp: liveUserRoleInfo?.whatsapp ?? undefined,
      authProvider: hasGoogle ? 'google' : user.username?.startsWith('phone_') ? 'phone' : 'email',
      accountType: currentAccountType,
      enableOrchardTools: currentEnableOrchardTools,
      isMarketplaceOnboardingComplete:
        liveUserRoleInfo?.marketplaceOnboardingComplete ?? false,
      isWholesalerProfileComplete:
        liveUserRoleInfo?.isWholesalerProfileComplete ?? false,
      trustedSellerCount: liveUserRoleInfo?.trustedSellerCount ?? 0,
      trustedBuyerCount: liveUserRoleInfo?.trustedBuyerCount ?? 0,
      region:
        liveMyWholesalerProfile?.region ||
        (currentAccountType === 'wholesaler'
          ? 'Regional Trade Hub'
          : careSetup.locationZone),
      orchardName: `${name}'s Walnut Orchard`,
      experienceLevel,
      notificationTopics,
      pushNotificationsEnabled,
    };
  }, [
    user,
    liveUserRoleInfo,
    liveMyWholesalerProfile?.region,
    currentAccountType,
    currentEnableOrchardTools,
    careSetup.locationZone,
    experienceLevel,
    notificationTopics,
    pushNotificationsEnabled,
  ]);

  useEffect(() => {
    const result = purgeLegacySyncedInSqlite();
    if (result.purgedCount > 0) {
      setLocalCache(loadOfflineCacheFromSqlite());
    }
  }, []);

  useEffect(() => {
    if (convexAuthenticated && isSignedIn && user) {
      syncUserMutation({
        displayName:
          user.fullName || user.firstName || userProfile.displayName || 'Walnut Grower',
        authProvider: userProfile.authProvider,
      }).catch((err) => {
        console.warn('Convex user sync failed:', err);
      });
    }
  }, [convexAuthenticated, isSignedIn, user]);

  const addOrchardTree = (name: string, variety: WalnutTree['variety']) => {
    setTrees((prev) => [
      ...prev,
      {
        id: `tree-${Date.now()}`,
        name: name.trim() || `Tree #0${prev.length + 1} • New Area`,
        variety,
        plantedYear: 2024,
        canopyDensity: 'standard',
        healthScore: 95,
        lastCanopyCount: 0,
        estimatedTotalNuts: 0,
        estimatedWeightKg: 0,
        avgNutDiameterMm: 0,
        soilMoisturePct: 65,
        lastScannedLabel: 'Not scanned yet',
      },
    ]);
  };

  const updateCareSetup = (patch: Partial<OrchardCareSetup>) => {
    setCareSetup((prev) => ({
      ...prev,
      ...patch,
      isCustomizedByUser: true,
    }));
  };

  const resetCareSetupToDefaults = () => {
    setCareSetup(DEFAULT_CARE_SETUP);
  };

  const extractClerkError = (
    errorObj: unknown,
    defaultIdentifierField: 'phone' | 'email' = 'phone'
  ): { message: string; field: AuthActionResult['errorField'] } => {
    const e = errorObj as {
      longMessage?: string;
      message?: string;
      meta?: { paramName?: string };
    };
    const raw = e?.longMessage || e?.message || 'Authentication failed.';
    const param = e?.meta?.paramName;
    let field = classifyAuthErrorField(raw, param);
    if (
      (param === 'identifier' || param === 'email_address') &&
      defaultIdentifierField === 'email'
    ) {
      field = 'email';
    }
    return {
      message: normalizeAuthErrorMessage(raw),
      field,
    };
  };

  const signInWithGoogle = async (): Promise<AuthActionResult> => {
    try {
      const redirectUrl = Linking.createURL('/auth', { scheme: 'walnutiq' });
      const { createdSessionId, setActive: setOAuthActive } =
        await startOAuthFlow({ redirectUrl });
      if (createdSessionId && setOAuthActive) {
        await setOAuthActive({ session: createdSessionId });
        setLastSyncMessage(
          'Signed in with Google • Complete mobile number & role setup if prompted.'
        );
        return { ok: true };
      }
      return {
        ok: false,
        error: 'Google sign-in was cancelled or needs additional verification.',
        errorField: 'general',
      };
    } catch (err) {
      const raw =
        err instanceof Error
          ? err.message
          : 'Google sign-in failed. Check Clerk redirect URLs.';
      return {
        ok: false,
        error: normalizeAuthErrorMessage(raw),
        errorField: 'general',
      };
    }
  };

  const signInWithEmail = async (
    email: string,
    password?: string
  ): Promise<AuthActionResult> => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return {
        ok: false,
        error: 'Please enter your email address.',
        errorField: 'email',
      };
    }
    if (!signIn) {
      return {
        ok: false,
        error: 'Authentication is still loading. Please try again in a moment.',
        errorField: 'general',
      };
    }
    try {
      const { error } = await signIn.password({
        emailAddress: cleanEmail,
        password: password || '',
      });
      if (error) {
        const parsed = extractClerkError(error, 'email');
        return {
          ok: false,
          error: parsed.message,
          errorField: parsed.field,
        };
      }
      if (signIn.status === 'complete') {
        await signIn.finalize();
        setLastSyncMessage(`Signed in via Clerk • Convex sync active.`);
        return { ok: true };
      }
      return {
        ok: false,
        error: 'Complete verification steps to finish signing in.',
        errorField: 'general',
      };
    } catch (err) {
      const parsed = extractClerkError(err, 'email');
      return {
        ok: false,
        error: parsed.message,
        errorField: parsed.field,
      };
    }
  };

  const registerWithPhone = async (params: {
    displayName: string;
    phone: string;
    password: string;
    email?: string;
    accountType: AccountType;
    enableOrchardTools?: boolean;
  }): Promise<AuthActionResult> => {
    if (!signUp) {
      return {
        ok: false,
        error: 'Registration is still initializing. Please try again in a moment.',
        errorField: 'general',
      };
    }
    try {
      const normalizedPhone = normalizePhoneDigits(params.phone);
      const username = toClerkPhoneUsername(normalizedPhone);
      const cleanName = params.displayName.trim();
      if (cleanName.length < 2) {
        return {
          ok: false,
          error: 'Enter your full name or orchard/company name (at least 2 characters).',
          errorField: 'name',
        };
      }
      if (params.password.length < MIN_AUTH_PASSWORD_LENGTH) {
        return {
          ok: false,
          error: `Password must be at least ${MIN_AUTH_PASSWORD_LENGTH} characters.`,
          errorField: 'password',
        };
      }

      const { error } = await signUp.password({
        username,
        password: params.password,
        firstName: cleanName,
      });
      if (error) {
        const parsed = extractClerkError(error, 'phone');
        return {
          ok: false,
          error: parsed.message,
          errorField: parsed.field,
        };
      }

      if (signUp.status !== 'complete') {
        return {
          ok: false,
          error: `Registration requires additional verification (${signUp.status}). Ensure Username + Password auth is enabled in Clerk.`,
          errorField: 'general',
        };
      }

      await signUp.finalize();
      const recoveryCode = generateRecoveryCode();
      setOptimisticAccountType(params.accountType);
      setOptimisticOrchardTools(params.enableOrchardTools ?? false);

      // Brief tick for Convex auth context, then persist role + phone
      setTimeout(() => {
        void completeOnboardingMutation({
          displayName: cleanName,
          phone: normalizedPhone,
          email: params.email?.trim() || undefined,
          accountType: params.accountType,
          enableOrchardTools: params.enableOrchardTools ?? false,
          recoveryCode,
        }).catch((err) => {
          console.warn('Deferred onboarding sync error:', err);
        });
      }, 600);

      setLastSyncMessage(
        `Account created for ${normalizedPhone} as ${params.accountType.toUpperCase()}.`
      );
      return { ok: true };
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Phone registration failed.';
      return {
        ok: false,
        error: normalizeAuthErrorMessage(raw),
        errorField: classifyAuthErrorField(raw),
      };
    }
  };

  const signInWithPhone = async (
    phone: string,
    password: string
  ): Promise<AuthActionResult> => {
    if (!signIn) {
      return {
        ok: false,
        error: 'Authentication is still loading. Please try again in a moment.',
        errorField: 'general',
      };
    }
    try {
      const normalizedPhone = normalizePhoneDigits(phone);
      const username = toClerkPhoneUsername(normalizedPhone);
      const { error } = await signIn.password({
        identifier: username,
        password,
      });
      if (error) {
        const parsed = extractClerkError(error, 'phone');
        return {
          ok: false,
          error: parsed.message,
          errorField: parsed.field,
        };
      }
      if (signIn.status === 'complete') {
        await signIn.finalize();
        setLastSyncMessage(`Signed in with ${normalizedPhone} • Cloud active.`);
        return { ok: true };
      }
      return {
        ok: false,
        error: `Sign-in requires additional verification (${signIn.status}).`,
        errorField: 'general',
      };
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Phone sign-in failed.';
      return {
        ok: false,
        error: normalizeAuthErrorMessage(raw),
        errorField: classifyAuthErrorField(raw),
      };
    }
  };

  const requestPasswordResetHelp = async (params: {
    phone: string;
    channel: 'in_app' | 'whatsapp';
    note?: string;
  }): Promise<AuthActionResult> => {
    let normalizedPhone: string;
    try {
      normalizedPhone = normalizePhoneDigits(params.phone);
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Enter a valid mobile number with + and country code.',
        errorField: 'phone',
      };
    }

    try {
      await requestAdminPasswordResetMutation({
        phone: normalizedPhone,
        channel: params.channel,
        requesterNote: params.note?.trim() || undefined,
      });
      return { ok: true };
    } catch (err) {
      const raw =
        err instanceof Error
          ? err.message
          : 'Could not submit reset request to Admin.';
      if (raw.includes('Could not find public function')) {
        return {
          ok: false,
          error:
            'Admin password-reset queue is not synced to Convex yet. Run "pnpx convex dev" or message Admin on WhatsApp.',
          errorField: 'general',
        };
      }
      return {
        ok: false,
        error: normalizeAuthErrorMessage(raw),
        errorField: classifyAuthErrorField(raw),
      };
    }
  };

  const completeMarketplaceOnboarding = async (params: {
    displayName: string;
    phone: string;
    whatsapp?: string;
    email?: string;
    accountType: AccountType;
    enableOrchardTools?: boolean;
  }): Promise<boolean> => {
    try {
      const recoveryCode = generateRecoveryCode();
      await completeOnboardingMutation({
        displayName: params.displayName.trim(),
        phone: normalizePhoneDigits(params.phone),
        whatsapp: params.whatsapp?.trim()
          ? normalizePhoneDigits(params.whatsapp)
          : undefined,
        email: params.email?.trim() || undefined,
        accountType: params.accountType,
        enableOrchardTools: params.enableOrchardTools ?? false,
        recoveryCode,
      });
      setOptimisticAccountType(params.accountType);
      setOptimisticOrchardTools(params.enableOrchardTools ?? false);
      setLastSyncMessage(
        `Saved Marketplace profile (${params.accountType.toUpperCase()} • ${normalizePhoneDigits(params.phone)}).`
      );
      return true;
    } catch (err) {
      setLastSyncMessage(
        normalizeAuthErrorMessage(
          err instanceof Error ? err.message : 'Could not save onboarding details'
        )
      );
      return false;
    }
  };

  const setEnableOrchardTools = async (enabled: boolean) => {
    try {
      setOptimisticOrchardTools(enabled);
      await updateDualRoleMutation({ enableOrchardTools: enabled });
      setLastSyncMessage(
        enabled
          ? 'Orchard Grower Mode enabled alongside your Wholesaler account.'
          : 'Switched back to clean Wholesaler Portal mode.'
      );
    } catch (err) {
      setOptimisticOrchardTools(null);
      setLastSyncMessage(
        err instanceof Error ? err.message : 'Failed to toggle Orchard Mode'
      );
    }
  };

  const saveAccountSettings: WalnutCloudContextValue['saveAccountSettings'] =
    async (params) => {
      const cleanName = params.displayName.trim();
      const effectiveOrchard =
        params.accountType === 'wholesaler' ? params.enableOrchardTools : false;
      try {
        if (cleanName.length < 2) {
          throw new Error('Display name must be at least 2 characters.');
        }
        const normalizedPhone = normalizePhoneDigits(params.phone);
        const normalizedWhatsapp = params.whatsapp?.trim()
          ? normalizePhoneDigits(params.whatsapp)
          : undefined;

        let previousNormalizedPhone = '';
        if (userProfile.phone?.trim()) {
          try {
            previousNormalizedPhone = normalizePhoneDigits(userProfile.phone);
          } catch {
            previousNormalizedPhone = '';
          }
        }
        const phoneActuallyChanged = previousNormalizedPhone !== normalizedPhone;

        if (user?.username?.startsWith('phone_') && phoneActuallyChanged) {
          const nextClerkUsername = toClerkPhoneUsername(normalizedPhone);
          if (user.username !== nextClerkUsername) {
            try {
              await user.update({ username: nextClerkUsername });
            } catch (clerkErr) {
              const raw =
                clerkErr instanceof Error
                  ? clerkErr.message
                  : 'Could not update mobile number login.';
              throw new Error(normalizeAuthErrorMessage(raw));
            }
          }
        }

        setOptimisticAccountType(params.accountType);
        setOptimisticOrchardTools(effectiveOrchard);
        if (params.experienceLevel !== undefined) {
          setExperienceLevel(params.experienceLevel);
        }
        if (params.notificationTopics !== undefined) {
          setNotificationTopics(params.notificationTopics);
        }
        if (params.pushNotificationsEnabled !== undefined) {
          setPushNotificationsEnabled(params.pushNotificationsEnabled);
        }

        if (!liveUserRoleInfo?.marketplaceOnboardingComplete) {
          const recoveryCode = generateRecoveryCode();
          await completeOnboardingMutation({
            displayName: cleanName,
            phone: normalizedPhone,
            whatsapp: normalizedWhatsapp,
            email: params.email?.trim() || undefined,
            accountType: params.accountType,
            enableOrchardTools: effectiveOrchard,
            recoveryCode,
          });
          if (
            params.experienceLevel !== undefined &&
            params.notificationTopics !== undefined &&
            params.pushNotificationsEnabled !== undefined
          ) {
            await updateCarePreferencesMutation({
              experienceLevel: params.experienceLevel,
              notificationTopics: params.notificationTopics,
              pushNotificationsEnabled: params.pushNotificationsEnabled,
              region: careSetup.locationZone,
              orchardName: `${cleanName}'s Walnut Orchard`,
            }).catch(() => {});
          }
          setLastSyncMessage(
            `Saved account settings (${params.accountType.toUpperCase()}).`
          );
          return { ok: true };
        }

        await updateAccountSettingsMutation({
          displayName: cleanName,
          phone: normalizedPhone,
          whatsapp: normalizedWhatsapp,
          email: params.email !== undefined ? params.email.trim() : undefined,
          accountType: params.accountType,
          enableOrchardTools: effectiveOrchard,
          experienceLevel: params.experienceLevel,
          notificationTopics: params.notificationTopics,
          pushNotificationsEnabled: params.pushNotificationsEnabled,
        });
        setLastSyncMessage(
          `Saved account settings (${params.accountType === 'wholesaler' ? (effectiveOrchard ? 'Dual-Role Wholesaler + Orchard' : 'Wholesaler Buyer') : 'Producer / Grower'}).`
        );
        return { ok: true };
      } catch (err) {
        setOptimisticAccountType(null);
        setOptimisticOrchardTools(null);
        const msg = normalizeAuthErrorMessage(
          err instanceof Error
            ? err.message
            : 'Could not save account settings.'
        );
        setLastSyncMessage(msg);
        return { ok: false, error: msg };
      }
    };

  const signOutToOfflineMode = async () => {
    try {
      setOptimisticAccountType(null);
      setOptimisticOrchardTools(null);
      await signOut();
      setLastSyncMessage(
        'Signed out to Offline Mode. Local SQLite records remain safe on your phone.'
      );
    } catch (err) {
      setLastSyncMessage(
        `Sign-out error: ${err instanceof Error ? err.message : 'Try again'}`
      );
    }
  };

  const deleteAccountAndData = async (): Promise<boolean> => {
    try {
      if (user) {
        // Attempt atomic server-side Clerk + Convex deletion first
        try {
          const actionRes = (await deleteClerkAndConvexAction({})) as {
            clerkDeletedServerSide: boolean;
            deletedCount: number;
          };
          if (actionRes?.clerkDeletedServerSide) {
            setOptimisticAccountType(null);
            setOptimisticOrchardTools(null);
            clearAllSqliteCache();
            setLocalCache([]);
            setMarketplaceDrafts([]);
            await signOut();
            setLastSyncMessage(
              'Account, Clerk login, Convex records, and local SQLite cache permanently deleted.'
            );
            return true;
          }
        } catch {
          // Fallback to client-initiated deletion sequence below
        }

        // Order: delete Convex data, clear SQLite, then remove Clerk user (handling reverification cleanly)
        await deleteAccountMutation({});
        clearAllSqliteCache();
        setLocalCache([]);
        setMarketplaceDrafts([]);
        try {
          await user.delete();
        } catch (clerkErr) {
          setLastSyncMessage(
            `Cloud & local data erased, but Clerk requires recent sign-in to close your login (${clerkErr instanceof Error ? clerkErr.message : 're-sign in and retry'}).`
          );
          return false;
        }
      }
      setOptimisticAccountType(null);
      setOptimisticOrchardTools(null);
      await signOut();
      setLastSyncMessage(
        'Your WalnutIQ account, Convex data, and local SQLite cache have been permanently deleted.'
      );
      return true;
    } catch (err) {
      const cleanMsg = normalizeAuthErrorMessage(
        err instanceof Error ? err.message : 'Please try again'
      );
      setLastSyncMessage(`Account deletion failed: ${cleanMsg}`);
      return false;
    }
  };

  useEffect(() => {
    return subscribeConnectionQuality((nextQuality) => {
      setConnectionQuality(nextQuality);
    });
  }, []);

  const syncPendingToConvex = async (): Promise<{ syncedCount: number }> => {
    if (!getLaunchRingFlags().cloudSyncEnabled) {
      const now = Date.now();
      setWarningClockMs(now);
      if (evaluateStaleUnsyncedWarning(loadOfflineCacheFromSqlite(), now).shouldWarn) {
        setStaleWarningDismissed(false);
      }
      setLastSyncMessage(
        'Cloud sync paused by FEATURE_CLOUD_SYNC_ENABLED=false kill switch — records stay safely queued in local SQLite.'
      );
      return { syncedCount: 0 };
    }
    if (syncInFlightRef.current) {
      return { syncedCount: 0 };
    }
    syncInFlightRef.current = true;

    try {
      const summary = await runSequentialSyncQueue({
        getConnectionQuality: () => detectConnectionQuality(),
        recoverStaleInFlight: recoverStaleInFlightRecordsInSqlite,
        getNextPendingRecord: getNextPendingRecordInSqlite,
        countPendingRecords: countPendingRecordsInSqlite,
        markInFlight: markRecordInFlightInSqlite,
        uploadSingleRecord: async (record) => {
          const ack = (await syncSingleOfflineRecordMutation({
            item: {
              localRecordId: record.id,
              recordType: record.recordType,
              title: record.title,
              sizeKb: record.sizeKb,
              createdAtMs: record.createdAtMs,
              orchardFieldId: record.orchardFieldId,
              payloadJson: record.payloadJson,
              payloadHash: record.payloadHash,
            },
          })) as SingleSyncAckResult;
          return ack;
        },
        deleteSyncedRecord: (id) => {
          deleteSyncedRecordInSqlite(id);
          setLocalCache(loadOfflineCacheFromSqlite());
        },
        markSynced: (id, syncedAtMs) => {
          markSingleRecordSyncedInSqlite(id, syncedAtMs);
          setLocalCache(loadOfflineCacheFromSqlite());
        },
        markPendingRetry: (id, errorMessage) => {
          markRecordPendingRetryInSqlite(id, errorMessage);
          setLocalCache(loadOfflineCacheFromSqlite());
        },
        markNeedsReview: (id, errorMessage) => {
          markRecordNeedsReviewInSqlite(id, errorMessage);
          setLocalCache(loadOfflineCacheFromSqlite());
        },
        onItemConfirmed: (syncedSoFar, initialTotal, record) => {
          setLastSyncMessage(
            `Uploaded & cleared ${syncedSoFar}/${initialTotal}: "${record.title}" confirmed.`
          );
        },
      });

      const remaining = loadOfflineCacheFromSqlite();
      setLocalCache(remaining);
      const now = Date.now();
      setWarningClockMs(now);
      const syncIncomplete =
        (summary.stoppedReason !== 'COMPLETED' &&
          summary.stoppedReason !== 'EMPTY') ||
        summary.quarantinedCount > 0;
      if (syncIncomplete && evaluateStaleUnsyncedWarning(remaining, now).shouldWarn) {
        setStaleWarningDismissed(false);
      }

      if (summary.stoppedReason === 'EMPTY') {
        setLastSyncMessage(
          'All local SQLite orchard records are already synced and cleared.'
        );
      } else if (summary.stoppedReason === 'WEAK_SIGNAL') {
        const qualityLabel = formatConnectionQualityLabel(
          detectConnectionQuality()
        );
        setLastSyncMessage(
          summary.syncedCount > 0
            ? `Uploaded & cleared ${summary.syncedCount} record(s); paused with ${summary.remainingPendingCount} queued (signal: ${qualityLabel} — waiting for Wi-Fi, 4G, or 5G).`
            : `Offline sync paused (${summary.remainingPendingCount} queued safely in SQLite): ${qualityLabel} signal — waiting for Wi-Fi, 4G, or 5G.`
        );
      } else if (summary.stoppedReason === 'AUTH_EXPIRED') {
        setLastSyncMessage(
          `Session expired (${summary.remainingPendingCount} queued safely in SQLite). Sign in again to resume.`
        );
      } else if (summary.stoppedReason === 'TRANSIENT_NETWORK') {
        setLastSyncMessage(
          `Uploaded & cleared ${summary.syncedCount} record(s) individually; paused on ${summary.remainingPendingCount} remaining (${summary.lastError ?? 'network retry pending'}).`
        );
      } else {
        setLastSyncMessage(
          summary.quarantinedCount > 0
            ? `Uploaded & cleared ${summary.syncedCount} record(s) one-by-one. ${summary.quarantinedCount} record(s) flagged NEEDS_REVIEW.`
            : `Uploaded and cleared ${summary.syncedCount} SQLite record(s) one-by-one after cloud approval.`
        );
      }

      return { syncedCount: summary.syncedCount };
    } finally {
      syncInFlightRef.current = false;
    }
  };

  const runFourteenDayAutoPurge = () => {
    const result = purgeExpiredSyncedInSqlite(Date.now());
    setLocalCache(loadOfflineCacheFromSqlite());
    setLastSyncMessage(
      `14-Day SQLite Auto-Purge complete: Removed ${result.purgedCount} synced record(s) older than ${LOCAL_RETENTION_DAYS} days (${result.freedMb} MB freed).`
    );
    return result;
  };

  const addOfflineFieldRecord = (
    recordType: LocalCachedRecord['recordType'],
    title: string,
    sizeKb: number = 1480,
    options?: {
      orchardFieldId?: string;
      payloadJson?: string;
    }
  ) => {
    const prefix =
      recordType === 'HARVEST_BATCH'
        ? 'batch'
        : recordType === 'CARE_LOG'
          ? 'care'
          : recordType === 'TUYA_SENSOR_SNAPSHOT'
            ? 'sensor'
            : 'scan';
    const payloadJson = options?.payloadJson;
    const newRecord: LocalCachedRecord = {
      id: generateOfflineRecordId(prefix),
      recordType,
      title,
      sizeKb,
      createdAtMs: Date.now(),
      syncStatus: 'PENDING_UPLOAD',
      syncedAtMs: undefined,
      orchardFieldId: options?.orchardFieldId,
      payloadJson,
      payloadHash: payloadJson ? computePayloadHash(payloadJson) : undefined,
      retryCount: 0,
    };
    const inserted = insertOfflineRecordToSqlite(newRecord);
    if (!inserted) {
      const storageErr = getLastSqliteWriteError();
      if (storageErr) {
        setLastSyncMessage(storageErr);
        return;
      }
    }
    setLocalCache((prev) => [...prev, newRecord]);
    setLastSyncMessage(
      `Saved "${title}" to local SQLite FIFO queue (Offline Safe • Cleared after cloud approval).`
    );
  };

  const addOfflineHarvestBatch = (params: {
    orchardFieldId?: string;
    lotCode: string;
    variety: string;
    weightKg: number;
    moisturePct?: number;
    hullSplitPct?: number;
    notes?: string;
  }) => {
    const payloadJson = JSON.stringify({
      lotCode: params.lotCode,
      variety: params.variety,
      weightKg: params.weightKg,
      moisturePct: params.moisturePct,
      hullSplitPct: params.hullSplitPct,
      notes: params.notes,
    });
    addOfflineFieldRecord(
      'HARVEST_BATCH',
      `Harvest Batch ${params.lotCode} • ${params.weightKg} kg (${params.variety})`,
      12,
      {
        orchardFieldId: params.orchardFieldId,
        payloadJson,
      }
    );
  };

  const pendingUploadCount = useMemo(
    () => localCache.filter((r) => r.syncStatus === 'PENDING_UPLOAD').length,
    [localCache]
  );

  const unsyncedLocalCount = useMemo(
    () => localCache.filter((r) => r.syncStatus !== 'SYNCED').length,
    [localCache]
  );

  const staleUnsyncedWarning = useMemo(
    () => evaluateStaleUnsyncedWarning(localCache, warningClockMs),
    [localCache, warningClockMs]
  );

  const showStaleUnsyncedModal =
    staleUnsyncedWarning.shouldWarn && !staleWarningDismissed;

  useEffect(() => {
    if (
      convexAuthenticated &&
      isSignedIn &&
      syncMode === 'auto' &&
      isStrongConnectionForSync(connectionQuality) &&
      pendingUploadCount > 0
    ) {
      void syncPendingToConvex();
    }
  }, [
    convexAuthenticated,
    isSignedIn,
    syncMode,
    connectionQuality,
    pendingUploadCount,
  ]);

  useEffect(() => {
    if (!isSignedIn) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    void hasCompletedOnboardingTour(userProfile.clerkId || 'signed_in').then(
      (completed) => {
        if (!completed && !cancelled) {
          timer = setTimeout(() => {
            if (!cancelled) {
              setShowOnboardingTour(true);
            }
          }, 450);
        }
      }
    );
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [isSignedIn, userProfile.clerkId]);

  const eligibleForPurgeCount = useMemo(() => {
    const check = purgeExpiredSyncedCache(localCache);
    return check.purgedCount;
  }, [localCache]);

  const updateGrowerPreferences = async (patch: {
    experienceLevel?: GrowerExperienceLevel;
    notificationTopics?: string[];
    pushNotificationsEnabled?: boolean;
  }) => {
    const nextLevel = patch.experienceLevel ?? experienceLevel;
    const nextTopics = patch.notificationTopics ?? notificationTopics;
    const nextPush =
      patch.pushNotificationsEnabled ?? pushNotificationsEnabled;

    setExperienceLevel(nextLevel);
    setNotificationTopics(nextTopics);
    setPushNotificationsEnabled(nextPush);

    if (convexAuthenticated && isSignedIn) {
      try {
        await updateCarePreferencesMutation({
          experienceLevel: nextLevel,
          notificationTopics: nextTopics,
          pushNotificationsEnabled: nextPush,
          region: careSetup.locationZone,
          orchardName: userProfile.orchardName,
        });
        setLastSyncMessage(
          `Saved ${nextLevel.toUpperCase()} care & notification preferences to cloud.`
        );
      } catch (err) {
        console.warn('Failed to sync grower preferences:', err);
      }
    }
  };

  const syncFieldToConvex = async (field: OrchardFieldBlock) => {
    if (!convexAuthenticated || !isSignedIn) return;
    try {
      await upsertFieldMutation({
        localFieldId: field.id,
        name: field.name,
        variety: field.variety,
        plantedYear: field.plantedYear,
        treeCount: field.treeCount,
        areaHectares: field.areaHectares,
        canopyDensity: field.canopyDensity,
        seasonYear: field.seasonYear,
        latitude: field.latitude,
        longitude: field.longitude,
        treeSpacingMeters: field.treeSpacingMeters ?? DEFAULT_TREE_SPACING_METERS,
        boundaryPins: field.boundaryPins,
        fieldNote: field.fieldNote,
        quadrants: field.quadrants.map((q) => ({
          quadrantId: q.quadrantId,
          allocatedTrees: q.allocatedTrees,
          sampledTreeLabel: q.sampledTreeLabel,
          scannedNutsPerTree: q.scannedNutsPerTree,
          estimatedWeightKgPerTree: q.estimatedWeightKgPerTree,
          note: q.note,
          updatedAtMs: q.updatedAtMs,
        })),
      });
    } catch (err) {
      console.warn('Convex field sync failed:', err);
    }
  };

  const addOrchardField = async (
    field: Omit<OrchardFieldBlock, 'id' | 'quadrants'>
  ) => {
    const newField: OrchardFieldBlock = {
      ...field,
      id: `field-${Date.now()}`,
      treeSpacingMeters: field.treeSpacingMeters ?? DEFAULT_TREE_SPACING_METERS,
      quadrants: buildFieldSections(field.treeCount, makeDefaultQuadrants(0)),
    };
    setFields((prev) => [newField, ...prev]);
    await syncFieldToConvex(newField);
    return newField.id;
  };

  const orchardCareAndScan = useOrchardCareAndScanState({
    fields,
    careSetup,
    setFields,
    setTrees,
    onAddOfflineScanRecord: (title, sizeKb) =>
      addOfflineFieldRecord('YOLO_SCAN', title, sizeKb),
    onSyncField: syncFieldToConvex,
    setLastSyncMessage,
  });

  useEffect(() => {
    if (liveCareDefaults?.mapProvider) {
      orchardCareAndScan.setMapProvider(
        normalizeMapProviderId(liveCareDefaults.mapProvider)
      );
    }
  }, [liveCareDefaults?.mapProvider]);

  const updateOrchardField = async (
    fieldId: string,
    patch: Partial<Omit<OrchardFieldBlock, 'id'>>
  ) => {
    let updatedField: OrchardFieldBlock | null = null;
    setFields((prev) =>
      prev.map((f) => {
        if (f.id !== fieldId) return f;
        const nextTreeCount = patch.treeCount ?? f.treeCount;
        const nextQuadrants =
          patch.quadrants ??
          (patch.treeCount !== undefined
            ? buildFieldSections(nextTreeCount, f.quadrants)
            : f.quadrants);
        updatedField = { ...f, ...patch, quadrants: nextQuadrants };
        return updatedField;
      })
    );
    if (updatedField) {
      await syncFieldToConvex(updatedField);
    }
  };

  const updateQuadrantSample = async (
    fieldId: string,
    quadrantId: QuadrantId,
    patch: Partial<QuadrantSample>
  ) => {
    let updatedField: OrchardFieldBlock | null = null;
    setFields((prev) =>
      prev.map((f) => {
        if (f.id !== fieldId) return f;
        updatedField = {
          ...f,
          quadrants: f.quadrants.map((q) =>
            q.quadrantId === quadrantId
              ? { ...q, ...patch, updatedAtMs: Date.now() }
              : q
          ),
        };
        return updatedField;
      })
    );
    if (updatedField) {
      await syncFieldToConvex(updatedField);
    }
  };

  const attachQuadrantEvidenceBlob = async (
    fieldId: string,
    quadrantId: QuadrantId,
    photoUri: string
  ) => {
    setFields((prev) =>
      prev.map((f) =>
        f.id !== fieldId
          ? f
          : {
              ...f,
              quadrants: f.quadrants.map((q) =>
                q.quadrantId === quadrantId
                  ? {
                      ...q,
                      evidenceCount: q.evidenceCount + 1,
                      evidenceLocalUris: [...q.evidenceLocalUris, photoUri],
                      updatedAtMs: Date.now(),
                    }
                  : q
              ),
            }
      )
    );
    addOfflineFieldRecord(
      'YOLO_SCAN',
      `Insurance Evidence Blob • ${fieldId} (${quadrantId})`,
      1850
    );

    if (convexAuthenticated && isSignedIn) {
      try {
        const uploadUrl = await generateEvidenceUrlMutation({});
        const { blob, contentType } = await fetchSanitizedImageBlob(photoUri);
        const postResp = await fetch(uploadUrl, {
          method: 'POST',
          headers: { 'Content-Type': contentType },
          body: blob,
        });
        const json = await postResp.json();
        if (json?.storageId) {
          await attachEvidenceMutation({
            localFieldId: fieldId,
            quadrantId,
            storageId: json.storageId,
          });
          setLastSyncMessage(
            `Uploaded insurance evidence photo blob for ${quadrantId}.`
          );
        }
      } catch (err) {
        console.warn('Evidence blob upload queued locally:', err);
      }
    }
  };

  // Two-phase Marketplace photo + listing upload helper
  const publishOrUpdateCropListing = async (
    input: PublishCropListingInput
  ): Promise<string | null> => {
    const uploadedSlots: Array<{ slotKey: PhotoSlotKey; storageId: string }> =
      [];

    for (const item of input.photoUris.slice(0, 5)) {
      if (item.storageId) {
        uploadedSlots.push({
          slotKey: item.slotKey,
          storageId: item.storageId,
        });
        continue;
      }
      if (!item.localUri) continue;
      const uploadUrl = await generateListingPhotoUrlMutation({});
      const { blob, contentType } = await fetchSanitizedImageBlob(item.localUri);
      const postResp = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': contentType },
        body: blob,
      });
      const json = await postResp.json();
      if (json?.storageId) {
        uploadedSlots.push({
          slotKey: item.slotKey,
          storageId: json.storageId,
        });
      }
    }

    const res = (await createOrUpdateListingMutation({
      listingId: input.listingId as any,
      localDraftId: input.localDraftId,
      orchardFieldLocalId: input.orchardFieldLocalId,
      title: input.title,
      description: input.description,
      variety: input.variety,
      lotStage: input.lotStage,
      form: input.form,
      availableKg: input.availableKg,
      minOrderKg: input.minOrderKg,
      avgDiameterMm: input.avgDiameterMm,
      kernelGrade: input.kernelGrade,
      moisturePct: input.moisturePct,
      packagingType: input.packagingType,
      dryingMethod: input.dryingMethod,
      loadingLogistics: input.loadingLogistics,
      pricingMode: input.pricingMode,
      pricePerKg: input.pricePerKg,
      currency: input.currency,
      region: input.region,
      rawLat: input.rawLat,
      rawLng: input.rawLng,
      contactPhone: input.contactPhone,
      contactWhatsapp: input.contactWhatsapp,
      contactEmail: input.contactEmail,
      showPhone: input.showPhone,
      showWhatsapp: input.showWhatsapp,
      showEmail: input.showEmail,
      allowInAppChat: input.allowInAppChat,
      photoSlots: uploadedSlots,
    })) as { listingId: string };

    setLastSyncMessage(`Published "${input.title}" to Walnut Marketplace.`);
    return res?.listingId ?? null;
  };

  const saveOfflineCropDraft = (
    input: PublishCropListingInput,
    draftState: 'EDITING' | 'QUEUED_PUBLISH'
  ): string => {
    const localDraftId = input.localDraftId || `draft-${Date.now()}`;
    const draft: MarketplaceDraftRecord = {
      localDraftId,
      title: input.title || `${input.variety} Draft`,
      variety: input.variety,
      availableKg: input.availableKg,
      payloadJson: JSON.stringify({ ...input, localDraftId }),
      photoSlotsLocalJson: JSON.stringify(input.photoUris),
      draftState,
      updatedAtMs: Date.now(),
    };
    upsertMarketplaceDraftInSqlite(draft);
    setMarketplaceDrafts(loadMarketplaceDraftsFromSqlite());
    setLastSyncMessage(
      draftState === 'QUEUED_PUBLISH'
        ? `Saved "${draft.title}" to offline publish queue.`
        : `Saved "${draft.title}" as local draft in SQLite.`
    );
    return localDraftId;
  };

  const deleteOfflineCropDraft = (localDraftId: string) => {
    deleteMarketplaceDraftInSqlite(localDraftId);
    setMarketplaceDrafts(loadMarketplaceDraftsFromSqlite());
  };

  const syncPendingMarketplaceDrafts = async (): Promise<{
    syncedCount: number;
  }> => {
    const queued = marketplaceDrafts.filter(
      (d) => d.draftState === 'QUEUED_PUBLISH'
    );
    if (queued.length === 0 || !canQueryCloud) {
      return { syncedCount: 0 };
    }
    let syncedCount = 0;
    for (const draft of queued) {
      try {
        const parsed = JSON.parse(draft.payloadJson) as PublishCropListingInput;
        await publishOrUpdateCropListing({
          ...parsed,
          localDraftId: draft.localDraftId,
        });
        markMarketplaceDraftSyncedInSqlite(draft.localDraftId);
        syncedCount++;
      } catch (err) {
        console.warn('Draft publish retry deferred:', err);
      }
    }
    setMarketplaceDrafts(loadMarketplaceDraftsFromSqlite());
    return { syncedCount };
  };

  useEffect(() => {
    const hasQueued = marketplaceDrafts.some(
      (d) => d.draftState === 'QUEUED_PUBLISH'
    );
    if (
      canQueryCloud &&
      userProfile.isMarketplaceOnboardingComplete &&
      hasQueued
    ) {
      void syncPendingMarketplaceDrafts();
    }
  }, [canQueryCloud, userProfile.isMarketplaceOnboardingComplete]);

  const normalizedMyWholesalerProfile: WholesalerProfileInput | null =
    liveMyWholesalerProfile
      ? {
          companyName: liveMyWholesalerProfile.companyName,
          contactName: liveMyWholesalerProfile.contactName,
          region: liveMyWholesalerProfile.region,
          bio: liveMyWholesalerProfile.bio,
          howWeWork: liveMyWholesalerProfile.howWeWork,
          preferredVarieties: liveMyWholesalerProfile.preferredVarieties,
          minPurchaseKg: liveMyWholesalerProfile.minPurchaseKg,
          maxPurchaseKg: liveMyWholesalerProfile.maxPurchaseKg,
          phone: liveMyWholesalerProfile.contact.phone,
          whatsapp: liveMyWholesalerProfile.contact.whatsapp,
          email: liveMyWholesalerProfile.contact.email,
          showPhone: liveMyWholesalerProfile.contact.showPhone,
          showWhatsapp: liveMyWholesalerProfile.contact.showWhatsapp,
          showEmail: liveMyWholesalerProfile.contact.showEmail,
          allowInAppChat: liveMyWholesalerProfile.contact.allowInAppChat,
        }
      : null;

  const contextValue: WalnutCloudContextValue = {
    isCloudConfigured: true,
    isSignedIn,
    isOnlineSyncReady: isSignedIn,
    userProfile,
    lastRecoveryCode,
    clearLastRecoveryCode: () => setLastRecoveryCode(null),
    trees,
    addOrchardTree,
    careTasks: orchardCareAndScan.careTasks,
    toggleCareTask: orchardCareAndScan.toggleCareTask,
    toggleCareTaskPushAlert: orchardCareAndScan.toggleCareTaskPushAlert,
    overdueAlertDismissed: orchardCareAndScan.overdueAlertDismissed,
    dismissOverdueAlert: orchardCareAndScan.dismissOverdueAlert,
    archivedNotificationIds: orchardCareAndScan.archivedNotificationIds,
    archiveMobileNotification: orchardCareAndScan.archiveMobileNotification,
    archiveAllMobileNotifications: orchardCareAndScan.archiveAllMobileNotifications,
    restoreArchivedMobileNotification:
      orchardCareAndScan.restoreArchivedMobileNotification,
    recordedScans: orchardCareAndScan.recordedScans,
    recordCameraScanToStatistics: orchardCareAndScan.recordCameraScanToStatistics,
    sensors: orchardCareAndScan.sensors,
    toggleSensorFrontDisplay: orchardCareAndScan.toggleSensorFrontDisplay,
    setSensorTestStatus: orchardCareAndScan.setSensorTestStatus,
    liveWeather: orchardCareAndScan.liveWeather,
    isFetchingWeather: orchardCareAndScan.isFetchingWeather,
    weatherProviderMode: orchardCareAndScan.weatherProviderMode,
    setWeatherProviderMode: orchardCareAndScan.setWeatherProviderMode,
    mapProvider: orchardCareAndScan.mapProvider,
    setMapProvider: orchardCareAndScan.setMapProvider,
    refreshOrchardLiveWeather: orchardCareAndScan.refreshOrchardLiveWeather,
    fields,
    addOrchardField,
    updateOrchardField,
    updateQuadrantSample,
    attachQuadrantEvidenceBlob,
    careSetup,
    updateCareSetup,
    resetCareSetupToDefaults,
    updateGrowerPreferences,
    publishedCareBanner: liveCareDefaults?.dailyGuidanceNote?.trim() || null,
    careFeed: canQueryCloud ? liveCareFeed ?? [] : [],
    localCache,
    marketplaceDrafts,
    syncMode,
    setSyncMode,
    pendingUploadCount,
    unsyncedLocalCount,
    staleUnsyncedWarning,
    showStaleUnsyncedModal,
    dismissStaleUnsyncedModal: () => setStaleWarningDismissed(true),
    showOnboardingTour,
    openOnboardingTour: () => setShowOnboardingTour(true),
    closeOnboardingTour: () => {
      setShowOnboardingTour(false);
      void markOnboardingTourCompleted(userProfile.clerkId || 'signed_in');
    },
    cloudHarvestBatches: canQueryCloud ? cloudHarvestBatches : [],
    fetchCloudHarvestBatches,
    eligibleForPurgeCount,
    lastSyncMessage,
    signInWithGoogle,
    signInWithEmail,
    registerWithPhone,
    signInWithPhone,
    requestPasswordResetHelp,
    completeMarketplaceOnboarding,
    setEnableOrchardTools,
    saveAccountSettings,
    signOutToOfflineMode,
    deleteAccountAndData,
    syncPendingToConvex,
    runFourteenDayAutoPurge,
    connectionQuality,
    addOfflineFieldRecord,
    addOfflineHarvestBatch,
    marketplaceListings: canQueryCloud
      ? liveListings ?? []
      : DEMO_MARKETPLACE_LISTINGS,
    myListings: canQueryCloud ? liveMyListings ?? [] : [],
    wholesalers: canQueryCloud ? liveWholesalers ?? [] : DEMO_WHOLESALERS,
    myWholesalerProfile: normalizedMyWholesalerProfile,
    buyRequests: canQueryCloud ? liveBuyRequests ?? [] : DEMO_BUY_REQUESTS,
    marketplaceThreads: canQueryCloud ? liveThreads ?? [] : [],
    activeThreadId,
    setActiveThreadId,
    activeThreadMessages: canQueryCloud ? liveThreadMessages ?? [] : [],
    roleGroupMessages: canQueryCloud ? liveRoleMessages ?? [] : [],
    marketPulse: canQueryCloud ? liveMarketPulse ?? [] : DEMO_MARKET_PULSE,
    inspectingUserId,
    setInspectingUserId,
    inspectingTrustFeedback: canQueryCloud ? liveTrustFeedback ?? [] : [],
    publishOrUpdateCropListing,
    saveOfflineCropDraft,
    deleteOfflineCropDraft,
    syncPendingMarketplaceDrafts,
    updateListingStatus: async (listingId, status) => {
      await markListingStatusMutation({ listingId: listingId as any, status });
    },
    saveWholesalerBuyerProfile: async (input) => {
      const res = (await upsertWholesalerProfileMutation(input)) as {
        isProfileComplete: boolean;
      };
      setLastSyncMessage('Wholesaler Buyer Profile saved.');
      return Boolean(res?.isProfileComplete);
    },
    saveWholesalerBuyRequest: async (input) => {
      await upsertBuyRequestMutation({
        ...input,
        requestId: input.requestId as any,
      });
      setLastSyncMessage(`Buy request "${input.title}" updated.`);
    },
    openOrCreateB2BThread: async (params) => {
      const res = (await getOrCreateThreadMutation({
        listingId: params.listingId as any,
        buyRequestId: params.buyRequestId as any,
        counterpartyUserId: params.counterpartyUserId,
      })) as { threadId: string };
      setActiveThreadId(res?.threadId ?? null);
      return res?.threadId ?? null;
    },
    revealContactAndStartThread: async (params) => {
      const res = (await revealContactMutation({
        listingId: params.listingId as any,
        counterpartyUserId: params.counterpartyUserId,
      })) as {
        threadId: string | null;
        contact: {
          phone: string | null;
          whatsapp: string | null;
          email: string | null;
        } | null;
      };
      if (res?.threadId) setActiveThreadId(res.threadId);
      return {
        threadId: res?.threadId ?? null,
        phone: res?.contact?.phone ?? null,
        whatsapp: res?.contact?.whatsapp ?? null,
        email: res?.contact?.email ?? null,
      };
    },
    sendB2BMessage: async (threadId, body) => {
      await sendThreadMessageMutation({ threadId: threadId as any, body });
    },
    sendB2BStructuredAction: async (threadId, payload) => {
      await sendStructuredActionMutation({
        threadId: threadId as any,
        payload,
      });
    },
    postRoleGroupMessage: async (text) => {
      await sendRoleGroupMessageMutation({ channelId: roleChannelId, text });
    },
    awardCounterpartyBadge: async (params) => {
      await awardTrustBadgeMutation({
        ...params,
        threadId: params.threadId as any,
      });
      setLastSyncMessage('Awarded Trusted Badge & factual feedback.');
      return true;
    },
    submitBadgeDispute: async (feedbackId, disputeReason) => {
      await requestDisputeMutation({
        feedbackId: feedbackId as any,
        disputeReason,
      });
      setLastSyncMessage('Dispute submitted to Admin for review.');
    },
    submitContentReport: async (params) => {
      await reportContentMutation(params);
      setLastSyncMessage('Report submitted for moderation review.');
    },
    blockUserAccount: async (targetUserId) => {
      await blockUserMutation({ targetUserId });
      setLastSyncMessage('User blocked and hidden from your Marketplace feed.');
    },
  };

  return (
    <WalnutCloudContext.Provider value={contextValue}>
      {children}
    </WalnutCloudContext.Provider>
  );
}

/**
 * Fallback Provider when `.env.local` keys are absent (local SQLite + Demo Marketplace)
 */
function FallbackLocalStateProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [userProfile, setUserProfile] =
    useState<GrowerUserProfile>(DEFAULT_PROFILE);
  const [lastRecoveryCode, setLastRecoveryCode] = useState<string | null>(null);
  const [trees, setTrees] = useState<WalnutTree[]>(INITIAL_TREES);
  const [fields, setFields] = useState<OrchardFieldBlock[]>(INITIAL_FIELDS);
  const [localCache, setLocalCache] = useState<LocalCachedRecord[]>(() => {
    purgeLegacySyncedInSqlite();
    return loadOfflineCacheFromSqlite();
  });
  const [warningClockMs, setWarningClockMs] = useState<number>(() => Date.now());
  const [staleWarningDismissed, setStaleWarningDismissed] = useState(false);
  const [showOnboardingTour, setShowOnboardingTour] = useState(false);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setWarningClockMs(Date.now());
        setStaleWarningDismissed(false);
        setLocalCache(loadOfflineCacheFromSqlite());
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    void hasCompletedOnboardingTour(userProfile.clerkId || 'signed_in').then(
      (completed) => {
        if (!completed && !cancelled) {
          timer = setTimeout(() => {
            if (!cancelled) {
              setShowOnboardingTour(true);
            }
          }, 450);
        }
      }
    );
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [isSignedIn, userProfile.clerkId]);
  const [connectionQuality, setConnectionQuality] =
    useState<ConnectionQuality>(() => detectConnectionQuality());
  const syncInFlightRef = useRef(false);
  const [marketplaceDrafts, setMarketplaceDrafts] = useState<
    MarketplaceDraftRecord[]
  >(() => loadMarketplaceDraftsFromSqlite());
  const [syncMode, setSyncMode] = useState<'auto' | 'manual'>('auto');
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);
  const [careSetup, setCareSetup] =
    useState<OrchardCareSetup>(DEFAULT_CARE_SETUP);

  const [listings, setListings] = useState<MarketplaceListingItem[]>(
    DEMO_MARKETPLACE_LISTINGS
  );
  const [wholesalers, setWholesalers] =
    useState<WholesalerDirectoryItem[]>(DEMO_WHOLESALERS);
  const [myWholesalerProfile, setMyWholesalerProfile] =
    useState<WholesalerProfileInput | null>(null);
  const [buyRequests, setBuyRequests] =
    useState<WholesalerBuyRequestItem[]>(DEMO_BUY_REQUESTS);
  const [threads, setThreads] = useState<MarketplaceThreadItem[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messagesByThread, setMessagesByThread] = useState<
    Record<string, MarketplaceMessageItem[]>
  >({});
  const [roleMessages, setRoleMessages] = useState<RoleGroupMessageItem[]>([]);
  const [inspectingUserId, setInspectingUserId] = useState<string | null>(null);

  const addOrchardTree = (name: string, variety: WalnutTree['variety']) => {
    setTrees((prev) => [
      ...prev,
      {
        id: `tree-${Date.now()}`,
        name: name.trim() || `Tree #0${prev.length + 1} • New Area`,
        variety,
        plantedYear: 2024,
        canopyDensity: 'standard',
        healthScore: 95,
        lastCanopyCount: 0,
        estimatedTotalNuts: 0,
        estimatedWeightKg: 0,
        avgNutDiameterMm: 0,
        soilMoisturePct: 65,
        lastScannedLabel: 'Not scanned yet',
      },
    ]);
  };

  const addOfflineFieldRecord = (
    recordType: LocalCachedRecord['recordType'],
    title: string,
    sizeKb = 1480,
    options?: {
      orchardFieldId?: string;
      payloadJson?: string;
    }
  ) => {
    const rec: LocalCachedRecord = {
      id: generateOfflineRecordId('offline'),
      recordType,
      title,
      sizeKb,
      createdAtMs: Date.now(),
      syncStatus: 'PENDING_UPLOAD',
      orchardFieldId: options?.orchardFieldId,
      payloadJson: options?.payloadJson,
      payloadHash: options?.payloadJson
        ? computePayloadHash(options.payloadJson)
        : undefined,
      retryCount: 0,
    };
    const inserted = insertOfflineRecordToSqlite(rec);
    if (!inserted) {
      const storageErr = getLastSqliteWriteError();
      if (storageErr) {
        setLastSyncMessage(storageErr);
        return;
      }
    }
    setLocalCache((prev) => [...prev, rec]);
  };

  const addOfflineHarvestBatch = (params: {
    orchardFieldId?: string;
    lotCode: string;
    variety: string;
    weightKg: number;
    moisturePct?: number;
    hullSplitPct?: number;
    notes?: string;
  }) => {
    const payloadJson = JSON.stringify({
      lotCode: params.lotCode,
      variety: params.variety,
      weightKg: params.weightKg,
      moisturePct: params.moisturePct,
      hullSplitPct: params.hullSplitPct,
      notes: params.notes,
    });
    addOfflineFieldRecord(
      'HARVEST_BATCH',
      `Harvest Batch ${params.lotCode} • ${params.weightKg} kg (${params.variety})`,
      12,
      {
        orchardFieldId: params.orchardFieldId,
        payloadJson,
      }
    );
  };

  const orchardCareAndScan = useOrchardCareAndScanState({
    fields,
    careSetup,
    setFields,
    setTrees,
    onAddOfflineScanRecord: (title, sizeKb) =>
      addOfflineFieldRecord('YOLO_SCAN', title, sizeKb),
    setLastSyncMessage,
  });

  const contextValue: WalnutCloudContextValue = {
    isCloudConfigured: false,
    isSignedIn,
    isOnlineSyncReady: isSignedIn,
    userProfile,
    lastRecoveryCode,
    clearLastRecoveryCode: () => setLastRecoveryCode(null),
    trees,
    addOrchardTree,
    careTasks: orchardCareAndScan.careTasks,
    toggleCareTask: orchardCareAndScan.toggleCareTask,
    toggleCareTaskPushAlert: orchardCareAndScan.toggleCareTaskPushAlert,
    overdueAlertDismissed: orchardCareAndScan.overdueAlertDismissed,
    dismissOverdueAlert: orchardCareAndScan.dismissOverdueAlert,
    archivedNotificationIds: orchardCareAndScan.archivedNotificationIds,
    archiveMobileNotification: orchardCareAndScan.archiveMobileNotification,
    archiveAllMobileNotifications: orchardCareAndScan.archiveAllMobileNotifications,
    restoreArchivedMobileNotification:
      orchardCareAndScan.restoreArchivedMobileNotification,
    recordedScans: orchardCareAndScan.recordedScans,
    recordCameraScanToStatistics: orchardCareAndScan.recordCameraScanToStatistics,
    sensors: orchardCareAndScan.sensors,
    toggleSensorFrontDisplay: orchardCareAndScan.toggleSensorFrontDisplay,
    setSensorTestStatus: orchardCareAndScan.setSensorTestStatus,
    liveWeather: orchardCareAndScan.liveWeather,
    isFetchingWeather: orchardCareAndScan.isFetchingWeather,
    weatherProviderMode: orchardCareAndScan.weatherProviderMode,
    setWeatherProviderMode: orchardCareAndScan.setWeatherProviderMode,
    mapProvider: orchardCareAndScan.mapProvider,
    setMapProvider: orchardCareAndScan.setMapProvider,
    refreshOrchardLiveWeather: orchardCareAndScan.refreshOrchardLiveWeather,
    fields,
    addOrchardField: async (field) => {
      const id = `field-${Date.now()}`;
      setFields((prev) => [
        {
          ...field,
          id,
          treeSpacingMeters:
            field.treeCount > 0
              ? field.treeSpacingMeters ?? DEFAULT_TREE_SPACING_METERS
              : DEFAULT_TREE_SPACING_METERS,
          quadrants: buildFieldSections(
            field.treeCount,
            makeDefaultQuadrants(0)
          ),
        },
        ...prev,
      ]);
      return id;
    },
    updateOrchardField: async (fieldId, patch) => {
      setFields((prev) =>
        prev.map((f) => {
          if (f.id !== fieldId) return f;
          const nextTreeCount = patch.treeCount ?? f.treeCount;
          const nextQuadrants =
            patch.quadrants ??
            (patch.treeCount !== undefined
              ? buildFieldSections(nextTreeCount, f.quadrants)
              : f.quadrants);
          return { ...f, ...patch, quadrants: nextQuadrants };
        })
      );
    },
    updateQuadrantSample: async (fieldId, quadrantId, patch) => {
      setFields((prev) =>
        prev.map((f) =>
          f.id !== fieldId
            ? f
            : {
                ...f,
                quadrants: f.quadrants.map((q) =>
                  q.quadrantId === quadrantId
                    ? { ...q, ...patch, updatedAtMs: Date.now() }
                    : q
                ),
              }
        )
      );
    },
    attachQuadrantEvidenceBlob: async (fieldId, quadrantId, photoUri) => {
      setFields((prev) =>
        prev.map((f) =>
          f.id !== fieldId
            ? f
            : {
                ...f,
                quadrants: f.quadrants.map((q) =>
                  q.quadrantId === quadrantId
                    ? {
                        ...q,
                        evidenceCount: q.evidenceCount + 1,
                        evidenceLocalUris: [...q.evidenceLocalUris, photoUri],
                        updatedAtMs: Date.now(),
                      }
                    : q
                ),
              }
        )
      );
    },
    careSetup,
    updateCareSetup: (patch) =>
      setCareSetup((prev) => ({ ...prev, ...patch, isCustomizedByUser: true })),
    resetCareSetupToDefaults: () => setCareSetup(DEFAULT_CARE_SETUP),
    updateGrowerPreferences: async (patch) => {
      setUserProfile((prev) => ({
        ...prev,
        experienceLevel: patch.experienceLevel ?? prev.experienceLevel,
        notificationTopics: patch.notificationTopics ?? prev.notificationTopics,
        pushNotificationsEnabled:
          patch.pushNotificationsEnabled ?? prev.pushNotificationsEnabled,
      }));
      setLastSyncMessage('Updated local grower experience preferences.');
    },
    publishedCareBanner: null,
    careFeed: [],
    localCache,
    marketplaceDrafts,
    syncMode,
    setSyncMode,
    pendingUploadCount: localCache.filter(
      (r) => r.syncStatus === 'PENDING_UPLOAD'
    ).length,
    unsyncedLocalCount: localCache.filter((r) => r.syncStatus !== 'SYNCED')
      .length,
    staleUnsyncedWarning: evaluateStaleUnsyncedWarning(
      localCache,
      warningClockMs
    ),
    showStaleUnsyncedModal:
      evaluateStaleUnsyncedWarning(localCache, warningClockMs).shouldWarn &&
      !staleWarningDismissed,
    dismissStaleUnsyncedModal: () => setStaleWarningDismissed(true),
    showOnboardingTour,
    openOnboardingTour: () => setShowOnboardingTour(true),
    closeOnboardingTour: () => {
      setShowOnboardingTour(false);
      void markOnboardingTourCompleted(userProfile.clerkId || 'signed_in');
    },
    cloudHarvestBatches: [],
    fetchCloudHarvestBatches: async () => [],
    eligibleForPurgeCount: purgeExpiredSyncedCache(localCache).purgedCount,
    lastSyncMessage,
    signInWithGoogle: async () => {
      setIsSignedIn(true);
      setLastSyncMessage('Signed in (Local Demo Mode).');
      return { ok: true };
    },
    signInWithEmail: async (email) => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return {
          ok: false,
          error: 'Enter a valid email address.',
          errorField: 'email',
        };
      }
      setUserProfile((p) => ({
        ...p,
        email: cleanEmail,
        displayName: cleanEmail ? cleanEmail.split('@')[0] : p.displayName,
        authProvider: 'email',
      }));
      setIsSignedIn(true);
      setLastSyncMessage('Signed in (Local Demo Mode).');
      return { ok: true };
    },
    registerWithPhone: async (params) => {
      if (params.displayName.trim().length < 2) {
        return {
          ok: false,
          error: 'Enter your full name or orchard/company name (at least 2 characters).',
          errorField: 'name',
        };
      }
      if (params.password.length < MIN_AUTH_PASSWORD_LENGTH) {
        return {
          ok: false,
          error: `Password must be at least ${MIN_AUTH_PASSWORD_LENGTH} characters.`,
          errorField: 'password',
        };
      }
      let normalizedPhone: string;
      try {
        normalizedPhone = normalizePhoneDigits(params.phone);
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Enter a valid mobile number.',
          errorField: 'phone',
        };
      }
      setUserProfile((p) => ({
        ...p,
        displayName: params.displayName.trim(),
        phone: normalizedPhone,
        email: params.email?.trim() || '',
        authProvider: 'phone',
        accountType: params.accountType,
        enableOrchardTools: params.enableOrchardTools ?? false,
        isMarketplaceOnboardingComplete: true,
      }));
      setIsSignedIn(true);
      setLastSyncMessage(
        `Registered ${normalizedPhone} as ${params.accountType.toUpperCase()} (Local Demo).`
      );
      return { ok: true };
    },
    signInWithPhone: async (phone) => {
      let normalizedPhone: string;
      try {
        normalizedPhone = normalizePhoneDigits(phone);
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Enter a valid mobile number.',
          errorField: 'phone',
        };
      }
      setUserProfile((p) => ({
        ...p,
        phone: normalizedPhone,
        authProvider: 'phone',
      }));
      setIsSignedIn(true);
      return { ok: true };
    },
    requestPasswordResetHelp: async (params) => {
      try {
        normalizePhoneDigits(params.phone);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Enter a valid mobile number with + and country code.',
          errorField: 'phone',
        };
      }
    },
    completeMarketplaceOnboarding: async (params) => {
      setUserProfile((p) => ({
        ...p,
        displayName: params.displayName.trim(),
        phone: normalizePhoneDigits(params.phone),
        whatsapp: params.whatsapp?.trim()
          ? normalizePhoneDigits(params.whatsapp)
          : undefined,
        email: params.email?.trim() || '',
        accountType: params.accountType,
        enableOrchardTools: params.enableOrchardTools ?? false,
        isMarketplaceOnboardingComplete: true,
      }));
      return true;
    },
    setEnableOrchardTools: async (enabled) => {
      setUserProfile((p) => ({ ...p, enableOrchardTools: enabled }));
    },
    saveAccountSettings: async (params) => {
      try {
        const cleanName = params.displayName.trim();
        if (cleanName.length < 2) {
          throw new Error('Display name must be at least 2 characters.');
        }
        const normalizedPhone = normalizePhoneDigits(params.phone);
        const effectiveOrchard =
          params.accountType === 'wholesaler' ? params.enableOrchardTools : false;
        setUserProfile((p) => ({
          ...p,
          displayName: cleanName,
          phone: normalizedPhone,
          whatsapp: params.whatsapp?.trim()
            ? normalizePhoneDigits(params.whatsapp)
            : p.whatsapp,
          email: params.email !== undefined ? params.email.trim() : p.email,
          accountType: params.accountType,
          enableOrchardTools: effectiveOrchard,
          isMarketplaceOnboardingComplete: true,
          region:
            params.accountType === 'wholesaler'
              ? 'Regional Trade Hub'
              : careSetup.locationZone,
          experienceLevel: params.experienceLevel ?? p.experienceLevel,
          notificationTopics: params.notificationTopics ?? p.notificationTopics,
          pushNotificationsEnabled:
            params.pushNotificationsEnabled ?? p.pushNotificationsEnabled,
        }));
        setLastSyncMessage(
          `Saved account settings (${params.accountType.toUpperCase()} • Local Mode).`
        );
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Failed to save settings.';
        setLastSyncMessage(msg);
        return { ok: false, error: msg };
      }
    },
    signOutToOfflineMode: async () => {
      setIsSignedIn(false);
      setLastSyncMessage('Switched to Offline Mode.');
    },
    deleteAccountAndData: async () => {
      clearAllSqliteCache();
      setLocalCache([]);
      setMarketplaceDrafts([]);
      setIsSignedIn(false);
      setLastSyncMessage('Cleared local SQLite cache and signed out.');
      return true;
    },
    syncPendingToConvex: async () => {
      const now = Date.now();
      setWarningClockMs(now);
      if (
        evaluateStaleUnsyncedWarning(loadOfflineCacheFromSqlite(), now)
          .shouldWarn
      ) {
        setStaleWarningDismissed(false);
      }
      setLastSyncMessage(
        'Cloud sync unavailable in Offline Demo Mode — records stay safely queued in local SQLite.'
      );
      return { syncedCount: 0 };
    },
    runFourteenDayAutoPurge: () => {
      const result = purgeExpiredSyncedInSqlite(Date.now());
      setLocalCache(loadOfflineCacheFromSqlite());
      return result;
    },
    connectionQuality,
    addOfflineFieldRecord,
    addOfflineHarvestBatch,
    marketplaceListings: listings,
    myListings: listings.filter((l) => l.userId === userProfile.clerkId),
    wholesalers,
    myWholesalerProfile,
    buyRequests,
    marketplaceThreads: threads,
    activeThreadId,
    setActiveThreadId,
    activeThreadMessages: activeThreadId
      ? messagesByThread[activeThreadId] ?? []
      : [],
    roleGroupMessages: roleMessages,
    marketPulse: DEMO_MARKET_PULSE,
    inspectingUserId,
    setInspectingUserId,
    inspectingTrustFeedback: [],
    publishOrUpdateCropListing: async (input) => {
      const id = input.listingId ?? `listing-${Date.now()}`;
      const item: MarketplaceListingItem = {
        _id: id,
        userId: userProfile.clerkId,
        producerName: userProfile.displayName,
        trustedSellerCount: userProfile.trustedSellerCount,
        verifiedOrchardSummary: input.orchardFieldLocalId
          ? { treeCount: 120, plantedYear: 2019, sampledDiameterMm: input.avgDiameterMm }
          : null,
        title: input.title,
        description: input.description,
        variety: input.variety,
        lotStage: input.lotStage,
        form: input.form,
        availableKg: input.availableKg,
        minOrderKg: input.minOrderKg ?? null,
        avgDiameterMm: input.avgDiameterMm ?? null,
        kernelGrade: input.kernelGrade,
        moisturePct: input.moisturePct ?? null,
        packagingType: input.packagingType,
        dryingMethod: input.dryingMethod,
        loadingLogistics: input.loadingLogistics,
        pricingMode: input.pricingMode,
        pricePerKg: input.pricePerKg ?? null,
        currency: input.currency,
        region: input.region,
        approxLat: null,
        approxLng: null,
        distanceKm: null,
        photos: input.photoUris.map((p) => ({
          slotKey: p.slotKey,
          storageId: p.storageId ?? 'local',
          url: p.localUri,
        })),
        contact: {
          phone: input.showPhone ? input.contactPhone || userProfile.phone : null,
          whatsapp: input.showWhatsapp ? input.contactWhatsapp || null : null,
          email: input.showEmail ? input.contactEmail || null : null,
          showPhone: input.showPhone,
          showWhatsapp: input.showWhatsapp,
          showEmail: input.showEmail,
          allowInAppChat: input.allowInAppChat,
          contactLockedReason: null,
        },
        status: 'active',
        updatedAtMs: Date.now(),
      };
      setListings((prev) => [item, ...prev.filter((l) => l._id !== id)]);
      return id;
    },
    saveOfflineCropDraft: (input, draftState) => {
      const localDraftId = input.localDraftId || `draft-${Date.now()}`;
      upsertMarketplaceDraftInSqlite({
        localDraftId,
        title: input.title || `${input.variety} Draft`,
        variety: input.variety,
        availableKg: input.availableKg,
        payloadJson: JSON.stringify({ ...input, localDraftId }),
        photoSlotsLocalJson: JSON.stringify(input.photoUris),
        draftState,
        updatedAtMs: Date.now(),
      });
      setMarketplaceDrafts(loadMarketplaceDraftsFromSqlite());
      return localDraftId;
    },
    deleteOfflineCropDraft: (localDraftId) => {
      deleteMarketplaceDraftInSqlite(localDraftId);
      setMarketplaceDrafts(loadMarketplaceDraftsFromSqlite());
    },
    syncPendingMarketplaceDrafts: async () => ({ syncedCount: 0 }),
    updateListingStatus: async (listingId, status) => {
      setListings((prev) =>
        prev.map((l) => (l._id === listingId ? { ...l, status } : l))
      );
    },
    saveWholesalerBuyerProfile: async (input) => {
      setMyWholesalerProfile(input);
      const isComplete = Boolean(
        input.companyName &&
          input.contactName &&
          (input.phone || userProfile.phone) &&
          input.region &&
          input.bio &&
          input.howWeWork
      );
      setUserProfile((p) => ({ ...p, isWholesalerProfileComplete: isComplete }));
      setWholesalers((prev) => [
        {
          _id: `buyer-${userProfile.clerkId}`,
          userId: userProfile.clerkId,
          companyName: input.companyName,
          contactName: input.contactName,
          region: input.region,
          bio: input.bio,
          howWeWork: input.howWeWork,
          preferredVarieties: input.preferredVarieties,
          minPurchaseKg: input.minPurchaseKg ?? null,
          maxPurchaseKg: input.maxPurchaseKg ?? null,
          trustedBuyerCount: userProfile.trustedBuyerCount,
          contact: {
            phone: input.showPhone ? input.phone || userProfile.phone : null,
            whatsapp: input.showWhatsapp ? input.whatsapp || null : null,
            email: input.showEmail ? input.email || null : null,
            showPhone: input.showPhone,
            showWhatsapp: input.showWhatsapp,
            showEmail: input.showEmail,
            allowInAppChat: input.allowInAppChat,
            contactLockedReason: null,
          },
          updatedAtMs: Date.now(),
        },
        ...prev.filter((w) => w.userId !== userProfile.clerkId),
      ]);
      return isComplete;
    },
    saveWholesalerBuyRequest: async (input) => {
      const id = input.requestId ?? `req-${Date.now()}`;
      setBuyRequests((prev) => [
        {
          _id: id,
          userId: userProfile.clerkId,
          companyName:
            myWholesalerProfile?.companyName || userProfile.displayName,
          ...input,
          updatedAtMs: Date.now(),
        },
        ...prev.filter((r) => r._id !== id),
      ]);
    },
    openOrCreateB2BThread: async (params) => {
      const tid = `thread-${Date.now()}`;
      setThreads((prev) => [
        {
          _id: tid,
          listingId: params.listingId,
          buyRequestId: params.buyRequestId,
          producerUserId:
            userProfile.accountType === 'producer'
              ? userProfile.clerkId
              : params.counterpartyUserId,
          wholesalerUserId:
            userProfile.accountType === 'wholesaler'
              ? userProfile.clerkId
              : params.counterpartyUserId,
          subjectTitle: 'Walnut Trade Inquiry (Demo)',
          hasProducerReplied: false,
          hasWholesalerReplied: false,
          lastMessageAtMs: Date.now(),
          lastMessagePreview: 'Thread opened',
        },
        ...prev,
      ]);
      setActiveThreadId(tid);
      return tid;
    },
    revealContactAndStartThread: async (params) => ({
      threadId: params.listingId ?? null,
      phone: '+15550100000',
      whatsapp: '+15550100000',
      email: null,
    }),
    sendB2BMessage: async (threadId, body) => {
      setMessagesByThread((prev) => ({
        ...prev,
        [threadId]: [
          ...(prev[threadId] ?? []),
          {
            _id: `msg-${Date.now()}`,
            threadId,
            senderUserId: userProfile.clerkId,
            senderRole: userProfile.accountType,
            messageType: 'text',
            body,
            createdAtMs: Date.now(),
          },
        ],
      }));
    },
    sendB2BStructuredAction: async (threadId, payload) => {
      const body =
        payload.kind === 'sample_request'
          ? `Requested ${payload.sampleWeightKg} kg crack sample`
          : payload.kind === 'price_offer'
          ? `Trade Offer: ${payload.quantityKg} kg @ ${payload.pricePerKg} ${payload.currency}/kg`
          : `Exact Orchard GPS: ${payload.fieldLabel}`;
      setMessagesByThread((prev) => ({
        ...prev,
        [threadId]: [
          ...(prev[threadId] ?? []),
          {
            _id: `msg-${Date.now()}`,
            threadId,
            senderUserId: userProfile.clerkId,
            senderRole: userProfile.accountType,
            messageType: payload.kind,
            body,
            structuredPayload: payload,
            createdAtMs: Date.now(),
          },
        ],
      }));
    },
    postRoleGroupMessage: async (text) => {
      setRoleMessages((prev) => [
        ...prev,
        {
          _id: `rmsg-${Date.now()}`,
          channelId:
            userProfile.accountType === 'wholesaler'
              ? 'buyers_only'
              : 'sellers_only',
          senderClerkId: userProfile.clerkId,
          senderName: userProfile.displayName,
          senderRole:
            userProfile.accountType === 'wholesaler'
              ? 'Wholesaler Buyer'
              : 'Walnut Producer',
          senderRegion: userProfile.region,
          text,
          createdAtMs: Date.now(),
        },
      ]);
    },
    awardCounterpartyBadge: async () => true,
    submitBadgeDispute: async () => {},
    submitContentReport: async () => {},
    blockUserAccount: async () => {},
  };

  return (
    <WalnutCloudContext.Provider value={contextValue}>
      {children}
    </WalnutCloudContext.Provider>
  );
}

export function ConvexClerkAppProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  if (hasLiveConvexAndClerkKeys && convexClient) {
    return (
      <ClerkProvider publishableKey={rawClerkKey} tokenCache={clerkTokenCache}>
        <ConvexProviderWithClerk client={convexClient} useAuth={useAuth}>
          <LiveClerkConvexStateProvider>{children}</LiveClerkConvexStateProvider>
        </ConvexProviderWithClerk>
      </ClerkProvider>
    );
  }

  return <FallbackLocalStateProvider>{children}</FallbackLocalStateProvider>;
}

export function useWalnutCloud() {
  const ctx = useContext(WalnutCloudContext);
  if (!ctx) {
    throw new Error(
      'useWalnutCloud must be used within ConvexClerkAppProvider'
    );
  }
  return ctx;
}
