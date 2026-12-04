package br.diogo.canonevivo;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

import org.json.JSONArray;

public class MainActivity extends Activity {
    private static final int PICK_IMAGE = 1;
    private static final int SAVE_BACKUP = 2;
    private ValueCallback<Uri[]> pending;
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        // a ponte de arquivos só pode ser vista pela página do próprio app
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(new FileStore(new File(getFilesDir(), "dados"))), "CanoneFiles");
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        // sem isto, a WebView ignora o campo de escolher imagem
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = callback;
                try {
                    startActivityForResult(params.createIntent(), PICK_IMAGE);
                } catch (ActivityNotFoundException e) {
                    pending = null;
                    return false;
                }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.flushNow&&flushNow()", null);
        super.onPause();
    }

    private File exportCache() {
        return new File(getCacheDir(), "backup.json");
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == SAVE_BACKUP) {
            boolean ok = false;
            if (result == RESULT_OK && data != null && data.getData() != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    Files.copy(exportCache().toPath(), out);
                    ok = true;
                } catch (IOException | RuntimeException e) {
                    ok = false;
                }
            }
            exportCache().delete();
            web.evaluateJavascript("window.exportDone&&exportDone(" + ok + ")", null);
            return;
        }
        if (request != PICK_IMAGE || pending == null) return;
        pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        pending = null;
    }

    public class Bridge {
        private final FileStore store;

        Bridge(FileStore store) {
            this.store = store;
        }

        @JavascriptInterface
        public String list() {
            return new JSONArray(store.list()).toString();
        }

        @JavascriptInterface
        public String read(String name) throws IOException {
            return store.read(name);
        }

        @JavascriptInterface
        public boolean write(String name, String text) {
            return store.write(name, text);
        }

        @JavascriptInterface
        public void remove(String name) {
            store.remove(name);
        }

        @JavascriptInterface
        public void exportBackup(String name, String text) {
            boolean ready = true;
            try (FileOutputStream out = new FileOutputStream(exportCache())) {
                out.write(text.getBytes(StandardCharsets.UTF_8));
            } catch (IOException e) {
                ready = false;
            }
            final boolean ok = ready;
            runOnUiThread(() -> {
                try {
                    if (!ok) throw new ActivityNotFoundException();
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                            .addCategory(Intent.CATEGORY_OPENABLE)
                            .setType("application/json")
                            .putExtra(Intent.EXTRA_TITLE, name), SAVE_BACKUP);
                } catch (ActivityNotFoundException e) {
                    web.evaluateJavascript("window.exportDone&&exportDone(false)", null);
                }
            });
        }
    }
}
