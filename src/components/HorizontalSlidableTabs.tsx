import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import {
  computeHorizontalTabScrollX,
  computeScrollTrackMetrics,
} from '../utils/scrollTrackMath';

export interface SlidableTabItem<T extends string> {
  key: T;
  label: string;
  icon?: string;
  urgent?: boolean;
}

export function HorizontalSlidableTabs<T extends string>({
  tabs,
  activeKey,
  onSelect,
  resetTrigger,
}: {
  tabs: ReadonlyArray<SlidableTabItem<T>>;
  activeKey: T;
  onSelect: (key: T) => void;
  resetTrigger?: boolean | string | number;
}) {
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);

  const scrollRef = useRef<ScrollView | null>(null);
  const tabLayoutsRef = useRef<Record<string, { x: number; width: number }>>({});
  const scrollXRef = useRef(0);

  const [viewportWidth, setViewportWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [scrollX, setScrollX] = useState(0);
  const [railWidth, setRailWidth] = useState(0);
  const [layoutTick, setLayoutTick] = useState(0);

  const maxScroll = Math.max(0, contentWidth - viewportWidth);
  const isScrollable = viewportWidth > 0 && maxScroll > 4;
  const canScrollLeft = isScrollable && scrollX > 4;
  const canScrollRight = isScrollable && scrollX < maxScroll - 4;

  const barMetrics = useMemo(
    () =>
      computeScrollTrackMetrics({
        viewportHeight: viewportWidth,
        contentHeight: contentWidth,
        scrollY: scrollX,
        minThumbHeight: 32,
      }),
    [viewportWidth, contentWidth, scrollX]
  );

  const effectiveRailWidth = railWidth > 0 ? railWidth : viewportWidth;
  const railScale =
    barMetrics.isScrollable && viewportWidth > 0 && effectiveRailWidth > 0
      ? effectiveRailWidth / viewportWidth
      : 1;
  const thumbWidth = Math.min(
    effectiveRailWidth,
    Math.max(barMetrics.isScrollable ? 24 : 0, barMetrics.thumbHeight * railScale)
  );
  const maxThumbLeft = Math.max(0, effectiveRailWidth - thumbWidth);
  const thumbLeft =
    barMetrics.maxScroll > 0
      ? Math.min(
          maxThumbLeft,
          Math.max(0, (scrollX / barMetrics.maxScroll) * maxThumbLeft)
        )
      : 0;

  // Keep the active tab button fully visible on screen (never half-clipped).
  useEffect(() => {
    const layout = tabLayoutsRef.current[activeKey];
    if (!layout || viewportWidth <= 0 || contentWidth <= 0) {
      return;
    }

    const targetX = computeHorizontalTabScrollX({
      tabX: layout.x,
      tabWidth: layout.width,
      viewportWidth,
      contentWidth,
      currentScrollX: scrollXRef.current,
    });

    if (Math.abs(targetX - scrollXRef.current) > 1) {
      scrollRef.current?.scrollTo({ x: targetX, animated: true });
      scrollXRef.current = targetX;
      setScrollX(targetX);
    }
  }, [activeKey, viewportWidth, contentWidth, layoutTick, resetTrigger]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextX = e.nativeEvent.contentOffset.x;
    scrollXRef.current = nextX;
    setScrollX(nextX);
  };

  const slideBy = (direction: -1 | 1) => {
    const step = Math.max(120, Math.round(viewportWidth * 0.7));
    const nextX = Math.min(
      maxScroll,
      Math.max(0, scrollXRef.current + direction * step)
    );
    scrollRef.current?.scrollTo({ x: nextX, animated: true });
    scrollXRef.current = nextX;
    setScrollX(nextX);
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {isScrollable ? (
          <TouchableOpacity
            accessibilityLabel="Scroll tabs left"
            disabled={!canScrollLeft}
            style={[styles.arrowBtn, !canScrollLeft && styles.arrowBtnDisabled]}
            onPress={() => slideBy(-1)}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          >
            <Ionicons
              name="chevron-back"
              size={18}
              color={canScrollLeft ? Colors.walnutGreen[900] : Colors.text.muted}
            />
          </TouchableOpacity>
        ) : null}

        <ScrollView
          ref={scrollRef}
          horizontal
          style={styles.scroll}
          contentContainerStyle={styles.tabsRow}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onLayout={(e) => setViewportWidth(e.nativeEvent.layout.width)}
          onContentSizeChange={(w) => setContentWidth(w)}
          onScroll={handleScroll}
        >
          {tabs.map((tab) => {
            const active = tab.key === activeKey;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.pill,
                  active && styles.pillActive,
                  tab.urgent && !active && styles.pillUrgent,
                ]}
                onPress={() => onSelect(tab.key)}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onLayout={(e) => {
                  const { x, width } = e.nativeEvent.layout;
                  const prev = tabLayoutsRef.current[tab.key];
                  if (!prev || prev.x !== x || prev.width !== width) {
                    tabLayoutsRef.current[tab.key] = { x, width };
                    if (tab.key === activeKey) {
                      setLayoutTick((t) => t + 1);
                    }
                  }
                }}
              >
                {tab.icon ? (
                  <Ionicons
                    name={tab.icon as any}
                    size={13}
                    color={active ? '#FFFFFF' : Colors.walnutGreen[900]}
                  />
                ) : null}
                <Text
                  numberOfLines={1}
                  style={[styles.pillText, active && styles.pillTextActive]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {isScrollable ? (
          <TouchableOpacity
            accessibilityLabel="Scroll tabs right"
            disabled={!canScrollRight}
            style={[styles.arrowBtn, !canScrollRight && styles.arrowBtnDisabled]}
            onPress={() => slideBy(1)}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          >
            <Ionicons
              name="chevron-forward"
              size={18}
              color={
                canScrollRight ? Colors.walnutGreen[900] : Colors.text.muted
              }
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {isScrollable ? (
        <View
          pointerEvents="none"
          style={styles.progressTrack}
          onLayout={(e) => setRailWidth(e.nativeEvent.layout.width)}
        >
          <View
            style={[
              styles.progressThumb,
              {
                left: thumbLeft,
                width: thumbWidth,
              },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flexShrink: 0,
      flexGrow: 0,
      marginBottom: 10,
      gap: 6,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    arrowBtn: {
      width: 32,
      height: 38,
      borderRadius: 10,
      backgroundColor: Colors.walnutGreen[100],
      borderWidth: 1,
      borderColor: Colors.walnutGreen[300],
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    arrowBtnDisabled: {
      opacity: 0.35,
      backgroundColor: Colors.surface.cardTinted,
      borderColor: Colors.walnutGreen[200],
    },
    scroll: {
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
    },
    tabsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    pill: {
      minHeight: 42,
      flexShrink: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      backgroundColor: Colors.surface.card,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      borderRadius: 999,
      paddingHorizontal: 13,
      paddingVertical: 9,
    },
    pillActive: {
      backgroundColor: Colors.walnutGreen[700],
      borderColor: Colors.walnutGreen[800],
    },
    pillUrgent: {
      backgroundColor: isDark ? '#3A1515' : '#FEF2F2',
      borderColor: isDark ? '#991B1B' : '#FCA5A5',
    },
    pillText: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    pillTextActive: {
      color: '#FFFFFF',
    },
    progressTrack: {
      height: 4,
      marginHorizontal: 38,
      borderRadius: 999,
      backgroundColor: isDark
        ? 'rgba(207, 227, 196, 0.18)'
        : 'rgba(46, 94, 42, 0.16)',
      overflow: 'hidden',
    },
    progressThumb: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      borderRadius: 999,
      backgroundColor: Colors.walnutGreen[700],
    },
  });
