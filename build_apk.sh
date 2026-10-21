#!/bin/bash
set -e

echo "=== Lancement de la compilation de l'APK ==="

# 1. Vérification et localisation des outils nécessaires
echo "Vérification des outils de compilation..."

# Ajouter les chemins courants de l'Android SDK au PATH
export PATH=$PATH:/usr/lib/android-sdk/build-tools/debian:/usr/lib/android-sdk/platform-tools:/usr/lib/android-sdk/build-tools/23.0.3:/usr/lib/android-sdk/build-tools/28.0.3:/usr/lib/android-sdk/build-tools/30.0.3

if ! which aapt >/dev/null; then
  echo "Recherche dynamique de aapt..."
  AAPT_PATH=$(find /usr -name "aapt" -type f -executable 2>/dev/null | head -n 1)
  if [ -n "$AAPT_PATH" ]; then
    export PATH=$PATH:$(dirname "$AAPT_PATH")
    echo "aapt localisé à : $AAPT_PATH"
  fi
fi

if ! which dx >/dev/null; then
  echo "Recherche dynamique de dx..."
  DX_PATH=$(find /usr -name "dx" -type f -executable 2>/dev/null | head -n 1)
  if [ -n "$DX_PATH" ]; then
    export PATH=$PATH:$(dirname "$DX_PATH")
    echo "dx localisé à : $DX_PATH"
  fi
fi

which aapt || (echo "Erreur : aapt non trouvé dans le PATH." && exit 1)
which javac || (echo "Erreur : javac non trouvé dans le PATH." && exit 1)
which dx || (echo "Erreur : dx non trouvé dans le PATH." && exit 1)
which apksigner || which jarsigner || (echo "Erreur : aucun outil de signature (apksigner/jarsigner) trouvé." && exit 1)

# Trouver android.jar
ANDROID_JAR=""
JAR_PATHS=(
  "/usr/lib/android-sdk/platforms/android-23/android.jar"
  "/usr/lib/android-sdk/platforms/android-28/android.jar"
  "/usr/lib/android-sdk/platforms/android-30/android.jar"
  "/usr/lib/android-sdk/platforms/android-33/android.jar"
  "/usr/lib/android-sdk/platforms/android-34/android.jar"
  "/usr/lib/android-sdk/platforms/android-21/android.jar"
)

for p in "${JAR_PATHS[@]}"; do
  if [ -f "$p" ]; then
    ANDROID_JAR="$p"
    break
  fi
done

if [ -z "$ANDROID_JAR" ]; then
  # Recherche dynamique
  echo "Recherche dynamique de android.jar..."
  ANDROID_JAR=$(find /usr -name "android.jar" | head -n 1)
fi

if [ -z "$ANDROID_JAR" ]; then
  echo "Erreur : impossible de localiser android.jar dans le système."
  exit 1
fi
echo "Utilisation de android.jar situé à : $ANDROID_JAR"

# 2. Préparation des dossiers de build
echo "Préparation des dossiers..."
BUILD_DIR="./android_build"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/src/com/gsgf/assiduite"
mkdir -p "$BUILD_DIR/res/values"
mkdir -p "$BUILD_DIR/res/layout"
mkdir -p "$BUILD_DIR/res/drawable"
mkdir -p "$BUILD_DIR/assets"
mkdir -p "$BUILD_DIR/obj"
mkdir -p "$BUILD_DIR/bin"

# 3. Génération des fichiers sources Android
echo "Génération de l'AndroidManifest.xml..."
cat <<EOF > "$BUILD_DIR/AndroidManifest.xml"
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.gsgf.assiduite"
    android:versionCode="1"
    android:versionName="1.0">

    <uses-sdk android:minSdkVersion="19" android:targetSdkVersion="28" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:label="@string/app_name"
        android:allowBackup="true"
        android:theme="@android:style/Theme.NoTitleBar"
        android:hardwareAccelerated="true">
        
        <activity
            android:name=".MainActivity"
            android:label="@string/app_name"
            android:exported="true"
            android:configChanges="orientation|screenSize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
EOF

echo "Génération de strings.xml..."
cat <<EOF > "$BUILD_DIR/res/values/strings.xml"
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">GSGF Assiduité</string>
</resources>
EOF

echo "Génération de MainActivity.java..."
cat <<EOF > "$BUILD_DIR/src/com/gsgf/assiduite/MainActivity.java"
package com.gsgf.assiduite;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.Window;
import android.view.WindowManager;

