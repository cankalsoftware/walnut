import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHorizontalTabScrollX,
  computeScrollOffsetFromTrackY,
  computeScrollTrackMetrics,
} from '../src/utils/scrollTrackMath.ts';

test('computeScrollTrackMetrics returns non-scrollable for zero viewport', () => {
  const result = computeScrollTrackMetrics({
    viewportHeight: 0,
    contentHeight: 1200,
    scrollY: 0,
  });
  assert.deepEqual(result, {
    isScrollable: false,
    thumbHeight: 0,
    thumbTop: 0,
    maxScroll: 0,
  });
});

test('computeScrollTrackMetrics returns non-scrollable when content fits', () => {
  const fitting = computeScrollTrackMetrics({
    viewportHeight: 500,
    contentHeight: 500,
    scrollY: 0,
  });
  assert.equal(fitting.isScrollable, false);
  assert.equal(fitting.maxScroll, 0);

  const tinyOverflow = computeScrollTrackMetrics({
    viewportHeight: 500,
    contentHeight: 504,
    scrollY: 0,
  });
  assert.equal(tinyOverflow.isScrollable, false);
});

test('computeScrollTrackMetrics handles 21-card overflow at top, mid, and bottom', () => {
  const viewportHeight = 480;
  const contentHeight = 21 * 140; // 2940px
  const maxScroll = contentHeight - viewportHeight; // 2460px

  const top = computeScrollTrackMetrics({
    viewportHeight,
    contentHeight,
    scrollY: 0,
  });
  assert.equal(top.isScrollable, true);
  assert.equal(top.maxScroll, maxScroll);
  assert.equal(top.thumbTop, 0);
  assert.ok(top.thumbHeight >= 36);

  const mid = computeScrollTrackMetrics({
    viewportHeight,
    contentHeight,
    scrollY: maxScroll / 2,
  });
  const maxThumbTop = viewportHeight - mid.thumbHeight;
  assert.ok(Math.abs(mid.thumbTop - maxThumbTop / 2) < 0.001);

  const bottom = computeScrollTrackMetrics({
    viewportHeight,
    contentHeight,
    scrollY: maxScroll,
  });
  assert.ok(Math.abs(bottom.thumbTop - maxThumbTop) < 0.001);
});

test('computeScrollTrackMetrics enforces minThumbHeight clamp', () => {
  const result = computeScrollTrackMetrics({
    viewportHeight: 300,
    contentHeight: 10000,
    scrollY: 0,
    minThumbHeight: 40,
  });
  assert.equal(result.isScrollable, true);
  assert.equal(result.thumbHeight, 40);
});

test('computeScrollTrackMetrics clamps negative and overshot scrollY', () => {
  const viewportHeight = 400;
  const contentHeight = 1600;

  const neg = computeScrollTrackMetrics({
    viewportHeight,
    contentHeight,
    scrollY: -120,
  });
  assert.equal(neg.thumbTop, 0);

  const over = computeScrollTrackMetrics({
    viewportHeight,
    contentHeight,
    scrollY: 9999,
  });
  assert.ok(Math.abs(over.thumbTop - (viewportHeight - over.thumbHeight)) < 0.001);
});

test('computeScrollOffsetFromTrackY maps top, middle, bottom, and clamps bounds', () => {
  const viewportHeight = 400;
  const thumbHeight = 80;
  const maxScroll = 1200;

  assert.equal(
    computeScrollOffsetFromTrackY({
      trackY: 0,
      viewportHeight,
      thumbHeight,
      maxScroll,
    }),
    0
  );

  assert.equal(
    computeScrollOffsetFromTrackY({
      trackY: -50,
      viewportHeight,
      thumbHeight,
      maxScroll,
    }),
    0
  );

  assert.equal(
    computeScrollOffsetFromTrackY({
      trackY: 200,
      viewportHeight,
      thumbHeight,
      maxScroll,
    }),
    600
  );

  assert.equal(
    computeScrollOffsetFromTrackY({
      trackY: 360,
      viewportHeight,
      thumbHeight,
      maxScroll,
    }),
    1200
  );

  assert.equal(
    computeScrollOffsetFromTrackY({
      trackY: 999,
      viewportHeight,
      thumbHeight,
      maxScroll,
    }),
    1200
  );

  assert.equal(
    computeScrollOffsetFromTrackY({
      trackY: 150,
      viewportHeight,
      thumbHeight,
      maxScroll: 0,
    }),
    0
  );
});

test('computeHorizontalTabScrollX returns 0 when all tabs fit', () => {
  assert.equal(
    computeHorizontalTabScrollX({
      tabX: 200,
      tabWidth: 90,
      viewportWidth: 360,
      contentWidth: 320,
      currentScrollX: 20,
    }),
    0
  );
});

test('computeHorizontalTabScrollX keeps scroll unchanged when tab is fully visible', () => {
  assert.equal(
    computeHorizontalTabScrollX({
      tabX: 120,
      tabWidth: 100,
      viewportWidth: 360,
      contentWidth: 720,
      currentScrollX: 60,
      edgePadding: 16,
    }),
    60
  );
});

test('computeHorizontalTabScrollX reveals halfway-clipped right tab and clamps off-screen tabs', () => {
  // Tab sits from 300..420 while viewport shows 0..340 (half-clipped on right).
  const revealClipped = computeHorizontalTabScrollX({
    tabX: 300,
    tabWidth: 120,
    viewportWidth: 340,
    contentWidth: 760,
    currentScrollX: 0,
    edgePadding: 16,
  });
  assert.equal(revealClipped, 190);

  // Far right 6th tab clamps to maxScroll = 760 - 340 = 420.
  const farRight = computeHorizontalTabScrollX({
    tabX: 640,
    tabWidth: 120,
    viewportWidth: 340,
    contentWidth: 760,
    currentScrollX: 0,
    edgePadding: 16,
  });
  assert.equal(farRight, 420);
});

test('computeHorizontalTabScrollX reveals halfway-clipped left tab and clamps at 0', () => {
  // Tab sits from 80..200 while viewport shows 140..480 (clipped on left).
  const revealLeft = computeHorizontalTabScrollX({
    tabX: 80,
    tabWidth: 120,
    viewportWidth: 340,
    contentWidth: 760,
    currentScrollX: 140,
    edgePadding: 16,
  });
  assert.equal(revealLeft, 0);
});

test('computeHorizontalTabScrollX aligns wide tab left edge without exceeding maxScroll', () => {
  assert.equal(
    computeHorizontalTabScrollX({
      tabX: 120,
      tabWidth: 400,
      viewportWidth: 320,
      contentWidth: 600,
      currentScrollX: 0,
    }),
    120
  );

  assert.equal(
    computeHorizontalTabScrollX({
      tabX: 350,
      tabWidth: 400,
      viewportWidth: 320,
      contentWidth: 600,
      currentScrollX: 0,
    }),
    280
  );
});

