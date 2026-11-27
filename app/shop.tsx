import React, { useMemo, useState } from 'react';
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
import { useQuery } from 'convex/react';
import { anyApi } from 'convex/server';
import { AppColorPalette } from '../src/theme/colors';
import { useAppTheme } from '../src/providers/ThemeProvider';
import { INITIAL_SHOP_PRODUCTS, ShopProduct } from '../src/data/walnutLifecycle';
import { useWalnutCloud } from '../src/providers/ConvexClerkProvider';

function ConvexShopProductLoader({
  onLoaded,
}: {
  onLoaded: (items: ShopProduct[]) => void;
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
  const [checkoutStep, setCheckoutStep] = useState<
    'shop' | 'stripe_checkout' | 'stripe_receipt'
  >('shop');

  // Temporary Stripe Checkout Test Mode State
  const [customerName, setCustomerName] = useState(
    userProfile.displayName || 'Orchard Grower'
  );
  const [customerEmail, setCustomerEmail] = useState(
    userProfile.email || 'grower@walnutiq.test'
  );
  const [shippingAddress, setShippingAddress] = useState(
    userProfile.region || 'Central Valley / Zone 8b'
  );
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('424');
  const [cardholderName, setCardholderName] = useState(
    userProfile.displayName || 'Orchard Grower'
  );
  const [stripeErrors, setStripeErrors] = useState<Record<string, string>>({});
  const [lastPaidRef, setLastPaidRef] = useState<string | null>(null);
  const [lastPaidTotal, setLastPaidTotal] = useState<number>(0);

  const isPureWholesaler =
    isSignedIn &&
    userProfile.accountType === 'wholesaler' &&
    !userProfile.enableOrchardTools;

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

  const handleProceedToStripe = () => {
    if (totalItems === 0) return;
    setStripeErrors({});
    setCheckoutStep('stripe_checkout');
  };

  const fillStripeTestCard = () => {
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('12/28');
    setCardCvc('424');
    if (!cardholderName.trim()) {
      setCardholderName(customerName.trim() || 'Orchard Grower');
    }
    setStripeErrors({});
  };

  const handleSubmitStripePay = () => {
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
    if (cardNumber.replace(/\s+/g, '').length < 12) {
      errors.cardNumber = 'Required: enter a valid test card number (e.g. 4242...)';
    }
    if (!cardExpiry.trim() || cardExpiry.trim().length < 4) {
      errors.cardExpiry = 'Required: MM/YY';
    }
    if (cardCvc.trim().length < 3) {
      errors.cardCvc = 'Required: 3–4 digits';
    }
    if (!cardholderName.trim()) {
      errors.cardholderName = 'Required: enter cardholder name';
    }

    if (Object.keys(errors).length > 0) {
      setStripeErrors(errors);
      return;
    }

    setStripeErrors({});
    setLastPaidRef(`pi_test_walnut_${Date.now().toString().slice(-6)}`);
    setLastPaidTotal(totalPrice);
    setCheckoutStep('stripe_receipt');
  };

  // TEMPORARY STRIPE CHECKOUT PAGE (TEST MODE — Basket Kept Intact Until Payment)
  if (checkoutStep === 'stripe_checkout') {
    return (
      <SafeAreaView style={styles.safeArea}>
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
              <Text style={styles.backBtnText}>Back to Basket & Shop</Text>
            </TouchableOpacity>

            <View style={styles.stripeTestPill}>
              <Ionicons
                name="shield-checkmark"
                size={14}
                color={isDark ? '#A5B4FC' : '#4338CA'}
              />
              <Text style={styles.stripeTestPillText}>STRIPE TEST MODE</Text>
            </View>
          </View>

          <View style={styles.stripeHeaderCard}>
            <View style={styles.stripeBrandRow}>
              <Text style={styles.stripeLogo}>stripe</Text>
              <View style={styles.stripeSandboxTag}>
                <Text style={styles.stripeSandboxTagText}>TEMP TEST SANDBOX</Text>
              </View>
            </View>
            <Text style={styles.stripeHeroAmount}>${totalPrice.toFixed(2)} USD</Text>
            <Text style={styles.stripeHeroSub}>
              Pay WalnutIQ Orchard Hardware • {totalItems} item
              {totalItems === 1 ? '' : 's'} in basket
            </Text>
          </View>

          {/* Basket Items Review (Interactive so tester can adjust qty) */}
          <View style={styles.productCard}>
            <Text style={styles.stripeSectionTitle}>
              Order Summary (Basket Preserved for Testing)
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
              <Text style={styles.basketLineMeta}>Orchard Shipping</Text>
              <Text style={styles.stockText}>Free Dispatch</Text>
            </View>
            <View style={styles.stripeTotalRow}>
              <Text style={styles.stripeTotalLabel}>Total Due</Text>
              <Text style={styles.stripeTotalVal}>${totalPrice.toFixed(2)}</Text>
            </View>
          </View>

          {/* Shipping & Billing Details */}
          <View style={styles.productCard}>
            <Text style={styles.stripeSectionTitle}>
              1. Orchard Delivery & Contact
            </Text>

            <Text style={styles.stripeInputLabel}>Full / Orchard Name *</Text>
            <TextInput
              style={[
                styles.stripeInput,
                stripeErrors.customerName && styles.stripeInputError,
              ]}
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="e.g. Emre Farm / Walnut Grove"
            />
            {stripeErrors.customerName && (
              <Text style={styles.stripeErrorText}>{stripeErrors.customerName}</Text>
            )}

            <Text style={styles.stripeInputLabel}>Receipt Email *</Text>
            <TextInput
              style={[
                styles.stripeInput,
                stripeErrors.customerEmail && styles.stripeInputError,
              ]}
              value={customerEmail}
              onChangeText={setCustomerEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="you@orchard.com"
            />
            {stripeErrors.customerEmail && (
              <Text style={styles.stripeErrorText}>{stripeErrors.customerEmail}</Text>
            )}

            <Text style={styles.stripeInputLabel}>Delivery Address / Orchard Pin *</Text>
            <TextInput
              style={[
                styles.stripeInput,
                stripeErrors.shippingAddress && styles.stripeInputError,
              ]}
              value={shippingAddress}
              onChangeText={setShippingAddress}
              placeholder="Street, Town, Region"
            />
            {stripeErrors.shippingAddress && (
              <Text style={styles.stripeErrorText}>{stripeErrors.shippingAddress}</Text>
            )}
          </View>

          {/* Stripe Test Card Element */}
          <View style={styles.productCard}>
            <View style={styles.stripeCardTitleRow}>
              <Text style={styles.stripeSectionTitle}>
                2. Card Information (Stripe Test)
              </Text>
              <TouchableOpacity
                style={styles.fillTestCardBtn}
                onPress={fillStripeTestCard}
              >
                <Text style={styles.fillTestCardBtnText}>Use 4242 Test Card</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.stripeInputLabel}>Card Number *</Text>
            <TextInput
              style={[
                styles.stripeInput,
                stripeErrors.cardNumber && styles.stripeInputError,
              ]}
              value={cardNumber}
              onChangeText={setCardNumber}
              keyboardType="number-pad"
              placeholder="4242 4242 4242 4242"
            />
            {stripeErrors.cardNumber && (
              <Text style={styles.stripeErrorText}>{stripeErrors.cardNumber}</Text>
            )}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.stripeInputLabel}>Expiry (MM/YY) *</Text>
                <TextInput
                  style={[
                    styles.stripeInput,
                    stripeErrors.cardExpiry && styles.stripeInputError,
                  ]}
                  value={cardExpiry}
                  onChangeText={setCardExpiry}
                  placeholder="12/28"
                />
                {stripeErrors.cardExpiry && (
                  <Text style={styles.stripeErrorText}>{stripeErrors.cardExpiry}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stripeInputLabel}>CVC *</Text>
                <TextInput
                  style={[
                    styles.stripeInput,
                    stripeErrors.cardCvc && styles.stripeInputError,
                  ]}
                  value={cardCvc}
                  onChangeText={setCardCvc}
                  keyboardType="number-pad"
                  placeholder="424"
                />
                {stripeErrors.cardCvc && (
                  <Text style={styles.stripeErrorText}>{stripeErrors.cardCvc}</Text>
                )}
              </View>
            </View>

            <Text style={styles.stripeInputLabel}>Name on Card *</Text>
            <TextInput
              style={[
                styles.stripeInput,
                stripeErrors.cardholderName && styles.stripeInputError,
              ]}
              value={cardholderName}
              onChangeText={setCardholderName}
              placeholder="Cardholder Name"
            />
            {stripeErrors.cardholderName && (
              <Text style={styles.stripeErrorText}>{stripeErrors.cardholderName}</Text>
            )}
          </View>

          {Object.keys(stripeErrors).length > 0 && (
            <View style={styles.stripeSummaryErrBox}>
              <Text style={styles.stripeErrorText}>
                Please fill in the highlighted * fields before pressing Pay.
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.stripePayBtn,
              totalItems === 0 && { opacity: 0.5 },
            ]}
            disabled={totalItems === 0}
            onPress={handleSubmitStripePay}
          >
            <Ionicons name="lock-closed" size={16} color="#FFFFFF" />
            <Text style={styles.stripePayBtnText}>
              {`Pay $${totalPrice.toFixed(2)} with Stripe (Test Mode)`}
            </Text>
          </TouchableOpacity>
          <Text style={styles.stripeFootnote}>
            Temporary Stripe sandbox screen: your basket stays intact for testing until you choose to clear it after payment.
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // TEMP STRIPE TEST PAYMENT RECEIPT
  if (checkoutStep === 'stripe_receipt') {
    return (
      <SafeAreaView style={styles.safeArea}>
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
              Stripe Test Payment Authorized
            </Text>
            <Text style={styles.receiptAmount}>
              ${lastPaidTotal.toFixed(2)} USD
            </Text>
            <Text style={styles.receiptMeta}>
              Ref: {lastPaidRef} • Receipt to {customerEmail}
            </Text>
            <Text style={styles.receiptBody}>
              Shipping to {customerName} ({shippingAddress}). Because this is the temporary Stripe test flow, you can return to your basket with items preserved for another test run or finish and clear the basket.
            </Text>

            <TouchableOpacity
              style={styles.stripePayBtn}
              onPress={() => setCheckoutStep('shop')}
            >
              <Ionicons name="cart-outline" size={16} color="#FFFFFF" />
              <Text style={styles.stripePayBtnText}>
                Return to Shop (Keep Basket Items for Testing)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.clearBasketBtn}
              onPress={() => {
                setCart({});
                setCheckoutStep('shop');
              }}
            >
              <Text style={styles.clearBasketBtnText}>
                Finish Order & Clear Basket
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {isCloudConfigured && <ConvexShopProductLoader onLoaded={setProducts} />}
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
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
              if (totalItems > 0) handleProceedToStripe();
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
              onPress={handleProceedToStripe}
            >
              <Ionicons name="card-outline" size={18} color="#FFFFFF" />
              <Text style={styles.checkoutBtnText}>
                {`Place Order • Stripe Checkout ($${totalPrice}) →`}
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
            onPress={handleProceedToStripe}
          >
            <Ionicons name="card-outline" size={18} color="#FFFFFF" />
            <Text style={styles.checkoutBtnText}>
              {`Proceed to Stripe Checkout (${totalItems} items • $${totalPrice})`}
            </Text>
          </TouchableOpacity>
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
