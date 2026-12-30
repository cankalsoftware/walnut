import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Platform,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { AppColorPalette } from '../src/theme/colors';
import { GROWTH_CURVE_SERIES } from '../src/data/walnutLifecycle';
import { useWalnutCloud } from '../src/providers/ConvexClerkProvider';
import { useAppTheme } from '../src/providers/ThemeProvider';
import { LockedTabNotice } from '../src/components/LockedTabNotice';
import { HelpButton } from '../src/components/HelpModal';
import { LegalLinksRow } from '../src/components/LegalLinksRow';
import { ThemeModeSelectorCard } from '../src/components/ThemeModeSelectorCard';
import {
  OrchardSensorCard,
  SensorColorLegend,
} from '../src/components/OrchardSensorCard';
import { getLaunchRingFlags } from '../src/config/launchRing';
import {
  buildCloudHarvestLotsCsv,
  type CloudHarvestBatchInput,
} from '../src/domain/contracts/harvestCsv';
import { loadOfflineCacheFromSqlite } from '../src/services/sqliteCache';

export default function OrchardSensorSettingsScreen() {
  const router = useRouter();
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const {
    isSignedIn,
    userProfile,
    trees,
    careSetup,
    updateCareSetup,
    resetCareSetupToDefaults,
    sensors,
    toggleSensorFrontDisplay,
    setSensorTestStatus,
    liveWeather,
    isFetchingWeather,
    weatherProviderMode,
    setWeatherProviderMode,
    refreshOrchardLiveWeather,
    syncMode,
    setSyncMode,
    isCloudConfigured,
    pendingUploadCount,
    unsyncedLocalCount,
    staleUnsyncedWarning,
    fetchCloudHarvestBatches,
    syncPendingToConvex,
    openOnboardingTour,
  } = useWalnutCloud();
  const launchRing = getLaunchRingFlags();
  const [csvExportMessage, setCsvExportMessage] = useState<string | null>(null);

  const handleExportHarvestCsv = async () => {
    if (!isCloudConfigured || !isSignedIn) {
      setCsvExportMessage(
        'Sign in online to export authoritative harvest lots from the cloud database.'
      );
      return;
    }

    if (unsyncedLocalCount > 0) {
      if (pendingUploadCount > 0) {
        await syncPendingToConvex();
      }
      const remainingUnsynced = loadOfflineCacheFromSqlite().filter(
        (r) => r.syncStatus !== 'SYNCED'
      ).length;
      if (remainingUnsynced > 0) {
        setCsvExportMessage(
          `All local SQLite data must finish uploading to the cloud before exporting (${remainingUnsynced} unsynced remaining) so local and cloud data are never mixed.`
        );
        return;
      }
    }

    let latestCloudBatches: CloudHarvestBatchInput[];
    try {
      latestCloudBatches = await fetchCloudHarvestBatches();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Could not find public function')) {
        setCsvExportMessage(
          'Cloud harvest export requires syncing convex/sync.ts to your Convex deployment. Run "npx convex dev" (or "npx convex deploy") and retry.'
        );
      } else {
        setCsvExportMessage(`Could not load cloud harvest lots: ${msg}`);
      }
      return;
    }

    const { csv, rowCount, filename } =
      buildCloudHarvestLotsCsv(latestCloudBatches);
    if (rowCount === 0) {
      setCsvExportMessage(
        'No synced harvest lot records exist in the cloud database yet.'
      );
      return;
    }
    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ title: filename, message: csv });
      }
      setCsvExportMessage(
        `Exported ${rowCount} cloud-verified harvest lot(s) (${filename}).`
      );
    } catch {
      setCsvExportMessage('Export cancelled or unavailable on this device.');
    }
  };

  if (!isSignedIn) {
    return (
      <LockedTabNotice
        title="Sign In Required for Sensor & Orchard Settings"
        description="Sign in to configure your soil type, climate zone, Tuya orchard sensors, and SQLite cloud sync."
      />
    );
  }

  if (
    userProfile.accountType === 'wholesaler' &&
    !userProfile.enableOrchardTools
  ) {
    return <Redirect href="/(tabs)/marketplace" />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerActionRow}>
          <TouchableOpacity
            style={styles.backHeaderBtn}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={18}
              color={Colors.walnutGreen[900]}
            />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Orchard & Sensor Settings</Text>
            <Text style={styles.subtitle}>
              Soil care thresholds, live Tuya sensors, cloud sync & sizing analytics
            </Text>
          </View>
          <HelpButton
            help={{
              title: 'Orchard & Sensor Settings',
              whatItDoes:
                'Configures your connected Tuya orchard sensors, soil moisture thresholds, SQLite-to-Convex sync mode, and seasonal nut sizing benchmarks.',
              howToDoIt: [
                'Toggle which live sensors appear on your Orchard screen.',
                'Select your Soil Type and enter your Location / Climate Zone to calibrate watering intervals.',
                'Keep Sync Mode on Auto for automatic cloud backup when signed in.',
              ],
              whatToExpect:
                'All orchard sensor and soil settings are isolated here cleanly away from Marketplace Buyer Desk pages.',
            }}
          />
        </View>

        {/* App Theme Mode (System / Light / Dark) */}
        <ThemeModeSelectorCard />

        {/* Walnuts Orchard Sensors Menu (Gated behind EXPO_PUBLIC_LAUNCH_RING=full per ADR-003/ADR-004) */}
        {launchRing.liveWeatherAndSensorsEnabled && (
          <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Walnuts Orchard Sensors</Text>
              <Text style={styles.cardSub}>
                Live location weather + 14-day warnings • Tap ? on any card for grower education
              </Text>
            </View>
            <View style={styles.pluginTag}>
              <Text style={styles.pluginTagText}>
                {liveWeather ? 'LIVE API' : 'CONNECTED'}
              </Text>
            </View>
          </View>

          {/* Public No-Key Weather & 14-Day Ag-Soil API Selector */}
          <View style={styles.weatherApiBox}>
            <View style={styles.cardHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.weatherApiTitle}>
                  {liveWeather
                    ? `${liveWeather.locationLabel} • ${liveWeather.conditionSummary}`
                    : 'Free No-Login Weather & 14-Day Ag-Soil API'}
                </Text>
                <Text style={styles.weatherApiSub}>
                  {liveWeather
                    ? `${liveWeather.providerLabel}\n${liveWeather.fourteenDaySummary}`
                    : 'No key or login needed — tap Refresh to fetch live location weather & 14-day frost/rain warnings.'}
                </Text>
              </View>
            </View>

            <View style={[styles.soilRow, { marginTop: 8, marginBottom: 8 }]}>
              {(
                [
                  { id: 'auto_nokey' as const, label: 'Open-Meteo 14d (No Key)' },
                  { id: 'met_norway_ccby4' as const, label: 'MET Norway (CC BY 4.0 Commercial)' },
                ] as const
              ).map((prov) => {
                const active = weatherProviderMode === prov.id;
                return (
                  <TouchableOpacity
                    key={prov.id}
                    style={[styles.soilChip, active && styles.soilChipActive]}
                    onPress={() => {
                      setWeatherProviderMode(prov.id);
                      void refreshOrchardLiveWeather({ provider: prov.id });
                    }}
                  >
                    <Text
                      style={[
                        styles.soilChipText,
                        { fontSize: 10, textAlign: 'center' },
                        active && styles.soilChipTextActive,
                      ]}
                    >
                      {prov.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.refreshWeatherBtn}
              onPress={() =>
                void refreshOrchardLiveWeather({
                  query: careSetup.locationZone,
                })
              }
            >
              <Ionicons name="cloud-download-outline" size={15} color="#FFFFFF" />
              <Text style={styles.shopBtnText}>
                {isFetchingWeather
                  ? 'Fetching Live Location 14-Day Weather...'
                  : 'Refresh Live Weather & 14-Day Warnings'}
              </Text>
            </TouchableOpacity>
          </View>

          <SensorColorLegend />

          {sensors.map((sensor) => (
            <OrchardSensorCard
              key={sensor.id}
              sensor={sensor}
              showControls
              onToggleDisplay={toggleSensorFrontDisplay}
              onSetTestStatus={setSensorTestStatus}
            />
          ))}

          {launchRing.hardwareShopEnabled && (
            <TouchableOpacity
              style={styles.shopBtn}
              onPress={() => router.push('/shop')}
            >
              <Ionicons name="cart-outline" size={16} color="#FFFFFF" />
              <Text style={styles.shopBtnText}>
                Buy Compatible Sensors & Switches →
              </Text>
            </TouchableOpacity>
          )}
          </View>
        )}

        {/* Soil & Location Care Setup */}
        <View style={styles.syncCard}>
          <View style={styles.syncHeader}>
            <Ionicons
              name="leaf"
              size={20}
              color={Colors.walnutGreen[800]}
            />
            <Text style={styles.syncTitle}>
              Soil & Location Care Parameters
            </Text>
          </View>
          <Text style={styles.syncDesc}>
            {careSetup.isCustomizedByUser
              ? 'Using your custom orchard overrides below.'
              : 'Using optimal default walnut care values. Tap any setting to customize for your soil and region.'}
          </Text>

          <Text style={styles.overrideLabel}>Orchard Soil Type</Text>
          <View style={styles.soilRow}>
            {(['loam', 'clay', 'sandy'] as const).map((soil) => {
              const active = careSetup.soilType === soil;
              const defaultInterval =
                soil === 'sandy' ? 5 : soil === 'clay' ? 10 : 7;
              return (
                <TouchableOpacity
                  key={soil}
                  style={[styles.soilChip, active && styles.soilChipActive]}
                  onPress={() =>
                    updateCareSetup({
                      soilType: soil,
                      irrigationIntervalDays: defaultInterval,
                    })
                  }
                >
                  <Text
                    style={[
                      styles.soilChipText,
                      active && styles.soilChipTextActive,
                    ]}
                  >
                    {soil.charAt(0).toUpperCase() + soil.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.overrideLabel}>Location / Climate Zone *</Text>
          <TextInput
            style={[
              styles.overrideInput,
              !careSetup.locationZone.trim() && styles.overrideInputError,
            ]}
            value={careSetup.locationZone}
            onChangeText={(text) => updateCareSetup({ locationZone: text })}
            placeholder="e.g. Zone 8b • Temperate Orchard"
            placeholderTextColor={Colors.text.muted}
          />
          {!careSetup.locationZone.trim() && (
            <Text style={styles.fieldErrorText}>
              Required: enter your orchard region / climate zone
            </Text>
          )}

          <View style={styles.overrideMetricsRow}>
            <View style={styles.overrideMetricBox}>
              <Text style={styles.overrideMetricVal}>
                Every {careSetup.irrigationIntervalDays}d
              </Text>
              <Text style={styles.overrideMetricLbl}>Watering Cycle</Text>
            </View>
            <View style={styles.overrideMetricBox}>
              <Text style={styles.overrideMetricVal}>
                {careSetup.targetSoilMoisturePct}%
              </Text>
              <Text style={styles.overrideMetricLbl}>Target Moisture</Text>
            </View>
            <View style={styles.overrideMetricBox}>
              <Text style={styles.overrideMetricVal}>
                {careSetup.chillHoursTarget} hrs
              </Text>
              <Text style={styles.overrideMetricLbl}>Chill Target</Text>
            </View>
          </View>

          {careSetup.isCustomizedByUser && (
            <TouchableOpacity
              style={styles.purgeBtn}
              onPress={resetCareSetupToDefaults}
            >
              <Ionicons name="refresh" size={16} color="#FFFFFF" />
              <Text style={styles.purgeBtnText}>
                Reset to Optimal Orchard Defaults
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Local SQLite to Cloud Sync Setting */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Orchard Data Sync</Text>
              <Text style={styles.cardSub}>
                Unlimited local SQLite FIFO queue • Cleared immediately after
                cloud approval • 5-day unsynced warning. Pending:{' '}
                {pendingUploadCount}
              </Text>
              {staleUnsyncedWarning.shouldWarn && (
                <Text
                  style={[
                    styles.cardSub,
                    { color: isDark ? '#FCD34D' : '#92400E', fontWeight: '700', marginTop: 4 },
                  ]}
                >
                  Warning: {staleUnsyncedWarning.staleCount} local record(s)
                  unsynced for {staleUnsyncedWarning.oldestAgeDays}+ days —
                  connect to Wi-Fi, 4G, or 5G to sync.
                </Text>
              )}
            </View>
            <View style={styles.pluginTag}>
              <Text style={styles.pluginTagText}>
                {syncMode === 'auto' ? 'AUTO' : 'MANUAL'}
              </Text>
            </View>
          </View>

          <View style={styles.soilRow}>
            {(['auto', 'manual'] as const).map((mode) => {
              const active = syncMode === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  style={[styles.soilChip, active && styles.soilChipActive]}
                  onPress={() => setSyncMode(mode)}
                >
                  <Text
                    style={[
                      styles.soilChipText,
                      active && styles.soilChipTextActive,
                    ]}
                  >
                    {mode === 'auto' ? 'Auto Sync (Default)' : 'Manual Sync'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={styles.purgeBtn}
            onPress={() => void syncPendingToConvex()}
          >
            <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
            <Text style={styles.purgeBtnText}>
              Sync Pending Records Now ({pendingUploadCount})
            </Text>
          </TouchableOpacity>

          {launchRing.harvestLotCsvExportEnabled && (
            <>
              <TouchableOpacity
                style={[styles.purgeBtn, { marginTop: 8, backgroundColor: Colors.walnutShell[700] }]}
                onPress={() => void handleExportHarvestCsv()}
              >
                <Ionicons name="download-outline" size={16} color="#FFFFFF" />
                <Text style={styles.purgeBtnText}>
                  Export Harvest Lots CSV (EP-05)
                </Text>
              </TouchableOpacity>
              {csvExportMessage && (
                <Text style={[styles.cardSub, { marginTop: 6 }]}>
                  {csvExportMessage}
                </Text>
              )}
            </>
          )}
        </View>

        {/* Help, How-To Guide & Contact */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Help, How-To Guide & Contact</Text>
          <Text style={styles.cardSub}>
            Replay the quick visual walkthrough, browse FAQs, or contact support & data protection.
          </Text>
          <TouchableOpacity
            style={styles.helpBtnPrimary}
            onPress={openOnboardingTour}
          >
            <Ionicons name="play-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.helpBtnTextPrimary}>
              Quick How-To Guide (Animated Tour)
            </Text>
          </TouchableOpacity>
          <View style={styles.helpBtnRow}>
            <TouchableOpacity
              style={styles.helpBtnSecondary}
              onPress={() => router.push('/help')}
            >
              <Ionicons
                name="help-circle-outline"
                size={18}
                color={Colors.walnutGreen[900]}
              />
              <Text style={styles.helpBtnTextSecondary}>Help & FAQ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.helpBtnSecondary}
              onPress={() => router.push('/contact')}
            >
              <Ionicons
                name="mail-outline"
                size={18}
                color={Colors.walnutGreen[900]}
              />
              <Text style={styles.helpBtnTextSecondary}>Contact & Support</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Nut Diameter Growth Progression Chart */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Seasonal Walnut Sizing Curve (May – Oct)
          </Text>
          <Text style={styles.cardSub}>
            Compares measured nut diameter (mm) against target Chandler variety curve
          </Text>

          <View style={styles.barsContainer}>
            {GROWTH_CURVE_SERIES.map((item) => {
              const barHeight = Math.round((item.actualMm / 40) * 120);
              return (
                <View key={item.month} style={styles.barColumn}>
                  <Text style={styles.barValue}>{item.actualMm}mm</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { height: barHeight }]} />
                  </View>
                  <Text style={styles.barMonth}>{item.month}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Tree-by-Tree Yield Table */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Orchard Tree Statistics Breakdown</Text>
          {trees.map((t) => (
            <View key={t.id} style={styles.treeRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.treeName}>{t.name}</Text>
                <Text style={styles.treeSub}>
                  {t.variety} • Age {new Date().getFullYear() - t.plantedYear} yrs •{' '}
                  Soil Moisture {t.soilMoisturePct}%
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.treeYield}>
                  {t.estimatedTotalNuts} nuts ({t.estimatedWeightKg} kg)
                </Text>
                <Text style={styles.treeSub}>
                  Avg {t.avgNutDiameterMm} mm
                </Text>
              </View>
            </View>
          ))}
        </View>

        <LegalLinksRow />
      </ScrollView>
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
  headerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  backHeaderBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  subtitle: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  syncCard: {
    backgroundColor: Colors.walnutGreen[200],
    borderRadius: 16,
    padding: 15,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[400],
  },
  syncHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  syncTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  syncDesc: {
    fontSize: 12,
    color: Colors.walnutGreen[900],
    lineHeight: 18,
    marginBottom: 10,
  },
  overrideLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginBottom: 5,
  },
  soilRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  soilChip: {
    flex: 1,
    backgroundColor: Colors.surface.card,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
  },
  soilChipActive: {
    backgroundColor: Colors.walnutGreen[700],
    borderColor: Colors.walnutGreen[800],
  },
  soilChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  soilChipTextActive: {
    color: '#FFFFFF',
  },
  overrideInput: {
    backgroundColor: Colors.surface.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: Colors.walnutGreen[900],
    marginBottom: 10,
  },
  overrideInputError: {
    borderColor: '#DC2626',
    borderWidth: 1.5,
    backgroundColor: isDark ? '#321414' : '#FEF2F2',
  },
  fieldErrorText: {
    fontSize: 11,
    fontWeight: '700',
    color: isDark ? '#FCA5A5' : '#B91C1C',
    marginTop: -6,
    marginBottom: 8,
  },
  overrideMetricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  overrideMetricBox: {
    flex: 1,
    backgroundColor: Colors.surface.card,
    borderRadius: 10,
    padding: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  overrideMetricVal: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
  },
  overrideMetricLbl: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 2,
    fontWeight: '600',
  },
  purgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.walnutGreen[600],
    paddingVertical: 11,
    borderRadius: 12,
    gap: 6,
  },
  purgeBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  shopBtn: {
    marginTop: 10,
    backgroundColor: Colors.walnutGreen[700],
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shopBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  card: {
    backgroundColor: Colors.surface.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  cardSub: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
    marginBottom: 12,
  },
  pluginTag: {
    backgroundColor: Colors.walnutGreen[200],
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  pluginTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
  },
  sensorSettingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.walnutGreen[100],
    gap: 10,
  },
  sensorIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensorSettingName: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  sensorSettingModel: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 1,
  },
  barsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 10,
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
  },
  barValue: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.walnutGreen[800],
    marginBottom: 4,
  },
  barTrack: {
    width: 24,
    height: 120,
    backgroundColor: Colors.walnutGreen[100],
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    backgroundColor: Colors.walnutGreen[500],
    borderRadius: 8,
  },
  barMonth: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text.secondary,
    marginTop: 6,
  },
  treeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.walnutGreen[100],
  },
  treeName: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  treeSub: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  treeYield: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
  },
  weatherApiBox: {
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 12,
    padding: 11,
    marginBottom: 10,
  },
  weatherApiTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  weatherApiSub: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 3,
    lineHeight: 14,
  },
  refreshWeatherBtn: {
    backgroundColor: Colors.walnutGreen[600],
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  helpBtnPrimary: {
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
  helpBtnTextPrimary: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  helpBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  helpBtnSecondary: {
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
  helpBtnTextSecondary: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
});
