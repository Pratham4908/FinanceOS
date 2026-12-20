package com.personal.financeos

import android.os.Bundle
import androidx.activity.OnBackPressedCallback

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

import expo.modules.ReactActivityDelegateWrapper

class MainActivity : ReactActivity() {
  private val reactBackPressedCallback = object : OnBackPressedCallback(true) {
    override fun handleOnBackPressed() {
      if (!reactActivityDelegate.onBackPressed()) {
        performDefaultOnBackPressed()
      }
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    // Set the theme to AppTheme BEFORE onCreate to support
    // coloring the background, status bar, and navigation bar.
    // This is required for expo-splash-screen.
    setTheme(R.style.AppTheme)
    super.onCreate(null)
    onBackPressedDispatcher.addCallback(this, reactBackPressedCallback)
  }

  override fun onResume() {
    super.onResume()
    reactBackPressedCallback.isEnabled = true
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "main"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate {
    return ReactActivityDelegateWrapper(
      this,
      BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
      object : DefaultReactActivityDelegate(
        this,
        mainComponentName,
        fabricEnabled
      ) {}
    )
  }

  /**
   * Route legacy onBackPressed calls through OnBackPressedDispatcher so Android 16,
   * gesture navigation, and React Native BackHandler share a single dispatch path.
   */
  @Deprecated("Deprecated in Java")
  override fun onBackPressed() {
    onBackPressedDispatcher.onBackPressed()
  }

  private fun performDefaultOnBackPressed() {
    // Temporarily disable our dispatcher callback to avoid recursive dispatch when
    // ComponentActivity falls back to super.invokeDefaultOnBackPressed().
    reactBackPressedCallback.isEnabled = false
    if (moveTaskToBack(false)) {
      reactBackPressedCallback.isEnabled = true
      return
    }
    try {
      super.invokeDefaultOnBackPressed()
    } finally {
      if (!isFinishing && !isDestroyed) {
        reactBackPressedCallback.isEnabled = true
      }
    }
  }

  /**
   * Align default back button behavior across Android 11-16: move root tasks to the
   * background instead of destroying the Activity when JS BackHandler delegates back.
   */
  override fun invokeDefaultOnBackPressed() {
    performDefaultOnBackPressed()
  }
}
