"""Verify the public Notebook or Studio bundle before imaging, or verify its installed copy."""
from pathlib import Path
import plistlib
import re
import subprocess
import sys

app = Path(sys.argv[1]).resolve()
source = Path(__file__).resolve().parents[2]
root = app / "Contents"
info = plistlib.loads((root / "Info.plist").read_bytes())
template = plistlib.loads((source / "Packaging/Info.plist").read_bytes())
studio = info["CFBundleIdentifier"] == "com.shinigamiyo.shini.light.studio"
if studio:
    product = "Shini Light Studio"
    template.update(CFBundleName=product, CFBundleExecutable=product, CFBundleDisplayName=product,
                    CFBundleIdentifier="com.shinigamiyo.shini.light.studio", CFBundleVersion="27",
                    CFBundleShortVersionString=(source / "Packaging/Studio.version").read_text().strip())
assert info == template
assert info["LSMinimumSystemVersion"] == "15.0"
binaries = {"MacOS/" + info["CFBundleExecutable"], "Helpers/ShiniText", "Helpers/ShiniSpeech",
            "Frameworks/libonnxruntime.dylib", "Frameworks/libsherpa-onnx-c-api.dylib"}
if studio:
    binaries.add("Helpers/ShiniTinyASR")
expected = binaries | {"Info.plist", "_CodeSignature/CodeResources"}
resources = {"Shini.icns", "LICENSE", "NOTICES", "llama.cpp-LICENSE",
             "onnxruntime-LICENSE", "sherpa-onnx-LICENSE", "NOTICE", "Shini-LICENSE",
             "THIRD_PARTY.md", "llama-notices/LICENSE-jsonhpp", "Voices/align.py",
             "Voices/Attribution.md", "Voices/FluidAudio-LICENSE",
             "Voices/fastcluster-LICENSE.md", "Voices/vbx-LICENSE.md"}
resources.add("ShiniBuddy.png")
if studio:
    resources.update({"GoogleCalendar.png", "Inter-LICENSE", "ort.config",
                      "TinyASR/Attribution.md", "TinyASR/TinyASR-LICENSE", "TinyASR/Silero-LICENSE",
                      "TinyASR/en-ru-uk.tzf", "TinyASR/silero_vad.onnx", "TinyASR/tinylid.bin"})
    if (root / "Resources/TinyASR/Rust-COPYRIGHT-library.html").is_file():
        resources.add("TinyASR/Rust-COPYRIGHT-library.html")
    for filename, origin in [("ShiniBuddy.png", "ChatUI/studio/shini.png"), ("Shini.icns", "Packaging/Light.icns"),
                             ("ort.config", "Packaging/Speech/ort.config"), ("Inter-LICENSE", "ChatUI/studio/fonts/LICENSE"),
                             ("TinyASR/Attribution.md", "Packaging/TinyASR/Attribution.md")]:
        assert (root / "Resources" / filename).read_bytes() == (source / origin).read_bytes(), filename
for dest, folder in [("Web","Sources/Shini/Web"), ("Lucide","Sources/Shini/Lucide"),
                     ("SpeechNotices","Packaging/Speech/Notices")]:
    for path in (source / folder).iterdir():
        assert path.is_file() and not path.name.startswith("."), path
        resources.add(dest + "/" + path.name)
        assert path.read_bytes() == (root / "Resources" / dest / path.name).read_bytes(), path
expected |= {"Resources/" + name for name in resources}
actual = set()
for path in app.rglob("*"):
    assert not path.is_symlink(), path
    if path.is_file():
        name = path.relative_to(root).as_posix()
        actual.add(name)
        data = path.read_bytes()
        assert data, name
        assert not re.search(rb"/Users/(?!runner/work/)|/private/var/folders/|/home/(?!runner/)|-----BEGIN (?:\w+ )?PRIVATE KEY-----|(?:gh[pousr]_|sk-proj-)[a-zA-Z0-9_-]{30,}", data), name
assert actual == expected, actual ^ expected

def read(*command):
    return subprocess.check_output(command, text=True)

for name in sorted(binaries):
    path = root / name
    assert read("lipo", "-archs", path).strip() == "arm64", name
    load = read("otool", "-l", path)
    minimum = re.search(r"\bminos +([\d.]+)", load).group(1)
    assert tuple(map(int, minimum.split("."))) <= (15, 0, 0), (name, minimum)
    for dependency in read("otool", "-L", path).splitlines()[1:]:
        target = dependency.strip().split(" (compatibility")[0]
        assert target.startswith(("/System/Library/", "/usr/lib/")) or (
            target.startswith("@rpath/") and "Frameworks/" + target[7:] in binaries
        ), (name, target)
    print("OK", name, "arm64 macOS", minimum)
subprocess.run(["codesign","--verify","--deep","--strict",app], check=True)
print("OK", info["CFBundleShortVersionString"], "build", info["CFBundleVersion"], len(actual), "files")
