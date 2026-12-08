package com.reactnativenvectaadstracker

import com.facebook.react.bridge.ReactApplicationContext

class ReactNativeNvectaAdsTrackerModule(reactContext: ReactApplicationContext) :
  NativeReactNativeNvectaAdsTrackerSpec(reactContext) {

  override fun multiply(a: Double, b: Double): Double {
    return a * b
  }

  companion object {
    const val NAME = NativeReactNativeNvectaAdsTrackerSpec.NAME
  }
}
