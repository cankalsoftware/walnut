import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  GestureResponderEvent,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import {
  computeScrollOffsetFromTrackY,
  computeScrollTrackMetrics,
} from '../utils/scrollTrackMath';

export interface TopSheetPopupProps {
  visible: boolean;
  onClose: () => void;
  mode?: 'overlay' | 'modal';
  zIndex?: number;
  sheetBackgroundColor?: string;
  scrollResetKey?: string | number;
  header: React.ReactNode;
  subHeader?: React.ReactNode;
  footer?: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function TopSheetPopup({
  visible,
  onClose,
  mode = 'overlay',
  zIndex = 100,
  sheetBackgroundColor,
  scrollResetKey,
  header,
  subHeader,
  footer,
  contentContainerStyle,
  children,
}: TopSheetPopupProps) {
  const { colors: Colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const tabBarClearance =
    84 + Math.max(insets.bottom, Platform.OS === 'ios' ? 18 : 10);
  const topPad = Math.max(insets.top, 8) + 8;

  const [containerHeight, setContainerHeight] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const [railHeight, setRailHeight] = useState(0);

  const scrollViewRef = useRef<ScrollView | null>(null);
  const dragStartLocYRef = useRef(0);
  const dragStartPageYRef = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const styles = useMemo(
    () => createStyles(Colors, isDark, topPad),
    [Colors, isDark, topPad]
  );

  // Reset vertical scroll when opening or switching internal tabs/topics.
  useEffect(() => {
    if (!visible) return;
    setScrollY(0);
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
  }, [visible, scrollResetKey]);

  // Handle Android back button and Web Escape key for non-Modal overlay sheets.
  useEffect(() => {
    if (!visible || mode !== 'overlay') return;

    const backSub =
      Platform.OS === 'android'
        ? BackHandler.addEventListener('hardwareBackPress', () => {
            onCloseRef.current();
            return true;
          })
        : null;

    let webKeyHandler: ((e: KeyboardEvent) => void) | null = null;
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.addEventListener === 'function'
    ) {
      webKeyHandler = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onCloseRef.current();
        }
      };
      window.addEventListener('keydown', webKeyHandler);
    }

    return () => {
      backSub?.remove();
      if (
        webKeyHandler &&
        typeof window !== 'undefined' &&
        typeof window.removeEventListener === 'function'
      ) {
        window.removeEventListener('keydown', webKeyHandler);
      }
    };
  }, [visible, mode]);

  const availableHeight =
    containerHeight > 0
      ? containerHeight
      : Math.max(260, windowHeight - tabBarClearance);
  const maxSheetHeight = Math.max(240, Math.floor(availableHeight * 0.96));

  const metrics = useMemo(
    () =>
      computeScrollTrackMetrics({
        viewportHeight,
        contentHeight,
        scrollY,
      }),
    [viewportHeight, contentHeight, scrollY]
  );

  const effectiveRailHeight = railHeight > 0 ? railHeight : viewportHeight;
  const railScale =
    metrics.isScrollable && viewportHeight > 0 && effectiveRailHeight > 0
      ? effectiveRailHeight / viewportHeight
      : 1;
  const visualThumbHeight = Math.min(
    effectiveRailHeight,
    Math.max(metrics.isScrollable ? 24 : 0, metrics.thumbHeight * railScale)
  );
  const maxVisualThumbTop = Math.max(0, effectiveRailHeight - visualThumbHeight);
  const visualThumbTop =
    metrics.maxScroll > 0
      ? Math.min(
          maxVisualThumbTop,
          Math.max(0, (scrollY / metrics.maxScroll) * maxVisualThumbTop)
        )
      : 0;

  const scrollToTrackY = (trackY: number) => {
    const nextY = computeScrollOffsetFromTrackY({
      trackY,
      viewportHeight: effectiveRailHeight,
      thumbHeight: visualThumbHeight,
      maxScroll: metrics.maxScroll,
    });
    scrollViewRef.current?.scrollTo({ y: nextY, animated: false });
    setScrollY(nextY);
  };

  const handleTrackGrant = (e: GestureResponderEvent) => {
    const locY = e.nativeEvent.locationY ?? 0;
    dragStartLocYRef.current = locY;
    dragStartPageYRef.current = e.nativeEvent.pageY ?? 0;
    scrollToTrackY(locY);
  };

  const handleTrackMove = (e: GestureResponderEvent) => {
    const deltaY = (e.nativeEvent.pageY ?? 0) - dragStartPageYRef.current;
    const nextTrackY = dragStartLocYRef.current + deltaY;
    scrollToTrackY(nextTrackY);
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setScrollY(e.nativeEvent.contentOffset.y);
  };

  const sheetBody = (
    <>
      <Pressable
        style={styles.backdropFill}
        onPress={onClose}
        accessibilityLabel="Dismiss popup"
      />
      <View
        style={[
          styles.sheet,
          { maxHeight: maxSheetHeight },
          sheetBackgroundColor ? { backgroundColor: sheetBackgroundColor } : null,
        ]}
      >
        {/* Fixed header — never covered or shrunk */}
        <View style={styles.fixedSlot}>{header}</View>

        {/* Fixed inner tabs / sub-header — never covered or shrunk */}
        {subHeader ? (
          <View style={[styles.fixedSlot, styles.subHeaderSlot]}>
            {subHeader}
          </View>
        ) : null}

        {/* Scrollable body with optional right-side interactive slide bar */}
        <View style={styles.scrollRow}>
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollView}
            contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
            scrollEventThrottle={16}
            onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)}
            onContentSizeChange={(_, h) => setContentHeight(h)}
            onScroll={handleScroll}
          >
            {children}
          </ScrollView>

          {metrics.isScrollable ? (
            <View
              style={styles.slideTouchArea}
              accessibilityLabel="Scroll bar"
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderTerminationRequest={() => false}
              onResponderGrant={handleTrackGrant}
              onResponderMove={handleTrackMove}
            >
              <View
                pointerEvents="none"
                style={styles.slideTrack}
                onLayout={(e) => setRailHeight(e.nativeEvent.layout.height)}
              >
                <View
                  pointerEvents="none"
                  style={[
                    styles.slideThumb,
                    {
                      top: visualThumbTop,
                      height: visualThumbHeight,
                    },
                  ]}
                />
              </View>
            </View>
          ) : null}
        </View>

        {/* Fixed footer — never covered or shrunk */}
        {footer ? <View style={styles.fixedSlot}>{footer}</View> : null}
      </View>
    </>
  );

  if (mode === 'modal') {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onClose}
      >
        <View
          pointerEvents="box-none"
          style={[styles.modalOuter, { paddingBottom: tabBarClearance }]}
        >
          <View
            style={styles.modalAboveTabs}
            onLayout={(e) => setContainerHeight(e.nativeEvent.layout.height)}
          >
            {sheetBody}
          </View>
        </View>
      </Modal>
    );
  }

  if (!visible) {
    return null;
  }

  return (
    <View
      style={[styles.overlayRoot, { zIndex, elevation: zIndex }]}
      onLayout={(e) => setContainerHeight(e.nativeEvent.layout.height)}
    >
      {sheetBody}
    </View>
  );
}

