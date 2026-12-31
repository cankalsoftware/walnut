import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { anyApi } from 'convex/server';
import { AppColorPalette } from '../src/theme/colors';
import { useAppTheme } from '../src/providers/ThemeProvider';
import { INITIAL_SHOP_PRODUCTS, ShopProduct } from '../src/data/walnutLifecycle';
import { useWalnutCloud } from '../src/providers/ConvexClerkProvider';
import { getLaunchRingFlags } from '../src/config/launchRing';
import { safeGoBack } from '../src/utils/safeGoBack';

interface ShopOrderSummary {
  _id: string;
  orderRef?: string;
  totalUsd: number;
  shippingAddress: string;
  status: 'pending' | 'paid' | 'shipped';
  paymentMode?: 'inquiry_invoice' | 'stripe_checkout';
  createdAtMs: number;
  items: Array<{ sku: string; name: string; qty: number; priceUsd: number }>;
}

type SubmitShopOrderArgs = {
  items: Array<{ sku: string; qty: number }>;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  paymentMode: 'inquiry_invoice' | 'stripe_checkout';
  notes?: string;
};

function ConvexShopProductLoader({
  onLoaded,
  onOrdersLoaded,
  createOrderRef,
}: {
  onLoaded: (items: ShopProduct[]) => void;
  onOrdersLoaded: (orders: ShopOrderSummary[]) => void;
  createOrderRef: React.MutableRefObject<
    ((args: SubmitShopOrderArgs) => Promise<{
      orderId: string;
      orderRef: string;
      totalUsd: number;
      status: 'pending';
    }>) | null
  >;
}) {
  const rows = useQuery(anyApi.shop.listProducts) as
    | Array<{
        _id: string;
        sku: string;
        name: string;
        category: 'sensor' | 'switch' | 'kit';
        priceUsd: number;
        description: string;
        inStock: boolean;
        imageUrl?: string | null;
      }>
    | undefined;
  const orderRows = useQuery(anyApi.shop.listMyOrders) as
    | ShopOrderSummary[]
    | undefined;
  const createOrderMutation = useMutation(anyApi.shop.createOrder);

  React.useEffect(() => {
    createOrderRef.current = (args) => createOrderMutation(args);
    return () => {
      createOrderRef.current = null;
    };
  }, [createOrderMutation, createOrderRef]);

  React.useEffect(() => {
    if (rows && rows.length > 0) {
      onLoaded(
        rows.map((r) => ({
          id: r._id,
          sku: r.sku,
          name: r.name,
          category: r.category,
          priceUsd: r.priceUsd,
          description: r.description,
          inStock: r.inStock,
          imageUrl: r.imageUrl ?? null,
          iconName:
            r.category === 'switch'
              ? 'toggle'
              : r.category === 'kit'
                ? 'hardware-chip'
                : 'water',
        }))
      );
    }
  }, [rows, onLoaded]);

  React.useEffect(() => {
    if (orderRows) {
      onOrdersLoaded(orderRows);
    }
  }, [orderRows, onOrdersLoaded]);

  return null;
}

