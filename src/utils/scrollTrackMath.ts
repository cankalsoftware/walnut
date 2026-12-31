export interface ScrollTrackMetrics {
  isScrollable: boolean;
  thumbHeight: number;
  thumbTop: number;
  maxScroll: number;
}

export function computeScrollTrackMetrics({
  viewportHeight,
  contentHeight,
  scrollY,
  minThumbHeight = 36,
}: {
  viewportHeight: number;
  contentHeight: number;
  scrollY: number;
  minThumbHeight?: number;
}): ScrollTrackMetrics {
  const maxScroll = Math.max(0, contentHeight - viewportHeight);
  const isScrollable = viewportHeight > 0 && maxScroll > 4;

  if (!isScrollable) {
    return {
      isScrollable: false,
      thumbHeight: 0,
      thumbTop: 0,
      maxScroll: 0,
    };
  }

  const rawThumbHeight = (viewportHeight / contentHeight) * viewportHeight;
  const thumbHeight = Math.min(
    viewportHeight,
    Math.max(minThumbHeight, rawThumbHeight)
  );
  const maxThumbTop = Math.max(0, viewportHeight - thumbHeight);
  const clampedScrollY = Math.min(maxScroll, Math.max(0, scrollY));
  const thumbTop =
    maxScroll > 0 ? (clampedScrollY / maxScroll) * maxThumbTop : 0;

  return {
    isScrollable: true,
    thumbHeight,
    thumbTop,
    maxScroll,
  };
}

export function computeScrollOffsetFromTrackY({
  trackY,
  viewportHeight,
  thumbHeight,
  maxScroll,
}: {
  trackY: number;
  viewportHeight: number;
  thumbHeight: number;
  maxScroll: number;
}): number {
  if (maxScroll <= 0 || viewportHeight <= 0) {
    return 0;
  }

  const maxThumbTop = Math.max(1, viewportHeight - thumbHeight);
  const desiredTop = Math.min(
    maxThumbTop,
    Math.max(0, trackY - thumbHeight / 2)
  );
  return (desiredTop / maxThumbTop) * maxScroll;
}

export function computeHorizontalTabScrollX({
  tabX,
  tabWidth,
  viewportWidth,
  contentWidth,
  currentScrollX,
  edgePadding = 16,
}: {
  tabX: number;
  tabWidth: number;
  viewportWidth: number;
  contentWidth: number;
  currentScrollX: number;
  edgePadding?: number;
}): number {
  const maxScroll = Math.max(0, contentWidth - viewportWidth);
  if (viewportWidth <= 0 || maxScroll <= 0) {
    return 0;
  }

  const clampedCurrent = Math.min(maxScroll, Math.max(0, currentScrollX));
  if (tabWidth >= viewportWidth) {
    return Math.min(maxScroll, Math.max(0, tabX));
  }

  if (
    tabX - edgePadding >= clampedCurrent &&
    tabX + tabWidth + edgePadding <= clampedCurrent + viewportWidth
  ) {
    return clampedCurrent;
  }

  const centered = tabX - (viewportWidth - tabWidth) / 2;
  return Math.min(maxScroll, Math.max(0, centered));
}

