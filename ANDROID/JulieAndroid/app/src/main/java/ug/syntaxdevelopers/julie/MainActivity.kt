package ug.syntaxdevelopers.julie

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        CookieManager.getInstance().setAcceptCookie(true)
        setContent { MaterialTheme { JulieApp() } }
    }
}

@Composable
private fun JulieApp() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("julie", Context.MODE_PRIVATE) }
    val savedUrl = remember { prefs.getString("server_url", BuildConfig.DEFAULT_API_BASE_URL) ?: BuildConfig.DEFAULT_API_BASE_URL }
    var draftUrl by remember { mutableStateOf(savedUrl) }
    var serverUrl by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf("") }
    var webView by remember { mutableStateOf<WebView?>(null) }
    var canGoBack by remember { mutableStateOf(false) }

    BackHandler(enabled = canGoBack) { webView?.goBack() }
    DisposableEffect(Unit) {
        onDispose {
            webView?.apply { stopLoading(); loadUrl("about:blank"); clearHistory(); removeAllViews(); destroy() }
            webView = null
        }
    }

    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        val activeUrl = serverUrl
        if (activeUrl == null) {
            Column(
                modifier = Modifier.fillMaxSize().padding(24.dp),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.Start
            ) {
                Text("JULIE", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
                Text("Your learning platform", style = MaterialTheme.typography.bodyLarge)
                Spacer(Modifier.height(24.dp))
                OutlinedTextField(
                    value = draftUrl,
                    onValueChange = { draftUrl = it; error = "" },
                    label = { Text("Julie server URL") },
                    placeholder = { Text("https://your-julie-domain") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.height(12.dp))
                Button(
                    onClick = {
                        val raw = draftUrl.trim().trimEnd('/')
                        val uri = Uri.parse(raw)
                        val validScheme = uri.scheme == "https" || (BuildConfig.DEBUG && uri.scheme == "http")
                        if (!validScheme || uri.host.isNullOrBlank() || uri.userInfo != null || uri.query != null || uri.fragment != null) {
                            error = if (BuildConfig.DEBUG) "Enter a valid http(s) server URL." else "A valid HTTPS server URL is required."
                        } else {
                            prefs.edit().putString("server_url", raw).apply()
                            error = ""
                            serverUrl = "$raw/"
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Open Julie") }
                if (error.isNotBlank()) {
                    Spacer(Modifier.height(12.dp))
                    Text(error, color = MaterialTheme.colorScheme.error)
                }
                Spacer(Modifier.height(16.dp))
                Text(
                    if (BuildConfig.DEBUG) "Development builds accept HTTP for local testing. Use HTTPS for a public server."
                    else "For account security, release builds connect only to HTTPS Julie servers.",
                    style = MaterialTheme.typography.bodySmall
                )
            }
        } else {
            Column(Modifier.fillMaxSize()) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 4.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("JULIE", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge)
                    TextButton(onClick = { webView?.stopLoading(); serverUrl = null }) { Text("Change server") }
                }
                AndroidView(
                    modifier = Modifier.weight(1f).fillMaxWidth(),
                    factory = { ctx ->
                        WebView(ctx).apply {
                            webView = this
                            settings.javaScriptEnabled = true
                            settings.domStorageEnabled = true
                            settings.databaseEnabled = true
                            settings.allowFileAccess = false
                            settings.allowContentAccess = false
                            settings.javaScriptCanOpenWindowsAutomatically = false
                            settings.setSupportMultipleWindows(false)
                            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                            settings.cacheMode = WebSettings.LOAD_DEFAULT
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) settings.safeBrowsingEnabled = true
                            CookieManager.getInstance().setAcceptCookie(true)
                            CookieManager.getInstance().setAcceptThirdPartyCookies(this, false)
                            webChromeClient = WebChromeClient()
                            webViewClient = object : WebViewClient() {
                                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                                    val target = request.url
                                    val origin = Uri.parse(activeUrl)
                                    val sameOrigin = target.scheme == origin.scheme && target.host == origin.host && target.port == origin.port
                                    if (sameOrigin) return false
                                    if (target.scheme == "https") {
                                        runCatching { view.context.startActivity(Intent(Intent.ACTION_VIEW, target)) }
                                    }
                                    return true
                                }
                                override fun onPageFinished(view: WebView, url: String?) {
                                    super.onPageFinished(view, url)
                                    canGoBack = view.canGoBack()
                                }
                            }
                            loadUrl(activeUrl)
                        }
                    },
                    update = { view ->
                        webView = view
                        if (view.url != activeUrl) view.loadUrl(activeUrl)
                    }
                )
            }
        }
    }
}