export default function OrchardHardwareShopScreen() {
  const router = useRouter();
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const { isCloudConfigured, isSignedIn, userProfile } = useWalnutCloud();
  const [products, setProducts] = useState<ShopProduct[]>(INITIAL_SHOP_PRODUCTS);
  const [filter, setFilter] = useState<'all' | 'sensor' | 'switch' | 'kit'>(
    'all'
  );
  const [cart, setCart] = useState<Record<string, number>>({});
  const [recentOrders, setRecentOrders] = useState<ShopOrderSummary[]>([]);
  const createOrderRef = useRef<
    ((args: SubmitShopOrderArgs) => Promise<{
      orderId: string;
      orderRef: string;
      totalUsd: number;
      status: 'pending';
    }>) | null
  >(null);
  const [checkoutStep, setCheckoutStep] = useState<
    'shop' | 'checkout' | 'order_receipt'
  >('shop');

  const isStripeConfigured = Boolean(
    process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim()
  );
  const [customerName, setCustomerName] = useState(
    userProfile.displayName || 'Orchard Grower'
  );
  const [customerEmail, setCustomerEmail] = useState(userProfile.email || '');
  const [shippingAddress, setShippingAddress] = useState(
    userProfile.region || ''
  );
  const [orderNotes, setOrderNotes] = useState('');
  const [checkoutErrors, setCheckoutErrors] = useState<Record<string, string>>(
    {}
  );
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [submitErrorMsg, setSubmitErrorMsg] = useState<string | null>(null);
  const [lastOrderRef, setLastOrderRef] = useState<string | null>(null);
  const [lastOrderTotal, setLastOrderTotal] = useState<number>(0);
  const [lastPaymentMode, setLastPaymentMode] = useState<
    'inquiry_invoice' | 'stripe_checkout'
  >('inquiry_invoice');

  const isPureWholesaler =
    isSignedIn &&
    userProfile.accountType === 'wholesaler' &&
    !userProfile.enableOrchardTools;
  const launchRing = getLaunchRingFlags();

  if (!launchRing.hardwareShopEnabled) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
          <View
            style={{
              backgroundColor: Colors.surface.card,
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: Colors.surface.border,
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Ionicons
              name="lock-closed-outline"
              size={36}
              color={Colors.walnutGreen[700]}
            />
            <Text
              style={{
                fontSize: 18,
                fontWeight: '800',
                color: Colors.walnutGreen[900],
                textAlign: 'center',
              }}
            >
              Hardware Shop Deferred in Phase 1
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: Colors.text.secondary,
                textAlign: 'center',
                lineHeight: 19,
              }}
            >
              Per ADR-003 / ADR-004, in-app hardware checkout is gated behind
              the Phase 1 scope fence (`EXPO_PUBLIC_LAUNCH_RING=phase1`).
            </Text>
            <TouchableOpacity
              style={{
                width: '100%',
                backgroundColor: Colors.walnutGreen[700],
                paddingVertical: 12,
                borderRadius: 12,
                alignItems: 'center',
              }}
              onPress={() => safeGoBack(router)}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
                Go Back
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (isPureWholesaler) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
          <View
            style={{
              backgroundColor: Colors.surface.card,
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: Colors.surface.border,
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Ionicons
              name="hardware-chip-outline"
              size={36}
              color={Colors.walnutGreen[700]}
            />
            <Text
              style={{
                fontSize: 18,
                fontWeight: '800',
                color: Colors.walnutGreen[900],
                textAlign: 'center',
              }}
            >
              Orchard Hardware Shop Is for Growers
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: Colors.text.secondary,
                textAlign: 'center',
                lineHeight: 19,
              }}
            >
              Soil moisture probes and drip irrigation valves are hidden while
              you are in Wholesaler Buyer-Only mode. If you also own walnut
              orchards, enable Grower / Orchard Mode in Account Settings.
            </Text>
            <TouchableOpacity
              style={{
                width: '100%',
                backgroundColor: Colors.walnutGreen[600],
                paddingVertical: 12,
                borderRadius: 12,
                alignItems: 'center',
              }}
              onPress={() => router.replace('/(tabs)/marketplace')}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
                Return to Marketplace
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                width: '100%',
                backgroundColor: Colors.walnutGreen[100],
                paddingVertical: 11,
                borderRadius: 12,
                alignItems: 'center',
              }}
              onPress={() => router.push('/auth')}
            >
              <Text
                style={{
                  color: Colors.walnutGreen[900],
                  fontWeight: '800',
                  fontSize: 13,
                }}
              >
                Enable Grower Mode in Account →
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const visibleProducts =
    filter === 'all'
      ? products
      : products.filter((p) => p.category === filter);

  const basketItems = products
    .filter((p) => (cart[p.id] || 0) > 0)
    .map((p) => ({
      product: p,
      qty: cart[p.id] || 0,
      lineTotal: (cart[p.id] || 0) * p.priceUsd,
    }));

  const addToCart = (product: ShopProduct) => {
    setCart((prev) => ({
      ...prev,
      [product.id]: (prev[product.id] || 0) + 1,
    }));
  };

  const decrementFromCart = (productId: string) => {
    setCart((prev) => {
      const nextQty = (prev[productId] || 0) - 1;
      if (nextQty <= 0) {
        const { [productId]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [productId]: nextQty };
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => {
      const { [productId]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const totalItems = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const totalPrice = products.reduce(
    (sum, p) => sum + (cart[p.id] || 0) * p.priceUsd,
    0
  );

  const handleProceedToCheckout = () => {
    if (totalItems === 0) return;
    if (!isSignedIn) {
      router.push('/auth');
      return;
    }
    setCheckoutErrors({});
    setSubmitErrorMsg(null);
    setCheckoutStep('checkout');
  };

  const handleSubmitOrder = async () => {
    const errors: Record<string, string> = {};
    if (!customerName.trim()) {
      errors.customerName = 'Required: enter your full or company name';
    }
    if (!customerEmail.trim() || !customerEmail.includes('@')) {
      errors.customerEmail = 'Required: enter a valid receipt email';
    }
    if (!shippingAddress.trim()) {
      errors.shippingAddress = 'Required: enter your orchard delivery address';
    }

    if (Object.keys(errors).length > 0) {
      setCheckoutErrors(errors);
      return;
    }

    if (!isCloudConfigured || !createOrderRef.current) {
      setSubmitErrorMsg(
        'Cloud shop orders require a live Convex connection and signed-in account.'
      );
      return;
    }

    setCheckoutErrors({});
    setSubmitErrorMsg(null);
    setSubmittingOrder(true);
    const chosenMode: 'inquiry_invoice' | 'stripe_checkout' = isStripeConfigured
      ? 'stripe_checkout'
      : 'inquiry_invoice';

    try {
      const result = await createOrderRef.current({
        items: basketItems.map(({ product, qty }) => ({
          sku: product.sku,
          qty,
        })),
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        shippingAddress: shippingAddress.trim(),
        paymentMode: chosenMode,
        notes: orderNotes.trim() || undefined,
      });
      setLastOrderRef(result.orderRef);
      setLastOrderTotal(result.totalUsd);
      setLastPaymentMode(chosenMode);
      setCart({});
      setOrderNotes('');
      setCheckoutStep('order_receipt');
    } catch (err) {
      setSubmitErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit order.'
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  // REAL CONVEX-PERSISTED ORDER CHECKOUT
  if (checkoutStep === 'checkout') {
    return (
      <SafeAreaView style={styles.safeArea}>
        {isCloudConfigured && (
          <ConvexShopProductLoader
            onLoaded={setProducts}
            onOrdersLoaded={setRecentOrders}
            createOrderRef={createOrderRef}
          />
        )}
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => setCheckoutStep('shop')}
            >
              <Ionicons
                name="arrow-back"
                size={18}
                color={Colors.walnutGreen[900]}
              />
              <Text style={styles.backBtnText}>Back to Basket &amp; Shop</Text>
            </TouchableOpacity>

            <View style={styles.stripeTestPill}>
              <Ionicons
                name="shield-checkmark"
                size={14}
                color={isDark ? '#A5B4FC' : '#4338CA'}
              />
              <Text style={styles.stripeTestPillText}>
                {isStripeConfigured ? 'STRIPE READY' : 'INQUIRY / INVOICE'}
              </Text>
            </View>
          </View>

          <View style={styles.stripeHeaderCard}>
            <View style={styles.stripeBrandRow}>
              <Text style={styles.stripeLogo}>WalnutIQ Dispatch</Text>
              <View style={styles.stripeSandboxTag}>
                <Text style={styles.stripeSandboxTagText}>
                  {isStripeConfigured ? 'STRIPE CHECKOUT' : 'PENDING INVOICE'}
                </Text>
              </View>
            </View>
            <Text style={styles.stripeHeroAmount}>${totalPrice.toFixed(2)} USD</Text>
            <Text style={styles.stripeHeroSub}>
              {isStripeConfigured
                ? 'Order persists to Convex as pending before hosted Stripe settlement'
                : 'Off-platform invoice checkout • Server verifies catalog SKU prices'}
            </Text>
          </View>

          <View style={styles.productCard}>
            <Text style={styles.stripeSectionTitle}>
              Order Summary ({totalItems} item{totalItems === 1 ? '' : 's'})
            </Text>
            {basketItems.length === 0 ? (
              <Text style={styles.productDesc}>
                Basket is empty. Go back to add sensors.
              </Text>
            ) : (
              basketItems.map(({ product, qty, lineTotal }) => (
                <View key={product.id} style={styles.basketLineRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.basketLineTitle}>{product.name}</Text>
                    <Text style={styles.basketLineMeta}>
                      ${product.priceUsd} × {qty} • {product.sku}
                    </Text>
                  </View>
                  <View style={styles.qtyStepper}>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => decrementFromCart(product.id)}
                    >
                      <Ionicons name="remove" size={14} color={Colors.walnutGreen[900]} />
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{qty}</Text>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => addToCart(product)}
                    >
                      <Ionicons name="add" size={14} color={Colors.walnutGreen[900]} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.basketLinePrice}>${lineTotal}</Text>
                </View>
              ))
            )}
            <View style={styles.stripeTotalDivider} />
            <View style={styles.stripeTotalRow}>
              <Text style={styles.basketLineMeta}>Estimated Total</Text>
              <Text style={styles.stripeTotalVal}>${totalPrice.toFixed(2)}</Text>
            </View>
          </View>

          <View style={styles.productCard}>
            <Text style={styles.stripeSectionTitle}>
              Orchard Delivery &amp; Contact
            </Text>

            <Text style={styles.stripeInputLabel}>Full / Orchard Name *</Text>
            <TextInput
              style={[
                styles.stripeInput,
                checkoutErrors.customerName && styles.stripeInputError,
              ]}
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="e.g. Orchard Grower"
            />
            {checkoutErrors.customerName && (
              <Text style={styles.stripeErrorText}>{checkoutErrors.customerName}</Text>
            )}

            <Text style={styles.stripeInputLabel}>Receipt Email *</Text>
            <TextInput
              style={[
                styles.stripeInput,
                checkoutErrors.customerEmail && styles.stripeInputError,
              ]}
              value={customerEmail}
              onChangeText={setCustomerEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="you@orchard.com"
            />
            {checkoutErrors.customerEmail && (
              <Text style={styles.stripeErrorText}>{checkoutErrors.customerEmail}</Text>
            )}

            <Text style={styles.stripeInputLabel}>Delivery Address / Orchard Pin *</Text>
            <TextInput
              style={[
                styles.stripeInput,
                checkoutErrors.shippingAddress && styles.stripeInputError,
              ]}
              value={shippingAddress}
              onChangeText={setShippingAddress}
              placeholder="Street, Town, Region"
            />
            {checkoutErrors.shippingAddress && (
              <Text style={styles.stripeErrorText}>{checkoutErrors.shippingAddress}</Text>
            )}

            <Text style={styles.stripeInputLabel}>Dispatch Notes (Optional)</Text>
            <TextInput
              style={styles.stripeInput}
              value={orderNotes}
              onChangeText={setOrderNotes}
              placeholder="Valve thread size, delivery window, gate code..."
            />
          </View>

          {submitErrorMsg && (
            <View style={styles.stripeSummaryErrBox}>
              <Text style={styles.stripeErrorText}>{submitErrorMsg}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.stripePayBtn,
              (totalItems === 0 || submittingOrder) && { opacity: 0.5 },
            ]}
            disabled={totalItems === 0 || submittingOrder}
            onPress={() => void handleSubmitOrder()}
          >
            <Ionicons name="checkmark-done" size={16} color="#FFFFFF" />
            <Text style={styles.stripePayBtnText}>
              {submittingOrder
                ? 'Saving Order to Cloud...'
                : isStripeConfigured
                ? `Submit Order & Proceed ($${totalPrice.toFixed(2)})`
                : `Submit Order Inquiry ($${totalPrice.toFixed(2)})`}
            </Text>
          </TouchableOpacity>
          <Text style={styles.stripeFootnote}>
            {isStripeConfigured
              ? 'Hosted Stripe checkout uses server-verified catalog SKU pricing; raw card numbers are never stored in the mobile app.'
              : 'Persists your hardware order in Convex with pending status; configure EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY & STRIPE_SECRET_KEY when enabling live Stripe payment.'}
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // PERSISTED ORDER CONFIRMATION RECEIPT
  if (checkoutStep === 'order_receipt') {
    return (
      <SafeAreaView style={styles.safeArea}>
        {isCloudConfigured && (
          <ConvexShopProductLoader
            onLoaded={setProducts}
            onOrdersLoaded={setRecentOrders}
            createOrderRef={createOrderRef}
          />
        )}
        <ScrollView
          style={styles.container}
          contentContainerStyle={[styles.content, { paddingTop: 28 }]}
        >
          <View style={styles.receiptCard}>
            <View style={styles.receiptIconCircle}>
              <Ionicons
                name="checkmark-circle"
                size={44}
                color={isDark ? '#4ADE80' : '#15803D'}
              />
            </View>
            <Text style={styles.receiptTitle}>
              {lastPaymentMode === 'stripe_checkout'
                ? 'Order Recorded (Stripe Checkout Ready)'
                : 'Hardware Order Recorded'}
            </Text>
            <Text style={styles.receiptAmount}>
              ${lastOrderTotal.toFixed(2)} USD
            </Text>
            <Text style={styles.receiptMeta}>
              Ref: {lastOrderRef} • Receipt to {customerEmail}
            </Text>
            <Text style={styles.receiptBody}>
              Shipping to {customerName} ({shippingAddress}). Status is set to pending in Convex and your basket has been cleared.
            </Text>

            <TouchableOpacity
              style={styles.stripePayBtn}
              onPress={() => setCheckoutStep('shop')}
            >
              <Ionicons name="cart-outline" size={16} color="#FFFFFF" />
              <Text style={styles.stripePayBtnText}>Return to Shop</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {isCloudConfigured && (
        <ConvexShopProductLoader
          onLoaded={setProducts}
          onOrdersLoaded={setRecentOrders}
          createOrderRef={createOrderRef}
        />
      )}
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => safeGoBack(router)}
          >
            <Ionicons
              name="arrow-back"
              size={18}
              color={Colors.walnutGreen[900]}
            />
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cartPill}
            onPress={() => {
              if (totalItems > 0) handleProceedToCheckout();
            }}
          >
            <Ionicons name="cart" size={15} color={Colors.walnutGreen[900]} />
            <Text style={styles.cartPillText}>
              {totalItems} items • ${totalPrice}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>Orchard Sensors & Switches Shop</Text>
        <Text style={styles.subtitle}>
          Plug-and-play soil probes, weather stations, and smart irrigation
          switches built for WalnutIQ.
        </Text>

        {/* Category Filter */}
        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'sensor', label: 'Sensors' },
              { key: 'switch', label: 'Switches' },
              { key: 'kit', label: 'Starter Kits' },
            ] as const
          ).map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[
                styles.filterChip,
                filter === f.key && styles.filterChipActive,
              ]}
              onPress={() => setFilter(f.key)}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === f.key && styles.filterTextActive,
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Active Basket Card (stays visible and editable until Checkout Pay) */}
        {basketItems.length > 0 && (
          <View style={styles.basketCard}>
            <View style={styles.basketHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="basket" size={17} color={Colors.walnutGreen[900]} />
                <Text style={styles.basketTitle}>
                  Your Basket ({totalItems} item{totalItems === 1 ? '' : 's'})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setCart({})}>
                <Text style={styles.clearLinkText}>Clear</Text>
              </TouchableOpacity>
            </View>

            {basketItems.map(({ product, qty, lineTotal }) => (
              <View key={product.id} style={styles.basketLineRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.basketLineTitle}>{product.name}</Text>
                  <Text style={styles.basketLineMeta}>
                    ${product.priceUsd} each • Subtotal ${lineTotal}
                  </Text>
                </View>
                <View style={styles.qtyStepper}>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => decrementFromCart(product.id)}
                  >
                    <Ionicons name="remove" size={14} color={Colors.walnutGreen[900]} />
                  </TouchableOpacity>
                  <Text style={styles.qtyText}>{qty}</Text>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => addToCart(product)}
                  >
                    <Ionicons name="add" size={14} color={Colors.walnutGreen[900]} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.qtyBtn, { marginLeft: 4 }]}
                    onPress={() => removeFromCart(product.id)}
                  >
                    <Ionicons name="trash-outline" size={13} color="#B91C1C" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={handleProceedToCheckout}
            >
              <Ionicons name="bag-check-outline" size={18} color="#FFFFFF" />
              <Text style={styles.checkoutBtnText}>
                {isStripeConfigured
                  ? `Place Order • Stripe Checkout ($${totalPrice}) →`
                  : `Submit Order Inquiry ($${totalPrice}) →`}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Product List */}
        {visibleProducts.map((item) => {
          const qty = cart[item.id] || 0;
          return (
            <View key={item.id} style={styles.productCard}>
              <View style={styles.productTop}>
                {item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 12,
                      backgroundColor: Colors.walnutGreen[100],
                    }}
                  />
                ) : (
                  <View style={styles.iconCircle}>
                    <Ionicons
                      name={item.iconName as any}
                      size={22}
                      color={Colors.walnutGreen[800]}
                    />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.productCategory}>
                    {item.category.toUpperCase()} • {item.sku}
                  </Text>
                  <Text style={styles.productName}>{item.name}</Text>
                </View>
                <Text style={styles.productPrice}>${item.priceUsd}</Text>
              </View>

              <Text style={styles.productDesc}>{item.description}</Text>

              <View style={styles.productFooter}>
                <Text style={styles.stockText}>
                  {item.inStock ? '● In Stock • Ready to Ship' : 'Out of Stock'}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {qty > 0 && (
                    <TouchableOpacity
                      style={styles.minusBtn}
                      onPress={() => decrementFromCart(item.id)}
                    >
                      <Ionicons name="remove" size={16} color={Colors.walnutGreen[900]} />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.addBtn}
                    onPress={() => addToCart(item)}
                  >
                    <Ionicons name="add" size={16} color="#FFFFFF" />
                    <Text style={styles.addBtnText}>
                      {qty > 0 ? `Add (${qty} in Basket)` : 'Add to Basket'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}

        {/* Bottom Checkout Button */}
        {totalItems > 0 && (
          <TouchableOpacity
            style={styles.checkoutBtn}
            onPress={handleProceedToCheckout}
          >
            <Ionicons name="bag-check-outline" size={18} color="#FFFFFF" />
            <Text style={styles.checkoutBtnText}>
              {isStripeConfigured
                ? `Proceed to Checkout (${totalItems} items • $${totalPrice})`
                : `Submit Order Inquiry (${totalItems} items • $${totalPrice})`}
            </Text>
          </TouchableOpacity>
        )}

        {/* Recent Persisted Hardware Orders */}
        {recentOrders.length > 0 && (
          <View style={[styles.productCard, { marginTop: 14 }]}>
            <Text style={styles.stripeSectionTitle}>
              My Recent Hardware Orders ({recentOrders.length})
            </Text>
            {recentOrders.slice(0, 5).map((ord) => (
              <View key={ord._id} style={styles.basketLineRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.basketLineTitle}>
                    {ord.orderRef ?? ord._id.slice(-8)} • ${ord.totalUsd.toFixed(2)}
                  </Text>
                  <Text style={styles.basketLineMeta}>
                    {ord.items.map((i) => `${i.qty}× ${i.sku}`).join(', ')} •{' '}
                    {ord.shippingAddress}
                  </Text>
                </View>
                <Text style={styles.stockText}>{ord.status.toUpperCase()}</Text>
              </View>
            ))}
          </View>
        )}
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
  cartPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.walnutGreen[200],
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    gap: 6,
  },
  cartPillText: {
    fontSize: 12,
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
    marginBottom: 14,
    lineHeight: 18,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterChip: {
    backgroundColor: Colors.surface.card,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  filterChipActive: {
    backgroundColor: Colors.walnutGreen[700],
    borderColor: Colors.walnutGreen[800],
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.walnutGreen[900],
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  basketCard: {
    backgroundColor: Colors.walnutGreen[100],
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[400],
    marginBottom: 14,
    gap: 8,
  },
  basketHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  basketTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  clearLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: isDark ? '#F87171' : '#B91C1C',
  },
  basketLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.walnutGreen[200],
  },
  basketLineTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  basketLineMeta: {
    fontSize: 11,
    color: Colors.text.secondary,
  },
  basketLinePrice: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    minWidth: 44,
    textAlign: 'right',
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    minWidth: 18,
    textAlign: 'center',
  },
  productCard: {
    backgroundColor: Colors.surface.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    marginBottom: 12,
  },
  productTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.walnutGreen[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  productCategory: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.walnutShell[700],
  },
  productName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  productPrice: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.walnutGreen[700],
  },
  productDesc: {
    fontSize: 12,
    color: Colors.text.secondary,
    lineHeight: 17,
    marginBottom: 12,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stockText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.walnutGreen[700],
  },
  minusBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.walnutGreen[600],
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 4,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 13,
    borderRadius: 12,
    gap: 8,
    marginTop: 4,
  },
  checkoutBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  stripeTestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: isDark ? '#252B48' : '#EEF2FF',
    borderWidth: 1,
    borderColor: isDark ? '#4F46E5' : '#C7D2FE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  stripeTestPillText: {
    fontSize: 10,
    fontWeight: '900',
    color: isDark ? '#A5B4FC' : '#4338CA',
  },
  stripeHeaderCard: {
    backgroundColor: '#1E1B4B',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
  },
  stripeBrandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  stripeLogo: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  stripeSandboxTag: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  stripeSandboxTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  stripeHeroAmount: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  stripeHeroSub: {
    fontSize: 12,
    color: '#C7D2FE',
    marginTop: 4,
  },
  stripeSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginBottom: 8,
  },
  stripeTotalDivider: {
    height: 1,
    backgroundColor: Colors.walnutGreen[200],
    marginVertical: 8,
  },
  stripeTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  stripeTotalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  stripeTotalVal: {
    fontSize: 18,
    fontWeight: '900',
    color: isDark ? '#A5B4FC' : '#1E1B4B',
  },
  stripeCardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  fillTestCardBtn: {
    backgroundColor: isDark ? '#252B48' : '#EEF2FF',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: isDark ? '#4F46E5' : '#C7D2FE',
  },
  fillTestCardBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: isDark ? '#A5B4FC' : '#4338CA',
  },
  stripeInputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginTop: 8,
    marginBottom: 4,
  },
  stripeInput: {
    backgroundColor: Colors.walnutGreen[50],
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13,
    color: Colors.walnutGreen[900],
  },
  stripeInputError: {
    borderColor: isDark ? '#F87171' : '#DC2626',
    borderWidth: 1.5,
    backgroundColor: isDark ? '#3B1518' : '#FEF2F2',
  },
  stripeErrorText: {
    fontSize: 11,
    fontWeight: '700',
    color: isDark ? '#FCA5A5' : '#B91C1C',
    marginTop: 4,
  },
  stripeSummaryErrBox: {
    backgroundColor: isDark ? '#3B1518' : '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: isDark ? '#B91C1C' : '#FCA5A5',
    padding: 10,
    marginBottom: 10,
  },
  stripePayBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginTop: 4,
  },
  stripePayBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  stripeFootnote: {
    fontSize: 11,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 16,
  },
  receiptCard: {
    backgroundColor: Colors.surface.card,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    alignItems: 'center',
    gap: 10,
  },
  receiptIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: isDark ? '#152C1E' : '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    textAlign: 'center',
  },
  receiptAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: isDark ? '#A5B4FC' : '#4F46E5',
  },
  receiptMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text.secondary,
    textAlign: 'center',
  },
  receiptBody: {
    fontSize: 13,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 6,
  },
  clearBasketBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.walnutGreen[100],
    alignItems: 'center',
  },
  clearBasketBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
});
