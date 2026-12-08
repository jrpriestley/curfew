package house.homehub.curfew.tv

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient

/**
 * curfew on the TV, full screen: homehub's /tv pages, opened with the TV link (its key),
 * which keep themselves fresh. The page reads the remote (left and right for tabs, up
 * and down to scroll, OK to pick); Play/Pause and Menu are handed to it here (the
 * screensaver, zen), and Back returns to Home, then leaves.
 */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private val home: Uri = Uri.parse(BuildConfig.TV_URL)
    private val handler = Handler(Looper.getMainLooper())
    private val retry = Runnable { web.loadUrl(BuildConfig.TV_URL) }

    // JavaScript is the point (curfew's pages drive themselves), and only homehub's /tv
    // pages ever load (Client below). homehub's certificate is trusted through
    // res/xml/network_security_config.xml, its own CA for its name alone.
    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) // a dashboard stays up
        WebView.setWebContentsDebuggingEnabled(BuildConfig.INSPECT)
        web = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#121211")) // curfew's dark background
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false // the screensaver's sound, if chosen, without a key first
            isFocusable = true // the remote's keys go to the page
            isFocusableInTouchMode = true
            webViewClient = Client()
        }
        setContentView(web)
        preferSixty(window)
        web.requestFocus()
        web.loadUrl(BuildConfig.TV_URL)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        @Suppress("DEPRECATION")
        if (hasFocus) {
            window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
                View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
                View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        }
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
    }

    override fun onPause() {
        web.evaluateJavascript("typeof flowHush === 'function' && flowHush()", null) // (its sound: nothing while away)
        web.onPause()
        CookieManager.getInstance().flush() // Settings' choices, zen and the like, kept
        super.onPause()
    }

    /**
     * Play/Pause turns the screensaver on or off, Menu turns zen on or off (or starts the
     * screensaver in it). The page may never see these keys, so they're handed over.
     */
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val call = when (event.keyCode) {
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_MEDIA_PLAY -> "tvFlowToggle"
            KeyEvent.KEYCODE_MENU -> "tvZen"
            else -> return super.dispatchKeyEvent(event)
        }
        if (event.action == KeyEvent.ACTION_UP) {
            web.evaluateJavascript("typeof $call === 'function' && $call()", null)
        }
        return true
    }

    /** Back: from a tab to Home; from Home, out. (Fire OS still sends Back here.) */
    @Suppress("OVERRIDE_DEPRECATION")
    override fun onBackPressed() {
        val at = web.url?.let(Uri::parse)
        if (at != null && at.host == home.host && at.path != "/tv") {
            web.loadUrl("${home.scheme}://${home.encodedAuthority}/tv")
        } else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        handler.removeCallbacks(retry)
        (web.parent as? ViewGroup)?.removeView(web) // detached first, so nothing draws it
        web.destroy()
        super.onDestroy()
    }

    /** While homehub doesn't answer: say so, and try again in half a minute. */
    private fun offline() {
        web.loadDataWithBaseURL(
            null,
            "<body style=\"background:#121211;color:#a9a8a0;font:28px sans-serif;" +
                "display:flex;align-items:center;justify-content:center;height:90vh\">" +
                "homehub isn't answering. Trying again shortly.</body>",
            "text/html",
            "utf-8",
            null,
        )
        handler.removeCallbacks(retry)
        handler.postDelayed(retry, 30_000)
    }

    private inner class Client : WebViewClient() {
        /** Stay on homehub's /tv: anything else (a stray link) goes nowhere. */
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val url = request.url
            return !(url.host == home.host && url.port == home.port &&
                url.path?.startsWith("/tv") == true)
        }

        override fun onReceivedError(
            view: WebView,
            request: WebResourceRequest,
            error: WebResourceError,
        ) {
            if (request.isForMainFrame) offline()
        }
    }
}
