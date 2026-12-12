#!/bin/zsh
# Ikona aplikace: srdce s korunou (logo-mark z webu studia) na papírové barvě přehledu,
# stejně jako ikona instalované webové aplikace (public/tools/icons). Tmavá varianta pro iOS 18
# má světlou značku na tmavém pozadí, tónovaná jen značku.
#   scripts/make-icon.sh
# Potřebuje rsvg-convert a magick (brew install librsvg imagemagick).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=IndigoTools/Assets.xcassets/AppIcon.appiconset
MARK=${MARK:-$HOME/indigostudio.cz/public/logo-mark.svg}
MARK_DARK=${MARK_DARK:-$HOME/indigostudio.cz/public/logo-mark-dark.svg}
TMP=$(mktemp -d)
mkdir -p $OUT

rsvg-convert -h 640 "$MARK" -o $TMP/mark.png
rsvg-convert -h 640 "$MARK_DARK" -o $TMP/mark-dark.png

magick -size 1024x1024 xc:'#f6f2eb' $TMP/mark.png -gravity center -geometry +0+10 -composite -alpha off $OUT/icon.png
magick -size 1024x1024 xc:'#121b2c' $TMP/mark-dark.png -gravity center -geometry +0+10 -composite -alpha off $OUT/icon-dark.png
magick $TMP/mark-dark.png -colorspace gray -background none -gravity center -extent 1024x1024 $OUT/icon-tinted.png
rm -rf $TMP
echo "Hotovo: $OUT"
