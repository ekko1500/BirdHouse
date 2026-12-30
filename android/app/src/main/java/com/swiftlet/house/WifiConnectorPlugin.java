package com.swiftlet.house;

import android.content.Context;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.wifi.WifiConfiguration;
import android.net.wifi.WifiManager;
import android.net.wifi.WifiNetworkSpecifier;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(
    name = "WifiConnector",
    permissions = {
        @Permission(alias = "nearby", strings = { "android.permission.NEARBY_WIFI_DEVICES" }),
        @Permission(
            alias = "location",
            strings = { android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION }
        )
    }
)
public class WifiConnectorPlugin extends Plugin {

    private ConnectivityManager connectivityManager;
    private ConnectivityManager.NetworkCallback networkCallback;

    @PluginMethod
    public void connect(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (getPermissionState("nearby") != PermissionState.GRANTED) {
                requestPermissionForAlias("nearby", call, "permissionCallback");
                return;
            }
        } else if (Build.VERSION.SDK_INT >= 23) {
            if (getPermissionState("location") != PermissionState.GRANTED) {
                requestPermissionForAlias("location", call, "permissionCallback");
                return;
            }
        }
        doConnect(call);
    }

    @PermissionCallback
    private void permissionCallback(PluginCall call) {
        boolean ok;
        if (Build.VERSION.SDK_INT >= 33) {
            ok = getPermissionState("nearby") == PermissionState.GRANTED;
        } else {
            ok = getPermissionState("location") == PermissionState.GRANTED;
        }
        if (!ok) {
            call.reject("WiFi permission is required. Please allow it in Android settings.");
            return;
        }
        doConnect(call);
    }

    private void doConnect(PluginCall call) {
        String ssid = call.getString("ssid", "SwiftletHouseAP");
        String password = call.getString("password", "00000000");
        Context context = getContext();
        connectivityManager = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            unregisterNetworkCallback();
            WifiNetworkSpecifier specifier = new WifiNetworkSpecifier.Builder()
                .setSsid(ssid)
                .setWpa2Passphrase(password)
                .build();
            NetworkRequest request = new NetworkRequest.Builder()
                .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
                .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .setNetworkSpecifier(specifier)
                .build();
            AtomicBoolean settled = new AtomicBoolean(false);
            networkCallback = new ConnectivityManager.NetworkCallback() {
                @Override
                public void onAvailable(Network network) {
                    if (settled.compareAndSet(false, true)) {
                        connectivityManager.bindProcessToNetwork(network);
                        getActivity().runOnUiThread(() -> call.resolve());
                    }
                }

                @Override
                public void onUnavailable() {
                    if (settled.compareAndSet(false, true)) {
                        getActivity()
                            .runOnUiThread(() -> call.reject("Could not connect to " + ssid + ". Make sure the ESP32 is in AP mode."));
                    }
                }

                @Override
                public void onLost(Network network) {
                    connectivityManager.bindProcessToNetwork(null);
                }
            };
            try {
                connectivityManager.requestNetwork(request, networkCallback);
            } catch (Exception e) {
                networkCallback = null;
                call.reject("WiFi request failed: " + e.getMessage());
            }
        } else {
            WifiManager wifiManager = (WifiManager) context.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wifiManager == null) {
                call.reject("WiFi manager unavailable");
                return;
            }
            WifiConfiguration config = new WifiConfiguration();
            config.SSID = "\"" + ssid + "\"";
            config.preSharedKey = "\"" + password + "\"";
            config.allowedKeyManagement.set(WifiConfiguration.KeyMgmt.WPA_PSK);
            int netId = wifiManager.addNetwork(config);
            if (netId == -1) {
                call.reject("Could not add WiFi network");
                return;
            }
            wifiManager.disconnect();
            wifiManager.enableNetwork(netId, true);
            wifiManager.reconnect();
            call.resolve();
        }
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            unregisterNetworkCallback();
            if (connectivityManager != null) {
                connectivityManager.bindProcessToNetwork(null);
            }
        }
        call.resolve();
    }

    private void unregisterNetworkCallback() {
        if (networkCallback != null && connectivityManager != null) {
            try {
                connectivityManager.unregisterNetworkCallback(networkCallback);
            } catch (Exception ignored) {}
            networkCallback = null;
        }
    }

    @PluginMethod
    public void openWifiSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_WIFI_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void httpGet(PluginCall call) {
        String urlString = call.getString("url", "http://192.168.4.1/api/status");
        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                URL url = new URL(urlString);
                connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(4000);
                connection.setReadTimeout(4000);
                connection.setUseCaches(false);
                connection.setInstanceFollowRedirects(false);
                int status = connection.getResponseCode();
                InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : (status >= 400 ? connection.getErrorStream() : null);
                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                if (stream != null) {
                    byte[] chunk = new byte[1024];
                    int count;
                    while ((count = stream.read(chunk)) != -1) {
                        buffer.write(chunk, 0, count);
                    }
                    stream.close();
                }
                String body = buffer.toString("UTF-8");
                JSObject result = new JSObject();
                result.put("status", status);
                result.put("body", body);
                getActivity().runOnUiThread(() -> call.resolve(result));
            } catch (Exception e) {
                getActivity().runOnUiThread(() -> call.reject(e.getMessage() == null ? "HTTP request failed" : e.getMessage()));
            } finally {
                if (connection != null) connection.disconnect();
            }
        }).start();
    }
}
