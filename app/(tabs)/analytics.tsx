import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { AppColorPalette } from '../../src/theme/colors';
import { useWalnutCloud } from '../../src/providers/ConvexClerkProvider';
import { useAppTheme } from '../../src/providers/ThemeProvider';
import { LockedTabNotice } from '../../src/components/LockedTabNotice';
import { HelpButton } from '../../src/components/HelpModal';

export default function BuyerDeskScreen() {
  const router = useRouter();
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const {
    isSignedIn,
    userProfile,
    myWholesalerProfile,
    buyRequests,
    marketplaceListings,
    marketplaceThreads,
    marketPulse,
  } = useWalnutCloud();

  if (!isSignedIn) {
    return (
      <LockedTabNotice
        title="Sign In Required for Buyer Desk"
        description="Sign in to view your Wholesaler Buyer Profile, Buy Requests, and regional walnut trade pulse."
      />
    );
  }

  if (userProfile.accountType !== 'wholesaler') {
    return <Redirect href="/(tabs)/marketplace" />;
  }

  const myActiveRequestsCount = buyRequests.filter(
    (r) => r.userId === userProfile.clerkId && r.status === 'active'
  ).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerActionRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Buyer Desk & Trade Overview</Text>
            <Text style={styles.subtitle}>
              Wholesale purchasing profile, active buy requests & regional supply pulse
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <HelpButton
              help={{
                title: 'Wholesaler Buyer Desk',
                whatItDoes:
                  'Tracks your wholesale Buyer Profile ("How We Work"), active Buy Requests, B2B threads, and regional walnut supply pulse.',
                howToDoIt: [
                  'Ensure your "How We Work" profile status is ACTIVE before requesting producer contact details.',
                  'Review Regional Market Pulse supply volumes and price ranges across varieties.',
                  'Manage account type or dual-role Grower Mode in Account Settings.',
                ],
                whatToExpect:
                  'Your Buyer Desk is dedicated exclusively to wholesale procurement. Orchard & Sensor settings live separately in Account or Orchard Sensors.',
              }}
            />
            <TouchableOpacity
              style={styles.accountHeaderBtn}
              onPress={() => router.push('/auth')}
            >
              <Ionicons
                name="person-circle"
                size={18}
                color={Colors.walnutGreen[800]}
              />
              <Text style={styles.accountHeaderBtnText}>Account</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Buyer Profile & "How We Work" Status */}
        <View style={styles.buyerDeskHero}>
          <View style={styles.cardHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.buyerDeskTitle}>
                {myWholesalerProfile?.companyName || userProfile.displayName}
              </Text>
              <Text style={styles.buyerDeskSub}>
                {myWholesalerProfile?.region || userProfile.region}
              </Text>
            </View>
            <View
              style={[
                styles.statusPillBadge,
                userProfile.isWholesalerProfileComplete
                  ? styles.statusPillActive
                  : styles.statusPillPending,
              ]}
            >
              <Text style={styles.statusPillBadgeText}>
                {userProfile.isWholesalerProfileComplete
                  ? 'ACTIVE'
                  : 'SETUP REQUIRED'}
              </Text>
            </View>
          </View>

          <Text style={styles.howWeWorkPreview}>
            {myWholesalerProfile?.howWeWork ||
              'Add your weighing, sampling, and payment settlement process ("How We Work") so walnut growers can trade with confidence.'}
          </Text>

          {myWholesalerProfile && (
            <Text style={styles.buyerDeskMeta}>
              Varieties: {myWholesalerProfile.preferredVarieties.join(', ')} • Volume:{' '}
              {myWholesalerProfile.minPurchaseKg
                ? `${(myWholesalerProfile.minPurchaseKg / 1000).toFixed(1)}T`
                : 'Any'}{' '}
              –{' '}
              {myWholesalerProfile.maxPurchaseKg
                ? `${(myWholesalerProfile.maxPurchaseKg / 1000).toFixed(0)}T`
                : 'No cap'}
            </Text>
          )}

          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={() => router.push('/(tabs)/marketplace')}
          >
            <Ionicons name="storefront-outline" size={16} color="#FFFFFF" />
            <Text style={styles.primaryActionBtnText}>
              Manage Buyer Profile & Buy Requests →
            </Text>
          </TouchableOpacity>
        </View>

        {/* Wholesale Trade KPIs */}
        <View style={styles.buyerKpiGrid}>
          <View style={styles.buyerKpiCard}>
            <Text style={styles.buyerKpiVal}>{myActiveRequestsCount}</Text>
            <Text style={styles.buyerKpiLbl}>My Buy Requests</Text>
          </View>
          <View style={styles.buyerKpiCard}>
            <Text style={styles.buyerKpiVal}>{marketplaceThreads.length}</Text>
            <Text style={styles.buyerKpiLbl}>Open B2B Threads</Text>
          </View>
          <View style={styles.buyerKpiCard}>
            <Text style={styles.buyerKpiVal}>{marketplaceListings.length}</Text>
            <Text style={styles.buyerKpiLbl}>Market Lots Live</Text>
          </View>
          <View style={styles.buyerKpiCard}>
            <Text style={styles.buyerKpiVal}>
              {userProfile.trustedBuyerCount}
            </Text>
            <Text style={styles.buyerKpiLbl}>Trusted Buyer</Text>
          </View>
        </View>

        {/* Regional Walnut Supply Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Regional Walnut Supply Breakdown (Live Pulse)
          </Text>
          <Text style={styles.cardSub}>
            Active producer volumes and ask ranges across listed varieties
          </Text>
          {marketPulse.length === 0 ? (
            <Text style={styles.buyerDeskMeta}>
              No regional supply buckets recorded yet.
            </Text>
          ) : (
            marketPulse.map((bucket) => (
              <View key={bucket.key} style={styles.pulseRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.treeName}>
                    {bucket.variety} •{' '}
                    {bucket.form === 'in_shell' ? 'In-Shell' : 'Shelled Kernel'}
                  </Text>
                  <Text style={styles.treeSub}>
                    {bucket.activeListingCount} lot(s) •{' '}
                    {(bucket.totalAvailableKg / 1000).toFixed(1)}T available
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.treeYield}>
                    {bucket.minPricePerKg !== undefined &&
                    bucket.maxPricePerKg !== undefined
                      ? `${bucket.currency} ${bucket.minPricePerKg.toFixed(2)}–${bucket.maxPricePerKg.toFixed(2)}/kg`
                      : 'Quote Only'}
                  </Text>
                  <Text style={styles.treeSub}>
                    {bucket.activeBuyRequestCount} active buyer demand
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Account, Export & Privacy */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Account, Export & Privacy</Text>
          <Text style={styles.cardSub}>
            Manage account role, mobile sign-in, GDPR JSON data export, or account deletion in Account Setup.
          </Text>
          <View style={{ gap: 8 }}>
            <TouchableOpacity
              style={styles.secondaryActionBtn}
              onPress={() => router.push('/auth')}
            >
              <Ionicons
                name="settings-outline"
                size={16}
                color={Colors.walnutGreen[900]}
              />
              <Text style={styles.secondaryActionBtnText}>
                Open Account Settings & GDPR Export
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryActionBtn}
              onPress={() => router.push('/legal')}
            >
              <Ionicons
                name="document-text-outline"
                size={16}
                color={Colors.walnutGreen[900]}
              />
              <Text style={styles.secondaryActionBtnText}>
                Privacy Policy & Terms
              </Text>
            </TouchableOpacity>
          </View>
        </View>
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
    gap: 8,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  subtitle: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
    marginBottom: 12,
  },
  accountHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  accountHeaderBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[800],
  },
  buyerDeskHero: {
    backgroundColor: Colors.walnutShell[50],
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.walnutShell[200],
    gap: 8,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  buyerDeskTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.walnutShell[700],
  },
  buyerDeskSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.secondary,
    marginTop: 2,
  },
  statusPillBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusPillActive: {
    backgroundColor: isDark ? '#14532D' : '#DCFCE7',
  },
  statusPillPending: {
    backgroundColor: isDark ? '#451A03' : '#FEF3C7',
  },
  statusPillBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
  },
  howWeWorkPreview: {
    fontSize: 13,
    color: Colors.walnutGreen[900],
    lineHeight: 19,
  },
  buyerDeskMeta: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.walnutGreen[600],
    paddingVertical: 11,
    borderRadius: 12,
    gap: 6,
  },
  primaryActionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  buyerKpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  buyerKpiCard: {
    width: '48%',
    backgroundColor: Colors.surface.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    alignItems: 'center',
  },
  buyerKpiVal: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.walnutGreen[800],
  },
  buyerKpiLbl: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text.secondary,
    marginTop: 2,
  },
  card: {
    backgroundColor: Colors.surface.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.surface.border,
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
  pulseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.walnutGreen[100],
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
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  secondaryActionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
});
