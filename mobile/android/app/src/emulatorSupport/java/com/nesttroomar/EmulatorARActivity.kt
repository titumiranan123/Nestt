package com.nesttroomar

import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Bundle
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.google.ar.core.Plane
import com.google.ar.sceneform.AnchorNode
import com.google.ar.sceneform.rendering.ModelRenderable
import com.google.ar.sceneform.ux.ArFragment
import com.google.ar.sceneform.ux.TransformableNode

/** x86 emulator-only ARCore renderer. Physical devices continue to use Viro. */
class EmulatorARActivity : AppCompatActivity() {
  private lateinit var ar: ArFragment
  private lateinit var hint: TextView
  private var model: ModelRenderable? = null
  private var selected = "sofa"
  private var current: TransformableNode? = null
  private var currentAnchor: AnchorNode? = null
  private var request = 0
  private var sawFloor = false
  private val orange = Color.rgb(232, 91, 42)
  private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
  private fun action(label: String, callback: () -> Unit): Button = Button(this).apply {
    text = label; isAllCaps = false; setTextColor(Color.WHITE); setBackgroundColor(0xcc29251f.toInt())
    setOnClickListener { callback() }
  }
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
    val root = FrameLayout(this)
    val container = FrameLayout(this).apply { id = View.generateViewId() }
    root.addView(container, FrameLayout.LayoutParams(-1, -1))
    val bar = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(10), dp(6), dp(10), 0) }
    bar.addView(action("‹", { finish() }), LinearLayout.LayoutParams(dp(48), dp(48)))
    bar.addView(TextView(this).apply { text = "NESTT"; setTextColor(orange); textSize = 22f; setTypeface(null, Typeface.BOLD); gravity = Gravity.CENTER }, LinearLayout.LayoutParams(0, dp(48), 1f))
    bar.addView(action("?", { Toast.makeText(this, "Move around to scan the floor. Select furniture and tap a detected floor.", Toast.LENGTH_LONG).show() }), LinearLayout.LayoutParams(dp(48), dp(48)))
    root.addView(bar, FrameLayout.LayoutParams(-1, dp(56), Gravity.TOP))
    val tray = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(6), dp(6), dp(6), dp(6)); setBackgroundColor(0xaa29251f.toInt()) }
    listOf("Sofa" to "sofa", "Chair" to "chair", "Table" to "table").forEach { (label, key) -> tray.addView(action(label) { load(key) }, LinearLayout.LayoutParams(dp(92), dp(50))) }
    root.addView(tray, FrameLayout.LayoutParams(dp(104), ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.START or Gravity.CENTER_VERTICAL).apply { leftMargin = dp(12) })
    hint = TextView(this).apply { text = "Move slowly to scan the floor"; textSize = 15f; setTextColor(Color.WHITE); gravity = Gravity.CENTER; setPadding(dp(14),dp(10),dp(14),dp(10)); setBackgroundColor(0xcc29251f.toInt()) }
    root.addView(hint, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP or Gravity.CENTER_HORIZONTAL).apply { topMargin = dp(60) })
    val controls = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER }
    controls.addView(action("Rotate") { current?.let { node -> node.localRotation = com.google.ar.sceneform.math.Quaternion.multiply(node.localRotation, com.google.ar.sceneform.math.Quaternion.axisAngle(com.google.ar.sceneform.math.Vector3.up(), 30f)) } }, LinearLayout.LayoutParams(dp(100), dp(48)))
    controls.addView(action("Delete") { currentAnchor?.anchor?.detach(); currentAnchor?.setParent(null); current = null; currentAnchor = null }, LinearLayout.LayoutParams(dp(100), dp(48)))
    root.addView(controls, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(52), Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL).apply { bottomMargin = dp(12) })
    setContentView(root)
    ar = ArFragment()
    ar.setOnTapArPlaneListener { hit, plane, _ ->
      if (plane.type != Plane.Type.HORIZONTAL_UPWARD_FACING) return@setOnTapArPlaneListener
      val ready = model
      if (ready == null) { Toast.makeText(this, "Furniture is loading", Toast.LENGTH_SHORT).show(); return@setOnTapArPlaneListener }
      val anchor = AnchorNode(hit.createAnchor())
      anchor.setParent(ar.arSceneView.scene)
      val node = TransformableNode(ar.transformationSystem)
      node.renderable = ready
      node.setParent(anchor)
      node.select()
      current = node; currentAnchor = anchor
      hint.text = "Furniture placed — drag to move"
      Log.i("NesttEmulatorAR", "PLACED:$selected")
    }
    ar.setOnViewCreatedListener { sceneView ->
      sceneView.scene.addOnUpdateListener {
        if (!sawFloor && sceneView.arFrame?.getUpdatedTrackables(Plane::class.java)?.any { it.type == Plane.Type.HORIZONTAL_UPWARD_FACING && it.trackingState == com.google.ar.core.TrackingState.TRACKING } == true) {
          sawFloor = true; hint.text = "Tap the floor to place furniture"; Log.i("NesttEmulatorAR", "FLOOR_DETECTED")
        }
      }
      load("sofa")
    }
    supportFragmentManager.beginTransaction().add(container.id, ar).commitNow()
  }
  private fun load(key: String) {
    selected = key; model = null; val sequence = ++request
    ModelRenderable.builder().setSource(this, Uri.parse("ar/$key.glb")).setIsFilamentGltf(true).build()
      .thenAccept { result -> if (!isDestroyed && request == sequence) { model = result; Log.i("NesttEmulatorAR", "MODEL_READY:$key") } }
      .exceptionally { error -> runOnUiThread { Toast.makeText(this, "Could not load furniture", Toast.LENGTH_LONG).show() }; Log.e("NesttEmulatorAR", "MODEL_FAILED:$key", error); null }
  }
}
