package com.appligamer.rentenreformgamejag

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayInputStream

class MainActivity : AppCompatActivity() {

    private companion object {
        const val ASSET_DOMAIN = "appassets.androidplatform.net"
        const val ENTRY_URL = "https://$ASSET_DOMAIN/assets/web/index.html"
        const val WATCHDOG_INITIAL_MS = 4500L
        const val WATCHDOG_AFTER_FINISH_MS = 2500L
    }

    private lateinit var rootContainer: FrameLayout
    private var webView: WebView? = null
    private lateinit var loadingOverlay: LinearLayout
    private lateinit var loadingSpinner: ProgressBar
    private lateinit var loadingStatus: TextView
    private lateinit var retryButton: Button
    private lateinit var assetLoader: WebViewAssetLoader

    private val mainHandler = Handler(Looper.getMainLooper())
    private var watchdogRunnable: Runnable? = null
    private var lastJsError: String? = null
    private var renderCrashCount = 0

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        configureSystemBars()
        setContentView(R.layout.activity_main)

        rootContainer = findViewById(R.id.root_container)
        loadingOverlay = findViewById(R.id.loading_overlay)
        loadingSpinner = findViewById(R.id.loading_spinner)
        loadingStatus = findViewById(R.id.loading_status)
        retryButton = findViewById(R.id.retry_button)

        applyEdgeToEdgeInsets()

