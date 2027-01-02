package com.rajeshkum99.aimeeting;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Locale;

public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    private static final String APP_URL = "https://rajeshkum99.github.io/ai-team-meeting-room/";
    private static final String PREFS_NAME = "ai_meeting_prefs";
    private static final String KEY_LAST_VERSION = "last_version_code";
    private static final int APP_VERSION_CODE = 2;
    private static final int REQ_PERMISSIONS = 1001;

    private WebView webView;
    private LinearLayout errorOverlay;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String lastTtsLang = "";
    private SpeechRecognizer speechRecognizer;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private int utteranceCounter = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(Color.parseColor("#0c0e12"));
        window.setNavigationBarColor(Color.parseColor("#0c0e12"));
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0c0e12"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0c0e12"));
        configureWebView();
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        errorOverlay = buildOfflineOverlay();
        errorOverlay.setVisibility(View.GONE);
        root.addView(errorOverlay, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        setContentView(root);

        tts = new TextToSpeech(this, this);
        requestMediaPermissionsIfNeeded();

        // Refresh stale HTTP/asset cache once after upgrading the APK,
        // without clearing localStorage (keeps user's Gemini API key & language).
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        int lastVersion = prefs.getInt(KEY_LAST_VERSION, 0);
        if (lastVersion != APP_VERSION_CODE) {
            webView.clearCache(true);
            prefs.edit().putInt(KEY_LAST_VERSION, APP_VERSION_CODE).apply();
            webView.loadUrl(APP_URL + "?v=" + APP_VERSION_CODE);
        } else {
            webView.loadUrl(APP_URL);
        }
    }

    private LinearLayout buildOfflineOverlay() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(Color.parseColor("#0c0e12"));
        box.setPadding(64, 64, 64, 64);

        TextView title = new TextView(this);
        title.setText("AI Team Meeting Room");
        title.setTextColor(Color.WHITE);
        title.setTextSize(20f);
        title.setGravity(Gravity.CENTER);
        box.addView(title);

        TextView subtitle = new TextView(this);
        subtitle.setText("Check your internet connection and tap Retry to join the meeting.");
        subtitle.setTextColor(Color.parseColor("#98a2b3"));
        subtitle.setTextSize(14f);
        subtitle.setGravity(Gravity.CENTER);
        subtitle.setPadding(0, 24, 0, 48);
        box.addView(subtitle);

        Button retry = new Button(this);
        retry.setText("Retry");
        retry.setTextColor(Color.parseColor("#06140c"));
        retry.setBackgroundColor(Color.parseColor("#10b981"));
        retry.setPadding(72, 24, 72, 24);
        retry.setOnClickListener(v -> {
            errorOverlay.setVisibility(View.GONE);
            webView.loadUrl(APP_URL);
        });
        box.addView(retry);

        return box;
    }

    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowContentAccess(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.addJavascriptInterface(new AndroidSpeechBridge(), "AndroidSpeech");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    mainHandler.post(() -> errorOverlay.setVisibility(View.VISIBLE));
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (url != null && url.startsWith("https://rajeshkum99.github.io")) {
                    mainHandler.post(() -> errorOverlay.setVisibility(View.GONE));
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                mainHandler.post(() -> {
                    String origin = request.getOrigin() != null ? request.getOrigin().toString() : "";
                    if (origin.startsWith("https://rajeshkum99.github.io")) {
                        request.grant(request.getResources());
                    } else {
                        request.deny();
                    }
                });
            }
        });
    }

    private void requestMediaPermissionsIfNeeded() {
        ArrayList<String> missing = new ArrayList<>();
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            missing.add(Manifest.permission.CAMERA);
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            missing.add(Manifest.permission.RECORD_AUDIO);
        }
        if (!missing.isEmpty()) {
            requestPermissions(missing.toArray(new String[0]), REQ_PERMISSIONS);
        }
    }

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS) {
            int langRes = tts.setLanguage(Locale.forLanguageTag("hi-IN"));
            if (langRes != TextToSpeech.LANG_MISSING_DATA
                    && langRes != TextToSpeech.LANG_NOT_SUPPORTED) {
                lastTtsLang = "hi-IN";
                ttsReady = true;
            } else {
                int inRes = tts.setLanguage(Locale.forLanguageTag("en-IN"));
                if (inRes != TextToSpeech.LANG_MISSING_DATA
                        && inRes != TextToSpeech.LANG_NOT_SUPPORTED) {
                    lastTtsLang = "en-IN";
                    ttsReady = true;
                } else {
                    int usRes = tts.setLanguage(Locale.US);
                    lastTtsLang = "en-US";
                    ttsReady = usRes != TextToSpeech.LANG_MISSING_DATA
                            && usRes != TextToSpeech.LANG_NOT_SUPPORTED;
                }
            }
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String utteranceId) {
                    emitTtsCallback("start");
                }

                @Override
                public void onDone(String utteranceId) {
                    emitTtsCallback("end");
                }

                @Override
                public void onError(String utteranceId) {
                    emitTtsCallback("error");
                }
            });
        }
    }

    private void emitSpeechCallback(String type, String value) {
        String safeType = JSONObject.quote(type != null ? type : "");
        String safeValue = JSONObject.quote(value != null ? value : "");
        String js = "window.__androidSpeechCallback && window.__androidSpeechCallback("
                + safeType + "," + safeValue + ");";
        mainHandler.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    private void emitTtsCallback(String type) {
        String safeType = JSONObject.quote(type != null ? type : "");
        String js = "window.__androidTtsCallback && window.__androidTtsCallback(" + safeType + ");";
        mainHandler.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    private void startNativeRecognition(String lang) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_PERMISSIONS);
            emitSpeechCallback("error", "Allow microphone permission and tap the mic button again.");
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            emitSpeechCallback("error", "No Android speech recognition service installed on this device.");
            return;
        }

        if (speechRecognizer != null) {
            try {
                speechRecognizer.destroy();
            } catch (Exception ignored) {}
            speechRecognizer = null;
        }

        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
        speechRecognizer.setRecognitionListener(new RecognitionListener() {
            @Override
            public void onReadyForSpeech(Bundle params) {
                emitSpeechCallback("start", "");
            }

            @Override
            public void onBeginningOfSpeech() {}

            @Override
            public void onRmsChanged(float rmsdB) {}

            @Override
            public void onBufferReceived(byte[] buffer) {}

            @Override
            public void onEndOfSpeech() {}

            @Override
            public void onError(int error) {
                String message;
                switch (error) {
                    case SpeechRecognizer.ERROR_AUDIO:
                        message = "Microphone audio error.";
                        break;
                    case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                        message = "Microphone permission denied.";
                        break;
                    case SpeechRecognizer.ERROR_NETWORK:
                    case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                        message = "Speech network error — check internet.";
                        break;
                    case SpeechRecognizer.ERROR_NO_MATCH:
                    case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                        message = "No speech heard — tap mic and speak clearly.";
                        break;
                    case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                        message = "Speech recognizer busy — try again.";
                        break;
                    default:
                        message = "Voice input error (" + error + ").";
                        break;
                }
                emitSpeechCallback("error", message);
            }

            @Override
            public void onResults(Bundle results) {
                ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (matches != null && !matches.isEmpty() && matches.get(0) != null) {
                    emitSpeechCallback("final", matches.get(0));
                } else {
                    emitSpeechCallback("end", "");
                }
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                ArrayList<String> matches = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (matches != null && !matches.isEmpty() && matches.get(0) != null) {
                    emitSpeechCallback("partial", matches.get(0));
                }
            }

            @Override
            public void onEvent(int eventType, Bundle params) {}
        });

        String chosenLang = (lang != null && !lang.isEmpty()) ? lang : "hi-IN";
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, chosenLang);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, chosenLang);
        intent.putExtra(RecognizerIntent.EXTRA_ONLY_RETURN_LANGUAGE_PREFERENCE, false);
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1200L);
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 900L);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);

        try {
            speechRecognizer.startListening(intent);
        } catch (Exception ex) {
            emitSpeechCallback("error", "Could not start microphone: " + ex.getMessage());
        }
    }

    private void stopNativeRecognition() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.stopListening();
            } catch (Exception ignored) {}
        }
    }

    private class AndroidSpeechBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public void startListening(final String lang) {
            mainHandler.post(() -> startNativeRecognition(lang));
        }

        @JavascriptInterface
        public void stopListening() {
            mainHandler.post(MainActivity.this::stopNativeRecognition);
        }

        @JavascriptInterface
        public void speak(final String text, final double pitch, final double rate, final String lang) {
            mainHandler.post(() -> {
                if (tts == null || !ttsReady || text == null || text.trim().isEmpty()) {
                    emitTtsCallback("end");
                    return;
                }
                String requestedLang = (lang != null && !lang.trim().isEmpty()) ? lang.trim() : "hi-IN";
                if (!requestedLang.equalsIgnoreCase(lastTtsLang)) {
                    Locale targetLocale = Locale.forLanguageTag(requestedLang);
                    int langRes = tts.setLanguage(targetLocale);
                    if (langRes == TextToSpeech.LANG_MISSING_DATA
                            || langRes == TextToSpeech.LANG_NOT_SUPPORTED) {
                        int inRes = tts.setLanguage(Locale.forLanguageTag("en-IN"));
                        if (inRes == TextToSpeech.LANG_MISSING_DATA
                                || inRes == TextToSpeech.LANG_NOT_SUPPORTED) {
                            tts.setLanguage(Locale.US);
                        }
                    }
                    lastTtsLang = requestedLang;
                }
                tts.setPitch((float) Math.max(0.5, Math.min(2.0, pitch)));
                tts.setSpeechRate((float) Math.max(0.5, Math.min(2.0, rate)));
                String id = "utt-" + (++utteranceCounter);
                Bundle params = new Bundle();
                params.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, id);
                int result = tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, id);
                if (result != TextToSpeech.SUCCESS) {
                    emitTtsCallback("error");
                }
            });
        }

        @JavascriptInterface
        public void stopSpeaking() {
            mainHandler.post(() -> {
                if (tts != null) {
                    try {
                        tts.stop();
                    } catch (Exception ignored) {}
                }
            });
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (tts != null) tts.stop();
        stopNativeRecognition();
    }

    @Override
    protected void onDestroy() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.destroy();
            } catch (Exception ignored) {}
            speechRecognizer = null;
        }
        if (tts != null) {
            tts.shutdown();
            tts = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
