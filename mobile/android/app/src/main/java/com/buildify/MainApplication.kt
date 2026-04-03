package com.buildify

import android.app.Application
import android.content.Context
import android.os.Build
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.PackageList
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.load
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost
import com.facebook.soloader.SoLoader

class MainApplication : Application(), ReactApplication {

  override fun attachBaseContext(base: Context?) {
    // Earliest hook: ContentProviders can touch AndroidInfoHelpers before onCreate.
    if (BuildConfig.DEBUG && shouldForceEmulatorMetroLoopback()) {
      wireEmulatorPackagerHost()
    }
    super.attachBaseContext(base)
  }

  override val reactNativeHost: ReactNativeHost =
      object : DefaultReactNativeHost(this) {
        override fun getPackages(): List<ReactPackage> =
            PackageList(this).packages.apply {
              // Packages that cannot be autolinked yet can be added manually here
            }

        override fun getJSMainModuleName(): String = "index"

        override fun getUseDeveloperSupport(): Boolean = BuildConfig.DEBUG

        override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
        override val isHermesEnabled: Boolean = BuildConfig.IS_HERMES_ENABLED
      }

  override val reactHost: ReactHost
    get() = getDefaultReactHost(applicationContext, reactNativeHost)

  override fun onCreate() {
    super.onCreate()
    SoLoader.init(this, false)
    if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
      load()
    }
  }

  private fun shouldForceEmulatorMetroLoopback(): Boolean {
    val hw = Build.HARDWARE.lowercase()
    if (hw.contains("goldfish") || hw.contains("ranchu")) {
      return true
    }
    val fp = Build.FINGERPRINT.lowercase()
    if (fp.startsWith("google/sdk_gphone") ||
        fp.contains("generic") ||
        fp.contains("ranchu") ||
        fp.contains("emulator")) {
      return true
    }
    val model = Build.MODEL
    return model.contains("Emulator", ignoreCase = true) ||
        model.contains("Android SDK built for", ignoreCase = true) ||
        model.contains("sdk_gphone", ignoreCase = true)
  }

  private fun wireEmulatorPackagerHost() {
    try {
      val field =
          Class.forName("com.facebook.react.modules.systeminfo.AndroidInfoHelpers")
              .getDeclaredField("metroHostPropValue")
      field.isAccessible = true
      field.set(null, AndroidInfoHelpersEmulatorHack.LOOPBACK)
    } catch (_: Throwable) {
      // ignore
    }
  }

  /** Keeps string out of reflective lookup noise for Proguard (field name only). */
  private object AndroidInfoHelpersEmulatorHack {
    const val LOOPBACK = "10.0.2.2"
  }
}
