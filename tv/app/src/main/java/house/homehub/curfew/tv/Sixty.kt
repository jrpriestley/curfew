package house.homehub.curfew.tv

import android.view.Window
import kotlin.math.abs

/**
 * Ask for the screen's 60 Hz mode, at the size it's at. Fire OS leaves it at whatever a film
 * last set (24, 48 or 50 Hz, seen in the frame reports), where the screensaver can't draw an
 * even 30 frames a second. Nothing changes if there's no such mode.
 */
fun preferSixty(window: Window) {
    @Suppress("DEPRECATION")
    val display = window.windowManager.defaultDisplay ?: return
    val now = display.mode
    val best = display.supportedModes
        .filter { it.physicalWidth == now.physicalWidth && it.physicalHeight == now.physicalHeight }
        .minByOrNull { abs(it.refreshRate - 60f) } ?: return
    if (abs(best.refreshRate - 60f) < 1f && best.modeId != now.modeId) {
        window.attributes = window.attributes.apply { preferredDisplayModeId = best.modeId }
    }
}
