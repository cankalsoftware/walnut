/**
 * Content: Safe Expo Router back navigation with fallback when a modal/deep-link
 * screen is loaded directly or refreshed on Web with an empty history stack.
 * Functions: safeGoBack
 */
export function safeGoBack(
  router: {
    canGoBack: () => boolean;
    back: () => void;
    replace: (href: any) => void;
  },
  fallbackHref: string = '/(tabs)'
): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallbackHref as any);
  }
}
