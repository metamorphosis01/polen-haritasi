#!/usr/bin/env bash
# Denemelik APK. Gerekenler: ANDROID_HOME, Java 21, ANAHTAR (imza dosyası), ANAHTAR_SIFRE_DOSYASI
set -euo pipefail
cd "$(dirname "$0")/.."
SURUM=${SURUM:-1}
node scripts/surum.mjs; rm -f dist/sw.js
[ -d android ] || npx cap add android
npx cap sync android
python3 -I - "$SURUM" <<'P'
import re, sys, pathlib, shutil
r = pathlib.Path('android/app'); m = r/'src/main/AndroidManifest.xml'; s = m.read_text()
s = s.replace('android:allowBackup="true"', 'android:allowBackup="false"')
if 'COARSE_LOCATION' not in s:
    s = s.replace('</manifest>', '    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n    <uses-feature android:name="android.hardware.location" android:required="false" />\n</manifest>')
m.write_text(s)
g = r/'build.gradle'; t = g.read_text()
t = re.sub(r'versionCode \d+', f'versionCode {sys.argv[1]}', t); t = re.sub(r'versionName "[^"]*"', f'versionName "0.{sys.argv[1]}"', t); g.write_text(t)
res = r/'src/main/res'
for d in res.glob('mipmap-*'):
    if d.name == 'mipmap-anydpi-v26': continue
    for n in ('ic_launcher.png', 'ic_launcher_round.png'): shutil.copy('site/icons/ikon-192.png', d/n)
    shutil.copy('simge-android/on.png', d/'ic_launcher_foreground.png')
for f in res.glob('drawable*/splash.png'): shutil.copy('site/icons/ikon-512.png', f)
(res/'values/ic_launcher_background.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">#CDE9F0</color></resources>\n')
# Açılış penceresi: site gelene kadar beyaz ekran yerine açık mavi zemin ve papatya
t = res/'values/styles.xml'; x = t.read_text()
if 'windowSplashScreenBackground' not in x:
    x = x.replace('<item name="android:background">@drawable/splash</item>', '<item name="windowSplashScreenBackground">@color/ic_launcher_background</item>\n        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>')
    t.write_text(x)
P
(cd android && ./gradlew --no-daemon -q assembleRelease)
B=$(ls -d "$ANDROID_HOME"/build-tools/* | tail -1); A=android/app/build/outputs/apk/release
"$B/zipalign" -f -p 4 $A/app-release-unsigned.apk $A/hizali.apk
"$B/apksigner" sign --ks "$ANAHTAR" --ks-pass file:"$ANAHTAR_SIFRE_DOSYASI" --out polen-deneme.apk $A/hizali.apk
"$B/apksigner" verify --print-certs polen-deneme.apk
"$B/aapt" dump badging polen-deneme.apk | grep -E "^package|sdkVersion|targetSdk|uses-permission|application-label:"
