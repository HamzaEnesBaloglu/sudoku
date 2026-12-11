#!/usr/bin/env bash
# Builds and signs the Android APK without Gradle: aapt2 + javac + d8 + zipalign + apksigner.
#
#   KEYSTORE=/path/to/release.jks KEYSTORE_PASS=... bash build.sh
#
# Optional: SDK (default ~/android-sdk), KEY_ALIAS (default sudoku), VERSION_NAME, VERSION_CODE.
# Requires JDK 17+, Android SDK build-tools 35.0.1+ and platforms/android-34.
# The page is copied from ../web. Every update must be signed with the same keystore and needs a higher VERSION_CODE.
set -euo pipefail
cd "$(dirname "$0")"
SDK=${SDK:-$HOME/android-sdk}
BT=$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)
PLATFORM=$(ls -d "$SDK"/platforms/android-* | sort -V | tail -1)/android.jar
VERSION_NAME=${VERSION_NAME:-1.0}; VERSION_CODE=${VERSION_CODE:-1}
KEY_ALIAS=${KEY_ALIAS:-sudoku}
: "${KEYSTORE:?set KEYSTORE to the path of the signing keystore}"
: "${KEYSTORE_PASS:?set KEYSTORE_PASS to the keystore password}"
OUT="Sudoku-$VERSION_NAME.apk"

rm -rf assets/www build && mkdir -p assets/www build/classes build/dex
cp -r ../web/. assets/www/ && rm -f assets/www/sw.js

"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$PLATFORM" --manifest AndroidManifest.xml -A assets \
  --min-sdk-version 21 --target-sdk-version 34 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" build/res.zip
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$PLATFORM:$BT/core-lambda-stubs.jar" -classpath "$PLATFORM" \
  -d build/classes $(find src -name '*.java')
"$BT/d8" --release --min-api 21 --lib "$PLATFORM" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q -u ../base.apk classes.dex)
"$BT/zipalign" -f -p 4 build/base.apk build/aligned.apk
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" --ks-pass "pass:$KEYSTORE_PASS" --key-pass "pass:$KEYSTORE_PASS" \
  --out "$OUT" build/aligned.apk
"$BT/apksigner" verify "$OUT"
echo "Built $OUT"
