#!/bin/bash
# Fetch only the code and one language pack, using this revision's Git blob IDs.
set -euo pipefail
revision=c2e03f26442ab2e4b9e14c3919a85eede2f86d84
root=out/tiny/vendor
mkdir -p "$root/src/lid" "$root/include" "$root/models"
while read -r sha name; do
    dest="$root/$name"
    if [[ -f "$dest" && "$(git hash-object "$dest")" == "$sha" ]]; then continue; fi
    curl -fsSL --proto '=https' --proto-redir '=https' --retry 2 --connect-timeout 12 --max-time 180 --limit-rate 2500k \
        "https://raw.githubusercontent.com/dkaraush/tinyasr/$revision/$name" -o "$dest.part"
    [[ "$(git hash-object "$dest.part")" == "$sha" ]] || { echo "Unexpected blob for $name" >&2; exit 1; }
    mv "$dest.part" "$dest"
done < Packaging/TinyASR/blobs.txt
