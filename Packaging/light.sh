#!/bin/bash
# Build the full local runtime in a separate bundle. No installation or release.
set -euo pipefail
name="Shini Light"
identifier="com.shinigamiyo.shini.light"
output="out/build.noindex/light"
profile="-D SHINI_LIGHT"
if [[ "${SHINI_STUDIO:-0}" == 1 ]]; then
    name="Recap"
    identifier="com.shinigamiyo.shini.light.studio"
    output="out/build.noindex/studio"
    profile="$profile -D SHINI_STUDIO"
fi
app="$output/$name.app"
icon=Packaging/Light.icns
if [[ "${SHINI_STUDIO:-0}" == 1 ]]; then icon=Packaging/Recap.icns; fi
font_license=ChatUI/studio/fonts/LICENSE

test -s "$icon" || { echo "Missing $icon" >&2; exit 1; }
test -s "$font_license" || { echo "Missing $font_license" >&2; exit 1; }
mkdir -p "$output"
if [[ -e "$app" || -L "$app" ]]; then
    [[ ! -L "$app" && "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist")" == "$identifier" ]] ||
        { echo "Refusing to replace an unknown app at $app" >&2; exit 1; }
fi

stage=$(mktemp -d "$output/.build.XXXXXXXX")
cleanup() {
    if [[ -d "$stage/previous.app" && ! -e "$app" ]]; then
        mv "$stage/previous.app" "$app" || return 1
    fi
    rm -rf "$stage"
}
trap cleanup EXIT
plist="$stage/Info.plist"
cp Packaging/Info.plist "$plist"
plutil -replace CFBundleIdentifier -string "$identifier" "$plist"
plutil -replace CFBundleName -string "$name" "$plist"
plutil -insert CFBundleDisplayName -string "$name" "$plist"
plutil -replace CFBundleExecutable -string "$name" "$plist"
if [[ "${SHINI_STUDIO:-0}" == 1 ]]; then
    plutil -replace CFBundleShortVersionString -string "$(cat Packaging/Studio.version)" "$plist"
    plutil -replace CFBundleVersion -string 28 "$plist"
fi

# Cache only the pinned runtimes. Light never stages a Shini.app with
# the production bundle ID, even during the intermediate Lite build.
bash Packaging/Speech/fetch.sh
if [[ "${SHINI_STUDIO:-0}" == 1 ]]; then bash Packaging/TinyASR/build.sh; fi
make public-notebook SIGN_IDENTITY=- PROFILE_FLAGS="$profile" \
    SHERPA_DIR=out/sherpa/lib SHERPA_LICENSES=out/sherpa/licenses \
    LITE=out/light LITE_INFO="$plist" LITE_ICON="$icon" LITE_EXEC="$name" INTER_LICENSE="$font_license" \
    LITE_APP="$stage/Lite.app" SPEECH_APP="$stage/$name.app"

candidate="$stage/$name.app"
cmp "$plist" "$candidate/Contents/Info.plist"
cmp "$icon" "$candidate/Contents/Resources/Shini.icns"
cmp "$font_license" "$candidate/Contents/Resources/Inter-LICENSE"
test -x "$candidate/Contents/MacOS/$name"
for helper in ShiniSpeech ShiniText; do test -x "$candidate/Contents/Helpers/$helper"; done
if [[ "${SHINI_STUDIO:-0}" == 1 ]]; then
    cp Packaging/Speech/ort.config Packaging/GoogleCalendar.png "$candidate/Contents/Resources/"
    tiny="$candidate/Contents/Resources/TinyASR"
    mkdir -p "$tiny"
    cp out/tiny/resources/{en-ru-uk.tzf,silero_vad.onnx,tinylid.bin,TinyASR-LICENSE,Silero-LICENSE,Attribution.md} "$tiny/"
    if [[ -f out/tiny/resources/Rust-COPYRIGHT-library.html ]]; then
        cp out/tiny/resources/Rust-COPYRIGHT-library.html "$tiny/"
    fi
    cp out/tiny/ShiniTinyASR "$candidate/Contents/Helpers/ShiniTinyASR"
    codesign --force --sign - "$candidate/Contents/Helpers/ShiniTinyASR"
    codesign --force --sign - "$candidate"
    codesign --verify --deep --strict "$candidate"
fi
# public-notebook already checks all nested binaries. Only the app itself
# should have this identifier, not the speech or text helpers.
codesign --verify --strict -R="identifier \"$identifier\"" "$candidate"
# Keep the previous Light build usable throughout compilation.
if [[ -d "$app" ]]; then mv "$app" "$stage/previous.app"; fi
mv "$candidate" "$app"
echo "Built $app"
