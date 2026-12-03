package ir.diyareghadamgah.naghme;

import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.util.ArrayList;
import java.util.List;

/**
 * Read-only FM capability probe. It does NOT enable hardware or access private vendor APIs.
 * A positive filesystem hint is only an indicator, never proof that FM reception is usable.
 */
@CapacitorPlugin(name = "NaghmeFmProbe")
public class NaghmeFmProbePlugin extends Plugin {
    @PluginMethod
    public void probe(PluginCall call) {
        JSObject out = new JSObject();
        out.put("manufacturer", Build.MANUFACTURER);
        out.put("brand", Build.BRAND);
        out.put("model", Build.MODEL);
        out.put("device", Build.DEVICE);
        out.put("hardware", Build.HARDWARE);
        out.put("product", Build.PRODUCT);
        if (Build.VERSION.SDK_INT >= 31) out.put("socModel", Build.SOC_MODEL);
        out.put("androidRelease", Build.VERSION.RELEASE);
        out.put("sdkInt", Build.VERSION.SDK_INT);

        PackageManager pm = getContext().getPackageManager();
        out.put("hasTelephony", pm.hasSystemFeature(PackageManager.FEATURE_TELEPHONY));
        out.put("hasUsbHost", pm.hasSystemFeature(PackageManager.FEATURE_USB_HOST));

        List<String> hints = new ArrayList<>();
        checkPath("/dev/radio0", hints);
        checkPath("/dev/radio1", hints);
        checkPath("/sys/class/radio", hints);
        checkPath("/sys/class/misc/fm", hints);
        checkPath("/sys/devices/platform/soc", hints);
        out.put("systemPathHints", new org.json.JSONArray(hints));
        out.put("fmServicePresent", getContext().getSystemService("fm_radio") != null);
        out.put("probeType", "read_only_heuristic");
        out.put("canTune", false);
        out.put("verdict", "unknown");
        out.put("explanation", "Android has no public universal FM receiver API. This probe only reports visible system hints; vendor drivers and privileged services may be inaccessible to ordinary apps.");
        call.resolve(out);
    }

    private void checkPath(String path, List<String> hints) {
        try {
            File f = new File(path);
            if (f.exists()) hints.add(path + (f.canRead() ? " [readable]" : " [exists, not readable]"));
        } catch (Exception ignored) { }
    }
}
