#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SDK_ROOT="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="$SDK_ROOT/build-tools/35.0.0"
PLATFORM_JAR="$SDK_ROOT/platforms/android-35/android.jar"

BUILD_DIR="$SCRIPT_DIR/build"
KEYSTORE="${ANDROID_KEYSTORE_PATH:-$SCRIPT_DIR/debug.keystore}"
OUT_APK="$SCRIPT_DIR/AI-Team-Meeting-Room.apk"

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/compiled-res" "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex"

echo "1/6 Compiling Android resources with aapt2..."
"$BUILD_TOOLS/aapt2" compile --dir "$SCRIPT_DIR/res" -o "$BUILD_DIR/compiled-res/res.zip"

echo "2/6 Linking resources and generating R.java..."
"$BUILD_TOOLS/aapt2" link \
  -I "$PLATFORM_JAR" \
  --manifest "$SCRIPT_DIR/AndroidManifest.xml" \
  --java "$BUILD_DIR/gen" \
  -o "$BUILD_DIR/unsigned.apk" \
  "$BUILD_DIR/compiled-res/res.zip"

echo "3/6 Compiling Java sources..."
javac -source 11 -target 11 \
  -classpath "$PLATFORM_JAR" \
  -d "$BUILD_DIR/classes" \
  "$BUILD_DIR/gen/com/rajeshkum99/aimeeting/R.java" \
  "$SCRIPT_DIR/src/com/rajeshkum99/aimeeting/MainActivity.java"

echo "4/6 Converting bytecode to DEX with d8..."
find "$BUILD_DIR/classes" -name '*.class' -print0 | xargs -0 "$BUILD_TOOLS/d8" \
  --lib "$PLATFORM_JAR" \
  --min-api 24 \
  --output "$BUILD_DIR/dex"

echo "5/6 Packaging classes.dex & aligning APK..."
python3 -c "import zipfile; z=zipfile.ZipFile('$BUILD_DIR/unsigned.apk','a'); z.write('$BUILD_DIR/dex/classes.dex','classes.dex'); z.close()"
"$BUILD_TOOLS/zipalign" -f 4 "$BUILD_DIR/unsigned.apk" "$BUILD_DIR/aligned.apk"

if [ ! -f "$KEYSTORE" ]; then
  echo "Generating signing keystore..."
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass android \
    -alias androiddebugkey \
    -keypass android \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=AI Team Meeting Room,O=Rajeshkum99,C=IN" >/dev/null 2>&1
fi

echo "6/6 Signing and verifying APK..."
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:android \
  --ks-key-alias androiddebugkey \
  --key-pass pass:android \
  --out "$OUT_APK" \
  "$BUILD_DIR/aligned.apk"

"$BUILD_TOOLS/apksigner" verify --verbose "$OUT_APK" | sed -n '1,10p'
"$BUILD_TOOLS/aapt2" dump badging "$OUT_APK" | sed -n '1,8p'
ls -lh "$OUT_APK"
