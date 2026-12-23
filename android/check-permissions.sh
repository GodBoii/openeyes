#!/usr/bin/env bash
# Fails when an APK asks for any way to go online.
set -euo pipefail
aapt=$(ls -d "${ANDROID_HOME:-$ANDROID_SDK_ROOT}"/build-tools/*/aapt2 | sort -V | tail -1)
[ $# -gt 0 ] || { echo "no APK given"; exit 1; }
for apk in "$@"; do
  found=$("$aapt" dump permissions "$apk"); echo "$apk"; echo "$found"
  if grep -E "android\.permission\.(INTERNET|ACCESS_NETWORK_STATE|ACCESS_WIFI_STATE|CHANGE_NETWORK_STATE)'" <<<"$found"; then echo "::error::$apk can reach the network"; exit 1; fi
  grep -q "android.permission.CAMERA" <<<"$found" || { echo "::error::could not read permissions of $apk"; exit 1; }
done
echo "No network permission."
