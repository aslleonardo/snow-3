import fs from 'fs';
import path from 'path';

const root = process.cwd();
const androidDir = path.join(root, 'android');

if (!fs.existsSync(androidDir)) {
  console.error('android/ directory does not exist. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Configure AndroidManifest.xml for landscape 3D WebGL gameplay
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  if (!manifest.includes('android:screenOrientation=')) {
    manifest = manifest.replace(
      'android:name=".MainActivity"',
      'android:name=".MainActivity"\n            android:screenOrientation="sensorLandscape"',
    );
  }

  if (!manifest.includes('android:hardwareAccelerated=')) {
    manifest = manifest.replace(
      '<application',
      '<application\n        android:hardwareAccelerated="true"',
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Updated AndroidManifest.xml (sensorLandscape + hardwareAccelerated).');
}

// 2. Apply auto-incrementing versionCode from CI run number when available
const gradlePath = path.join(androidDir, 'app', 'build.gradle');
const runNumber = Number.parseInt(process.env.GITHUB_RUN_NUMBER ?? '', 10);
if (fs.existsSync(gradlePath) && Number.isFinite(runNumber) && runNumber > 0) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${runNumber}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "1.0.${runNumber}"`);
  fs.writeFileSync(gradlePath, gradle, 'utf8');
  console.log(`Updated build.gradle version to 1.0.${runNumber} (code ${runNumber}).`);
}

// 3. Copy Pinecrest Plow PNG icons into Android mipmap launcher folders
const icon512 = path.join(root, 'public', 'pwa-512x512.png');
const icon192 = path.join(root, 'public', 'pwa-192x192.png');
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');

if (fs.existsSync(resDir) && (fs.existsSync(icon512) || fs.existsSync(icon192))) {
  const targets = [
    { dir: 'mipmap-mdpi', src: icon192 },
    { dir: 'mipmap-hdpi', src: icon192 },
    { dir: 'mipmap-xhdpi', src: icon192 },
    { dir: 'mipmap-xxhdpi', src: icon512 },
    { dir: 'mipmap-xxxhdpi', src: icon512 },
  ];

  let copied = 0;
  for (const t of targets) {
    const src = fs.existsSync(t.src) ? t.src : fs.existsSync(icon512) ? icon512 : icon192;
    const outDir = path.join(resDir, t.dir);
    if (!fs.existsSync(outDir)) continue;
    for (const fileName of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      fs.copyFileSync(src, path.join(outDir, fileName));
      copied++;
    }
  }
  console.log(`Copied Pinecrest Plow launcher icons (${copied} files).`);
}

// 4. Match adaptive icon background color to Pinecrest Plow navy theme
const bgXmlPath = path.join(resDir, 'values', 'ic_launcher_background.xml');
if (fs.existsSync(bgXmlPath)) {
  const bgXml = fs.readFileSync(bgXmlPath, 'utf8');
  const nextBgXml = bgXml.replace(/#FFFFFF/gi, '#162230');
  fs.writeFileSync(bgXmlPath, nextBgXml, 'utf8');
  console.log('Updated ic_launcher_background.xml to #162230.');
}

// 5. Configure styles.xml for edge-to-edge camera/notch cutout and dark #162230 splash background
const stylesPath = path.join(resDir, 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  const stylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">#162230</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">#162230</item>
        <item name="windowSplashScreenBackground">#162230</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
    </style>
</resources>
`;
  fs.writeFileSync(stylesPath, stylesXml, 'utf8');
  console.log('Updated styles.xml (shortEdges cutout + #162230 splash).');
}

// 6. Configure MainActivity.java for true immersive sticky fullscreen + notch cutout + keep screen on
const javaRoot = path.join(androidDir, 'app', 'src', 'main', 'java');
function findMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.name === 'MainActivity.java') {
      return full;
    }
  }
  return null;
}

const mainActivityPath = findMainActivity(javaRoot);
if (mainActivityPath) {
  const existing = fs.readFileSync(mainActivityPath, 'utf8');
  const pkgMatch = existing.match(/^\s*package\s+([^;]+);/m);
  const pkgName = pkgMatch ? pkgMatch[1].trim() : 'com.pinecrestplow.game';

  const mainActivitySource = `package ${pkgName};

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        applyImmersiveMode();
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().setBackgroundColor(Color.parseColor("#162230"));
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        applyImmersiveMode();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveMode();
        }
    }

    private void applyImmersiveMode() {
        Window window = getWindow();
        if (window == null) return;

        WindowCompat.setDecorFitsSystemWindows(window, false);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(lp);
        }

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }
}
`;
  fs.writeFileSync(mainActivityPath, mainActivitySource, 'utf8');
  console.log(`Updated ${mainActivityPath} (immersive sticky fullscreen + shortEdges cutout + keep screen on).`);
}