public class MainActivity extends Activity {
    private WebView myWebView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Plein écran sans titre
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN,
                WindowManager.LayoutParams.FLAG_FULLSCREEN);

        myWebView = new WebView(this);
        WebSettings webSettings = myWebView.getSettings();
        webSettings.setJavaScriptEnabled(true);
        webSettings.setDomStorageEnabled(true);
        webSettings.setAllowFileAccess(true);
        webSettings.setAllowContentAccess(true);
        webSettings.setAllowFileAccessFromFileURLs(true);
        webSettings.setAllowUniversalAccessFromFileURLs(true);
        
        myWebView.setWebViewClient(new WebViewClient());
        
        // Charger index.html local
        myWebView.loadUrl("file:///android_asset/index.html");
        setContentView(myWebView);
    }

    @Override
    public void onBackPressed() {
        if (myWebView.canGoBack()) {
            myWebView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
EOF

# 4. Copie des fichiers de build Web
echo "Compilation de l'application Web React..."
npm run build

echo "Copie des fichiers web vers les assets Android..."
cp -r dist/* "$BUILD_DIR/assets/"

# 5. Compilation des ressources via aapt
echo "Compilation des ressources de l'application (aapt)..."
aapt package -f -m \
  -J "$BUILD_DIR/src" \
  -M "$BUILD_DIR/AndroidManifest.xml" \
  -S "$BUILD_DIR/res" \
  -I "$ANDROID_JAR"

# 6. Compilation du code Java
echo "Compilation du code source Java..."
javac -d "$BUILD_DIR/obj" \
  -classpath "$ANDROID_JAR" \
  -source 1.8 -target 1.8 \
  "$BUILD_DIR/src/com/gsgf/assiduite/R.java" \
  "$BUILD_DIR/src/com/gsgf/assiduite/MainActivity.java"

# 7. Conversion des fichiers classes en DEX (Dalvik Executable)
echo "Conversion du bytecode Java en Dalvik Executable (dx)..."
dx --dex --output="$BUILD_DIR/bin/classes.dex" "$BUILD_DIR/obj"

# 8. Assemblage final de l'APK non signé
echo "Création de l'APK brut non signé..."
aapt package -f \
  -M "$BUILD_DIR/AndroidManifest.xml" \
  -S "$BUILD_DIR/res" \
  -A "$BUILD_DIR/assets" \
  -I "$ANDROID_JAR" \
  -F "$BUILD_DIR/bin/app-unsigned.apk"

# Ajouter classes.dex à l'intérieur de l'APK brut
echo "Ajout de classes.dex dans l'APK..."
cd "$BUILD_DIR/bin"
aapt add app-unsigned.apk classes.dex
cd ../..

# 9. Création d'une clé de signature (Keystore) pour l'APK Debug
echo "Génération de la clé de signature debug..."
KEYSTORE_FILE="$BUILD_DIR/debug.keystore"
if [ ! -f "$KEYSTORE_FILE" ]; then
  keytool -genkey -v \
    -keystore "$KEYSTORE_FILE" \
    -alias androiddebugkey \
    -keypass android \
    -storepass android \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US"
fi

# 10. Signature de l'APK
echo "Signature de l'APK..."
SIGNED_APK="$BUILD_DIR/bin/app-debug.apk"
if which apksigner > /dev/null; then
  apksigner sign --ks "$KEYSTORE_FILE" \
    --ks-key-alias androiddebugkey \
    --ks-pass pass:android \
    --key-pass pass:android \
    --out "$SIGNED_APK" \
    "$BUILD_DIR/bin/app-unsigned.apk"
else
  # Utiliser jarsigner en remplacement
  cp "$BUILD_DIR/bin/app-unsigned.apk" "$SIGNED_APK"
  jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 \
    -keystore "$KEYSTORE_FILE" \
    -storepass android \
    -keypass android \
    "$SIGNED_APK" androiddebugkey
fi

# 11. Copie vers les répertoires de sortie demandés
echo "Copie de l'APK vers les répertoires finaux..."
mkdir -p .build-outputs
cp "$SIGNED_APK" .build-outputs/app-debug.apk

mkdir -p APK_DOWNLOAD
cp "$SIGNED_APK" APK_DOWNLOAD/app-debug.apk

echo "=== Succès ! L'APK a été généré avec succès. ==="
echo "Emplacement : APK_DOWNLOAD/app-debug.apk"
ls -lh APK_DOWNLOAD/app-debug.apk
