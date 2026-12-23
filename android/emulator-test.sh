#!/usr/bin/env bash
# Installs the app on a running emulator, switches the network off and walks through it.
#   emulator-test.sh PROFILE TEST_CLASSES
set -uo pipefail
cd "$(dirname "$0")"; out=../device-report; mkdir -p "$out"; status=0
adb install -r app/build/outputs/apk/debug/app-debug.apk || exit 1
adb install -r app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk || exit 1
adb shell cmd connectivity airplane-mode enable; adb shell svc wifi disable; adb shell svc data disable
air=$(adb shell settings get global airplane_mode_on | tr -d '\r'); echo "airplane mode: $air"
[ "$air" = 1 ] || { echo "::error::airplane mode is not on"; status=1; }
adb logcat -c
timeout 1800 adb shell am instrument -w -e class "$2" -e profile "$1" org.openeyes.app.test/androidx.test.runner.AndroidJUnitRunner | tee "$out/instrumentation.txt"
# "am instrument" exits 0 even when tests fail, so read its verdict.
grep -qE '^OK \([1-9][0-9]* tests?\)' "$out/instrumentation.txt" || { echo "::error::instrumented tests failed"; status=1; }
adb pull /sdcard/Android/data/org.openeyes.app/files/report "$out/" || { echo "::error::no report from the device"; status=1; }
adb logcat -d > "$out/logcat-tests.txt"

# The shrunk release build with the real camera path: a fresh start must live and speak.
adb uninstall org.openeyes.app.test >/dev/null; adb uninstall org.openeyes.app >/dev/null
adb install -r app/build/outputs/apk/release/app-release.apk || exit 1
adb shell pm grant org.openeyes.app android.permission.CAMERA
adb logcat -c; adb shell am start -W -n org.openeyes.app/.MainActivity
sleep 6
# Press the first language button, wherever it is on this screen.
adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb pull /sdcard/ui.xml "$out/ui.xml" >/dev/null
xy=$(python3 - "$out/ui.xml" <<'P'
import re, sys, xml.etree.ElementTree as E
for n in E.parse(sys.argv[1]).iter('node'):
    if n.get('clickable') == 'true':
        a, b, c, d = map(int, re.findall(r'\d+', n.get('bounds'))); print((a + c) // 2, (b + d) // 2); break
P
)
adb shell input tap $xy; sleep 25
adb exec-out screencap -p > "$out/camera.png"; adb logcat -d > "$out/logcat-camera.txt"
grep -h "first description after" "$out/logcat-camera.txt" || { echo "::error::nothing was said with the real camera path"; status=1; }
if grep -q "FATAL EXCEPTION" "$out"/logcat-*.txt; then echo "::error::the app crashed"; grep -h -A12 "FATAL EXCEPTION" "$out"/logcat-*.txt; status=1; fi
exit $status