const createStyles = (
  Colors: AppColorPalette,
  isDark: boolean,
  topPad: number
) =>
  StyleSheet.create({
    overlayRoot: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      justifyContent: 'flex-start',
    },
    modalOuter: {
      flex: 1,
      justifyContent: 'flex-start',
    },
    modalAboveTabs: {
      flex: 1,
      position: 'relative',
      justifyContent: 'flex-start',
    },
    backdropFill: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(17, 26, 15, 0.56)',
    },
    sheet: {
      width: '100%',
      backgroundColor: Colors.surface.card,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
      borderBottomWidth: 1.5,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: Colors.walnutGreen[300],
      paddingHorizontal: 16,
      paddingBottom: 14,
      paddingTop: topPad,
      overflow: 'hidden',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.45 : 0.18,
      shadowRadius: 12,
      elevation: 12,
    },
    fixedSlot: {
      flexShrink: 0,
      flexGrow: 0,
    },
    subHeaderSlot: {
      zIndex: 2,
    },
    scrollRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      flexShrink: 1,
      flexGrow: 0,
      minHeight: 0,
      overflow: 'hidden',
    },
    scrollView: {
      flex: 1,
      minHeight: 0,
    },
    scrollContent: {
      flexGrow: 0,
    },
    slideTouchArea: {
      width: 22,
      paddingLeft: 10,
      paddingRight: 2,
      paddingVertical: 4,
      justifyContent: 'flex-start',
      flexShrink: 0,
    },
    slideTrack: {
      width: 8,
      flex: 1,
      borderRadius: 999,
      backgroundColor: isDark
        ? 'rgba(207, 227, 196, 0.18)'
        : 'rgba(46, 94, 42, 0.16)',
      overflow: 'hidden',
    },
    slideThumb: {
      position: 'absolute',
      left: 0,
      right: 0,
      borderRadius: 999,
      backgroundColor: Colors.walnutGreen[700],
    },
  });
