#!/bin/zsh
# Archiv pro TestFlight. Výstup: build/IndigoTools.xcarchive a build/export/IndigoTools.ipa
#   scripts/archive.sh            # archiv + .ipa
#   scripts/archive.sh --upload   # archiv + rovnou nahrát do App Store Connect
# Číslo buildu = datum a čas (TestFlight vyžaduje u každého nahrání vyšší číslo).
# Nahrání používá klíč App Store Connect API týmu, když leží v ~/.appstoreconnect/private_keys.
set -euo pipefail
cd "$(dirname "$0")/.."

BUILD_NUMBER=$(date +%Y%m%d%H%M)
ARCHIVE=build/IndigoTools.xcarchive
EXPORT=build/export
KEY_ID=7GLVLNP7B6
ISSUER=72758af6-4607-4a8e-b915-eebe08f9cff0
KEY=~/.appstoreconnect/private_keys/AuthKey_$KEY_ID.p8

AUTH=()
if [[ -f $KEY ]]; then
  AUTH=(-authenticationKeyPath $KEY -authenticationKeyID $KEY_ID -authenticationKeyIssuerID $ISSUER)
fi

rm -rf "$ARCHIVE" "$EXPORT"
xcodebuild -project IndigoTools.xcodeproj -scheme IndigoTools -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$ARCHIVE" \
  -allowProvisioningUpdates "${AUTH[@]}" CURRENT_PROJECT_VERSION="$BUILD_NUMBER" archive

OPTIONS=ExportOptions.plist
if [[ "${1:-}" == "--upload" ]]; then
  OPTIONS=build/ExportOptions-upload.plist
  sed 's#<string>export</string>#<string>upload</string>#' ExportOptions.plist > "$OPTIONS"
fi

xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportPath "$EXPORT" \
  -exportOptionsPlist "$OPTIONS" -allowProvisioningUpdates "${AUTH[@]}"

echo
echo "Hotovo: build $BUILD_NUMBER"
echo "  archiv: $ARCHIVE"
[[ "${1:-}" == "--upload" ]] && echo "  nahráno do App Store Connect (zpracování trvá 5–30 min)" || echo "  ipa:    $EXPORT/IndigoTools.ipa"
