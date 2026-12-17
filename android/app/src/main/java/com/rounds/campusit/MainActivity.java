package com.rounds.campusit;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle state) {
        SplashScreen.installSplashScreen(this);
        super.onCreate(state);
        if (bridge == null) return;

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                bridge.getWebView().evaluateJavascript(
                    "window.dispatchEvent(new Event('rounds-back', {cancelable:true}))",
                    unhandled -> {
                        if ("true".equals(unhandled)) moveTaskToBack(true);
                    }
                );
            }
        });
    }
}