        assetLoader = WebViewAssetLoader.Builder()
            .setDomain(ASSET_DOMAIN)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        retryButton.setOnClickListener {
            renderCrashCount = 0
            lastJsError = null
            showStatus(getString(R.string.loading_status), showRetry = false)
            loadGame()
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val wv = webView
                if (wv != null && wv.canGoBack()) {
                    wv.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                    isEnabled = true
                }
            }
        })

        val initialWebView = findViewById<WebView?>(R.id.game_webview)
        if (initialWebView == null) {
            showStatus(getString(R.string.webview_missing_error), showRetry = true)
            return
        }

        try {
            configureWebView(initialWebView)
            webView = initialWebView
            loadGame()
        } catch (ex: Throwable) {
            val detail = ex.localizedMessage?.takeIf { it.isNotBlank() }
            val msg = if (detail != null) {
                "${getString(R.string.webview_missing_error)}\n\n($detail)"
            } else {
                getString(R.string.webview_missing_error)
            }
            showStatus(msg, showRetry = true)
        }
    }

    override fun onResume() {
        super.onResume()
        webView?.onResume()
    }

    override fun onPause() {
        webView?.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        cancelWatchdog()
        webView?.let { wv ->
            wv.stopLoading()
            (wv.parent as? ViewGroup)?.removeView(wv)
            wv.destroy()
        }
        webView = null
        super.onDestroy()
    }

    @Suppress("DEPRECATION")
    private fun configureSystemBars() {
        window.decorView.setBackgroundColor(Color.BLACK)
        WindowCompat.setDecorFitsSystemWindows(window, false)

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            window.statusBarColor = Color.BLACK
            window.navigationBarColor = Color.BLACK
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val params = window.attributes
            params.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            window.attributes = params
        }

        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.isAppearanceLightStatusBars = false
        controller.isAppearanceLightNavigationBars = false
    }

    private fun applyEdgeToEdgeInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            windowInsets
        }
        ViewCompat.requestApplyInsets(rootContainer)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView(wv: WebView) {
        if (BuildConfig.DEBUG) {
            WebView.setWebContentsDebuggingEnabled(true)
        }

        wv.setBackgroundColor(Color.BLACK)
        wv.isVerticalScrollBarEnabled = false
        wv.isHorizontalScrollBarEnabled = false
        wv.overScrollMode = View.OVER_SCROLL_NEVER

        val settings = wv.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        @Suppress("DEPRECATION")
        settings.databaseEnabled = true
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.setSupportMultipleWindows(false)
        settings.javaScriptCanOpenWindowsAutomatically = false
        settings.mediaPlaybackRequiresUserGesture = false
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.setSupportZoom(false)
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.textZoom = 100

        wv.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                if (consoleMessage?.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    val msg = consoleMessage.message()
                    if (!msg.isNullOrBlank() && lastJsError == null) {
                        lastJsError = msg
                    }
                }
                return super.onConsoleMessage(consoleMessage)
            }
        }

        wv.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                val url = request?.url ?: return null
                val host = url.host?.lowercase() ?: ""

                if (host == ASSET_DOMAIN) {
                    return assetLoader.shouldInterceptRequest(url)
                }

                // Offline-App: externe Google-Fonts-Anfragen sofort leer beantworten.
                if (host == "fonts.googleapis.com" ||
                    host.endsWith(".fonts.googleapis.com") ||
                    host == "fonts.gstatic.com" ||
                    host.endsWith(".fonts.gstatic.com")
                ) {
                    return WebResourceResponse(
                        "text/css",
                        "utf-8",
                        200,
                        "OK",
                        mapOf("Cache-Control" to "public, max-age=86400"),
                        ByteArrayInputStream(ByteArray(0))
                    )
                }

                return super.shouldInterceptRequest(view, request)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                return handleNavigation(request?.url)
            }

            @Suppress("OVERRIDE_DEPRECATION")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                return handleNavigation(url?.let { Uri.parse(it) })
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                mainHandler.postDelayed({ verifyRootMounted(reportIfEmpty = false) }, 350L)
                scheduleWatchdog(WATCHDOG_AFTER_FINISH_MS)
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    val desc = error?.description?.toString() ?: "Unbekannter Ladefehler"
                    showStatus("Ladefehler: $desc", showRetry = true)
                }
            }

            override fun onRenderProcessGone(
                view: WebView?,
                detail: RenderProcessGoneDetail?
            ): Boolean {
                renderCrashCount += 1
                if (renderCrashCount <= 1) {
                    recreateWebViewAndLoad()
                } else {
                    showStatus(
                        "Der Android WebView-Prozess wurde wiederholt beendet. Tippe auf 'Erneut laden'.",
                        showRetry = true
                    )
                }
                return true
            }
        }
    }

    private fun handleNavigation(uri: Uri?): Boolean {
        if (uri == null) return false
        val scheme = uri.scheme?.lowercase() ?: ""
        val host = uri.host?.lowercase() ?: ""
        if (scheme == "https" && host == ASSET_DOMAIN) {
            return false
        }
        if (scheme == "http" || scheme == "https" || scheme == "mailto") {
            try {
                startActivity(Intent(Intent.ACTION_VIEW, uri))
            } catch (_: ActivityNotFoundException) {
            }
            return true
        }
        return true
    }

    private fun loadGame() {
        cancelWatchdog()
        lastJsError = null
        val wv = webView ?: return
        wv.loadUrl(ENTRY_URL)
        scheduleWatchdog(WATCHDOG_INITIAL_MS)
    }

    private fun recreateWebViewAndLoad() {
        cancelWatchdog()
        val oldWv = webView
        if (oldWv != null) {
            oldWv.stopLoading()
            rootContainer.removeView(oldWv)
            oldWv.destroy()
        }
        try {
            val freshWv = WebView(this)
            freshWv.id = R.id.game_webview
            freshWv.layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            configureWebView(freshWv)
            rootContainer.addView(freshWv, 0)
            webView = freshWv
            showStatus("Simulation wird neu gestartet...", showRetry = false)
            loadGame()
        } catch (ex: Throwable) {
            showStatus(
                "Neustart fehlgeschlagen: ${ex.localizedMessage ?: "Unbekannter Fehler"}",
                showRetry = true
            )
        }
    }

    private fun scheduleWatchdog(delayMs: Long) {
        cancelWatchdog()
        val runnable = Runnable { verifyRootMounted(reportIfEmpty = true) }
        watchdogRunnable = runnable
        mainHandler.postDelayed(runnable, delayMs)
    }

    private fun cancelWatchdog() {
        watchdogRunnable?.let { mainHandler.removeCallbacks(it) }
        watchdogRunnable = null
    }

    private fun verifyRootMounted(reportIfEmpty: Boolean) {
        val wv = webView ?: return
        val probeJs =
            "(function(){var r=document.getElementById('root');return r?r.childElementCount:-1;})()"
        wv.evaluateJavascript(probeJs) { result ->
            val count = result?.trim()?.trim('"')?.toIntOrNull() ?: -1
            if (count > 0) {
                cancelWatchdog()
                hideOverlay()
            } else if (reportIfEmpty) {
                val err = lastJsError
                val hint = if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                    "\n\nTipp: Bitte Android System WebView im Play Store aktualisieren."
                } else {
                    ""
                }
                val msg = if (!err.isNullOrBlank()) {
                    "Startfehler: $err$hint"
                } else {
                    "Die Simulation konnte nicht geladen werden (leerer Root-Container).$hint"
                }
                showStatus(msg, showRetry = true)
            }
        }
    }

    private fun showStatus(message: String, showRetry: Boolean) {
        loadingSpinner.visibility = if (showRetry) View.GONE else View.VISIBLE
        loadingStatus.text = message
        retryButton.visibility = if (showRetry) View.VISIBLE else View.GONE
        loadingOverlay.alpha = 1f
        loadingOverlay.visibility = View.VISIBLE
        loadingOverlay.bringToFront()
    }

    private fun hideOverlay() {
        if (loadingOverlay.visibility != View.VISIBLE) return
        loadingOverlay.animate()
            .alpha(0f)
            .setDuration(200L)
            .withEndAction {
                if (loadingOverlay.alpha == 0f) {
                    loadingOverlay.visibility = View.GONE
                }
            }
            .start()
    }
}
