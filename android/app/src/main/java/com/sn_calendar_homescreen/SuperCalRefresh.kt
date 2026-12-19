package com.sn_calendar_homescreen;
import android.content.Context;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.work.Data;
import androidx.work.WorkerParameters
import com.facebook.react.bridge.Arguments;
import com.facebook.react.jstasks.HeadlessJsTaskConfig;
import io.github.wjaykim.rnheadlesstaskworker.HeadlessJsTaskWorker;

class SuperCalRefresh(c: Context, p: WorkerParameters): HeadlessJsTaskWorker(c, p) {
    override fun getTaskConfig(data: Data): HeadlessJsTaskConfig? {
        return HeadlessJsTaskConfig(
            "SuperCalRefreshLoop",
            Arguments.makeNativeMap(data.getKeyValueMap()),
            5000, // timeout for the task
            true
        );
    }
}

