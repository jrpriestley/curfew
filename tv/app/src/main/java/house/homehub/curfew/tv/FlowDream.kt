package house.homehub.curfew.tv

import android.annotation.SuppressLint
import android.graphics.Color
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.service.dreams.DreamService
import android.webkit.CookieManager
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient

/**
 * The Fire TV's own screensaver: curfew's (/tv/flow, in the theme last chosen with OK
 * or in Settings, a cookie this shares with the app), until any key wakes the TV. It
 * starts when the TV's screensaver would (Settings > Display & Sounds > Screensaver >
 * Start Time). Fire OS's settings offer only Amazon's screensaver, so it's chosen over
 * adb: settings put secure screensaver_components house.homehub.curfew.tvapp/house.homehub.curfew.tv.FlowDream
 */
class FlowDream : DreamService() {
    private var web: WebView? = null
    private val handler = Handler(Looper.getMainLooper())
    // The TV link's key, on to the screensaver rather than the dashboard.
    private val flow = Uri.parse(BuildConfig.TV_URL).buildUpon().path("/tv/flow").build().toString()
    private val retry = Runnable { web?.loadUrl(flow) }

    @SuppressLint("SetJavaScriptEnabled") // as in MainActivity: only homehub's /tv pages
    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        isInteractive = false // any key wakes the TV
        isFullscreen = true
        isScreenBright = true
        web = WebView(this).apply {
            setBackgroundColor(Color.BLACK) // the screensaver's space, while it loads
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false // its sound, if chosen (no key can start it: any key ends the dream)
            webViewClient = Client()
            loadUrl(flow)
        }
        setContentView(web)
        window?.let(::preferSixty)
    }

    override fun onDetachedFromWindow() {
        handler.removeCallbacks(retry)
        CookieManager.getInstance().flush()
        web?.destroy()
        web = null
        super.onDetachedFromWindow()
    }

    private inner class Client : WebViewClient() {
        /** Stay on homehub's /tv. */
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
            !(request.url.host == Uri.parse(flow).host && request.url.path?.startsWith("/tv") == true)

        /** No hint of keys to press: any of them wakes the TV. */
        override fun onPageFinished(view: WebView, url: String) {
            view.evaluateJavascript("document.documentElement.classList.add('dream')", null)
        }

        /** homehub not answering: black, and another try in half a minute. */
        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) {
                view.loadUrl("about:blank")
                handler.removeCallbacks(retry)
                handler.postDelayed(retry, 30_000)
            }
        }
    }
}
