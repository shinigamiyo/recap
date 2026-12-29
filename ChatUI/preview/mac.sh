#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node ChatUI/preview/build.mjs
dir="out/mac-preview"
app="$dir/Shini Light Preview.app"
res="$app/Contents/Resources"
mkdir -p "$app/Contents/MacOS" "$res"
args=()
if [[ "$(xcode-select -p)" == /Library/Developer/CommandLineTools && -f /Library/Developer/CommandLineTools/usr/include/swift/bridging.modulemap && -f /Library/Developer/CommandLineTools/usr/include/swift/module.modulemap ]]; then
    if diff -q <(sed '/^\/\//d' /Library/Developer/CommandLineTools/usr/include/swift/bridging.modulemap) <(sed '/^\/\//d' /Library/Developer/CommandLineTools/usr/include/swift/module.modulemap) >/dev/null; then
        args=(-vfsoverlay "$PWD/Packaging/Lite/overlay.yaml")
    fi
fi
swiftc -parse-as-library -swift-version 5 -target arm64-apple-macosx15.0 -O "${args[@]}" ChatUI/preview/Preview.swift -o "$app/Contents/MacOS/ShiniLightPreview"
cp ChatUI/preview/Info.plist "$app/Contents/"
cp Packaging/Light.icns "$res/"
cp "out/preview/Shini Light.html" "$res/Sample.html"
plutil -lint "$app/Contents/Info.plist"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
cmp "out/preview/Shini Light.html" "$res/Sample.html"
ditto -c -k --norsrc --keepParent "$app" "$dir/Shini Light Preview.zip"
unzip -tq "$dir/Shini Light Preview.zip"
