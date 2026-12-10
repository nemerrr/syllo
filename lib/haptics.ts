/**
 * Trigger haptic feedback on supported devices.
 * Falls back silently on unsupported browsers/desktop.
 */
export function haptic(style: 'light' | 'medium' | 'heavy' = 'light') {
  if (typeof navigator === 'undefined' || !navigator.vibrate) return
  const durations = { light: 10, medium: 20, heavy: 40 }
  try {
    navigator.vibrate(durations[style])
  } catch {
    // Silent — not all contexts allow vibrate
  }
}
