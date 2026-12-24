package com.tharun.finly;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FinlySystemPlugin.class);
        super.onCreate(savedInstanceState);
        handleReminderTap(getIntent());
        try { FinlySystemPlugin.ensureLauncherEntry(getApplicationContext()); } catch (Exception ignored) { }
        // re-arm reminders on every start (cheap), in case the phone dropped them
        try { ReminderReceiver.arm(getApplicationContext()); } catch (Exception ignored) { }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleReminderTap(intent);
    }

    private void handleReminderTap(Intent intent) {
        if (intent == null) return;
        String item = intent.getStringExtra("finlyItem"), plan = intent.getStringExtra("finlyPlan");
        if (item == null && plan == null) return;
        intent.removeExtra("finlyItem");
        intent.removeExtra("finlyPlan");
        FinlySystemPlugin.onReminderTap(item, plan);
    }
}
