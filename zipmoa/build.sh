#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
export JAVA_HOME="$HOME/workspace/jdk21"
export PATH="$JAVA_HOME/bin:$HOME/workspace/android-sdk/build-tools/36.0.0:$PATH"
AJ="$HOME/workspace/android-sdk/platforms/android-36/android.jar"
BT="$HOME/workspace/build-tools/bundletool.jar"
OUT="$ROOT/build"; rm -rf "$OUT"; mkdir -p "$OUT/gen" "$OUT/cls" "$OUT/dex" "$OUT/assets"
# keystore
KS_DIR="$HOME/workspace/play-store-assets/keystores"; mkdir -p "$KS_DIR"
KS="$KS_DIR/zipmoa-release.keystore"
if [ ! -f "$KS" ]; then
  PASS=$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)
  printf '%s' "$PASS" > "$KS_DIR/zipmoa-keystore-pass.txt"; chmod 600 "$KS_DIR/zipmoa-keystore-pass.txt"
  keytool -genkeypair -keystore "$KS" -storepass "$PASS" -keypass "$PASS" -alias zipmoa \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Zipmoa, O=Museedle, C=KR" >/dev/null 2>&1
  echo "새 서명 키 생성됨 (비밀번호 파일에 보관, 출력 안 함)"
fi
PASS=$(cat "$KS_DIR/zipmoa-keystore-pass.txt")
echo "== aapt2 =="
aapt2 compile --dir "$ROOT/android/res" -o "$OUT/res.zip"
aapt2 link -o "$OUT/base.apk" -I "$AJ" --manifest "$ROOT/android/AndroidManifest.xml" \
  --java "$OUT/gen" -A "$OUT/assets" "$OUT/res.zip"
aapt2 link --proto-format -o "$OUT/base-proto.apk" -I "$AJ" --manifest "$ROOT/android/AndroidManifest.xml" \
  --java "$OUT/gen" -A "$OUT/assets" "$OUT/res.zip"
echo "== javac/d8 =="
javac -nowarn -encoding UTF-8 --release 8 -classpath "$AJ" -d "$OUT/cls" \
  $(find "$OUT/gen" "$ROOT/android/src" -name '*.java')
d8 --release --min-api 26 --lib "$AJ" --output "$OUT/dex" $(find "$OUT/cls" -name '*.class')
(cd "$OUT/dex" && zip -q -j ../base.apk classes.dex && zip -q -j ../base-proto.apk classes.dex)
echo "== APK sign =="
zipalign -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"
mkdir -p "$HOME/workspace/your_files" "$HOME/workspace/play-store-assets/aab"
apksigner sign --ks "$KS" --ks-pass "pass:$PASS" --key-pass "pass:$PASS" --ks-key-alias zipmoa \
  --out "$HOME/workspace/your_files/zipmoa-1.0.0-code1.apk" "$OUT/aligned.apk"
apksigner verify --print-certs "$HOME/workspace/your_files/zipmoa-1.0.0-code1.apk" | head -3
echo "== AAB =="
rm -rf "$OUT/module" "$OUT/module-tmp"; mkdir -p "$OUT/module/manifest" "$OUT/module/dex"
zipalign -f -p 4 "$OUT/base-proto.apk" "$OUT/aligned-proto.apk"
unzip -q -o "$OUT/aligned-proto.apk" -d "$OUT/module-tmp"
mv "$OUT/module-tmp/AndroidManifest.xml" "$OUT/module/manifest/AndroidManifest.xml"
mv "$OUT/module-tmp/classes.dex" "$OUT/module/dex/classes.dex"
mv "$OUT/module-tmp/resources.pb" "$OUT/module/resources.pb"
mv "$OUT/module-tmp/res" "$OUT/module/res"
[ -d "$OUT/module-tmp/assets" ] && mv "$OUT/module-tmp/assets" "$OUT/module/assets" || mkdir -p "$OUT/module/assets"
(cd "$OUT/module" && zip -q -r ../base.zip .)
cat > "$OUT/BundleConfig.json" <<'EOF'
{"compression":{"uncompressedGlob":["**/*.so"]}}
EOF
java -jar "$BT" build-bundle --modules="$OUT/base.zip" --output="$OUT/unsigned.aab" --config="$OUT/BundleConfig.json"
jarsigner -keystore "$KS" -storepass "$PASS" -keypass "$PASS" -signedjar \
  "$HOME/workspace/play-store-assets/aab/zipmoa-1.0.0-code1.aab" "$OUT/unsigned.aab" zipmoa >/dev/null
java -jar "$BT" validate --bundle="$HOME/workspace/play-store-assets/aab/zipmoa-1.0.0-code1.aab" && echo "AAB validate OK"
ls -lh "$HOME/workspace/your_files/zipmoa-1.0.0-code1.apk" "$HOME/workspace/play-store-assets/aab/zipmoa-1.0.0-code1.aab"
