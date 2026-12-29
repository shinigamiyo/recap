#!/bin/bash
# Called from the project root. TinyASR has no Cargo dependencies.
set -euo pipefail
export MACOSX_DEPLOYMENT_TARGET=15.0
root=out/tiny
src="$root/vendor"
rustc=${RUSTC:-rustc}
bash Packaging/TinyASR/fetch.sh
mkdir -p "$root/resources"
for gz in "$src"/models/{en-ru-uk.tzf,silero_vad.onnx,tinylid.bin}.gz; do
    gzip -cd "$gz" > "$root/resources/$(basename "$gz" .gz)"
done
"$rustc" --edition=2024 --crate-type=staticlib --crate-name tinyasr \
    --cfg 'feature="std"' --cfg 'feature="c-api"' --target aarch64-apple-darwin \
    -C opt-level=3 -C codegen-units=1 -C panic=abort \
    "$src/src/lib.rs" -o "$root/libtinyasr.a"
clang -O2 -Wall -Wextra -fobjc-arc -target arm64-apple-macosx15.0 \
    -I"$src/include" Packaging/TinyASR/main.m "$root/libtinyasr.a" \
    -Wl,-dead_strip -framework Foundation -framework AudioToolbox -o "$root/ShiniTinyASR"
# Remove linker debug records containing the local path of the Rust archive.
xcrun strip -S -x "$root/ShiniTinyASR"
cp "$src/LICENSE" "$root/resources/TinyASR-LICENSE"
cp Packaging/TinyASR/{Silero-LICENSE,Attribution.md} "$root/resources/"
rust_docs=$("$rustc" --print sysroot)/share/doc/rust
if [[ -f "$rust_docs/COPYRIGHT-library.html" ]]; then
    cp "$rust_docs/COPYRIGHT-library.html" "$root/resources/Rust-COPYRIGHT-library.html"
fi
