package com.blockpuzzlegame

import android.os.Bundle
import android.util.Log
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts.StartIntentSenderForResult
import androidx.appcompat.app.AlertDialog
import androidx.lifecycle.Lifecycle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.InstallStateUpdatedListener
import com.google.android.play.core.install.model.ActivityResult
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.InstallStatus
import com.google.android.play.core.install.model.UpdateAvailability

class MainActivity : ReactActivity() {

  private var updateManager: AppUpdateManager? = null
  private val updateOptions = AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build()
  private var updateOffered = false
  private var restartPromptShown = false
  private var restartDialog: AlertDialog? = null

  private val updateLauncher = registerForActivityResult(StartIntentSenderForResult()) { result ->
    if (result.resultCode == ActivityResult.RESULT_IN_APP_UPDATE_FAILED) {
      Log.w("BlockpatchUpdates", "Google Play could not start the update flow")
    }
  }

  private val installListener = InstallStateUpdatedListener { state ->
    if (state.installStatus() == InstallStatus.DOWNLOADED) {
      updateManager?.let(::showUpdateReady)
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (!BuildConfig.DEBUG) {
      updateManager = AppUpdateManagerFactory.create(this).also {
        it.registerListener(installListener)
      }
    }
  }

  override fun onResume() {
    super.onResume()
    val manager = updateManager ?: return
    manager.appUpdateInfo.addOnSuccessListener(this) { info ->
      if (!canShowUpdateUi()) return@addOnSuccessListener

      when (info.installStatus()) {
        InstallStatus.DOWNLOADED -> showUpdateReady(manager)
        InstallStatus.PENDING, InstallStatus.DOWNLOADING, InstallStatus.INSTALLING -> Unit
        else -> {
          if (!updateOffered &&
              info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE &&
              info.isUpdateTypeAllowed(updateOptions)) {
            // A declined or failed offer can be retried on the next launch.
            updateOffered = true
            if (!manager.startUpdateFlowForResult(info, updateLauncher, updateOptions)) {
              Log.w("BlockpatchUpdates", "Google Play did not launch the update flow")
            }
          }
        }
      }
    }.addOnFailureListener(this) { error ->
      Log.d("BlockpatchUpdates", "Google Play update check was unavailable", error)
    }
  }

  private fun canShowUpdateUi(): Boolean =
      lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED) && !isFinishing && !isDestroyed

  private fun showUpdateReady(manager: AppUpdateManager) {
    if (restartPromptShown || !canShowUpdateUi()) return
    restartPromptShown = true
    restartDialog = AlertDialog.Builder(this)
        .setTitle(R.string.update_ready_title)
        .setMessage(R.string.update_ready_message)
        .setNegativeButton(R.string.update_later, null)
        .setPositiveButton(R.string.update_restart) { _, _ ->
          manager.completeUpdate().addOnFailureListener(this) { error ->
            Log.w("BlockpatchUpdates", "Could not install the downloaded update", error)
            Toast.makeText(this, R.string.update_install_failed, Toast.LENGTH_LONG).show()
          }
        }
        .setOnDismissListener { restartDialog = null }
        .show()
  }

  override fun onDestroy() {
    updateManager?.unregisterListener(installListener)
    restartDialog?.dismiss()
    super.onDestroy()
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "BlockPuzzleGame"

  /**
   * Returns the instance of the [ReactActivityDelegate].
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName)
}
