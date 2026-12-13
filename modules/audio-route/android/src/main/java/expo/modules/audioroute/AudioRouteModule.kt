package expo.modules.audioroute

import android.content.Context
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AudioRouteModule : Module() {
  private var audioDeviceCallback: AudioDeviceCallback? = null

  private val audioManager: AudioManager?
    get() = appContext.reactContext?.getSystemService(Context.AUDIO_SERVICE) as? AudioManager

  private fun getConnectedAudioInfo(): Map<String, Any?> {
    val manager = audioManager ?: return mapOf(
      "connected" to false,
      "routeType" to "speaker",
      "deviceName" to null
    )

    val devices = manager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
    for (device in devices) {
      val routeType = when (device.type) {
        AudioDeviceInfo.TYPE_WIRED_HEADSET,
        AudioDeviceInfo.TYPE_WIRED_HEADPHONES -> "wired"
        AudioDeviceInfo.TYPE_USB_HEADSET -> "usb"
        AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
        AudioDeviceInfo.TYPE_BLUETOOTH_SCO -> "bluetooth"
        else -> {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            device.type == AudioDeviceInfo.TYPE_BLE_HEADSET
          ) {
            "bluetooth"
          } else {
            null
          }
        }
      }

      if (routeType != null) {
        return mapOf(
          "connected" to true,
          "routeType" to routeType,
          "deviceName" to device.productName?.toString()
        )
      }
    }

    return mapOf(
      "connected" to false,
      "routeType" to "speaker",
      "deviceName" to null
    )
  }

  override fun definition() = ModuleDefinition {
    Name("AudioRoute")

    Events("onAudioRouteChange")

    Function("getAudioRouteState") {
      getConnectedAudioInfo()
    }

    Function("isEarphonesConnected") {
      (getConnectedAudioInfo()["connected"] as? Boolean) ?: false
    }

    OnStartObserving {
      val manager = audioManager ?: return@OnStartObserving
      if (audioDeviceCallback != null) return@OnStartObserving

      val callback = object : AudioDeviceCallback() {
        override fun onAudioDevicesAdded(addedDevices: Array<out AudioDeviceInfo>?) {
          sendEvent("onAudioRouteChange", getConnectedAudioInfo())
        }

        override fun onAudioDevicesRemoved(removedDevices: Array<out AudioDeviceInfo>?) {
          sendEvent("onAudioRouteChange", getConnectedAudioInfo())
        }
      }

      audioDeviceCallback = callback
      manager.registerAudioDeviceCallback(callback, Handler(Looper.getMainLooper()))
    }

    OnStopObserving {
      val callback = audioDeviceCallback ?: return@OnStopObserving
      audioManager?.unregisterAudioDeviceCallback(callback)
      audioDeviceCallback = null
    }
  }
}
