"""Check the built site, including the release link. Optionally make an offline review copy."""
import argparse
from base64 import b64encode
from html import escape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import struct
import subprocess
from urllib.parse import urlparse

repo = Path(__file__).resolve().parents[2]
root = repo / "Landing" / "dist"
production = "https://shini-mac.vercel.app/"
repository = "https://github.com/shinigamiyo/recap"
version = (repo / "Packaging/Studio.version").read_text().strip()
if not (root / "index.html").is_file():
    raise SystemExit("Build the site first: cd Landing && npm ci --ignore-scripts && npm run build")
html = (root / "index.html").read_text()
style, = (root / "assets").glob("*.css")
bundle, = (root / "assets").glob("*.js")
css = style.read_text()
js = bundle.read_text()
licenses = ["LICENSE", "NOTICE", "credits.txt", "lucide-license.txt", "react-license.txt",
            "scheduler-license.txt", "fonts/onest-OFL.txt", "fonts/nunito-OFL.txt"]


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.targets = set()
        self.assets = set()
        self.links = set()
        self.questions = 0

    def handle_starttag(self, tag, attrs):
        node = dict(attrs)
        if "id" in node:
            assert node["id"] not in self.ids, node["id"]
            self.ids.add(node["id"])
        for attr in ("aria-controls", "aria-labelledby", "aria-describedby"):
            self.targets.update(node.get(attr, "").split())
        if tag == "details":
            self.questions += 1
        for key in ("href", "src"):
            if key not in node:
                continue
            url = node[key]
            if url.startswith("#"):
                self.targets.add(url[1:])
            elif tag == "link" and node.get("rel") == "canonical":
                assert url == production
            elif urlparse(url).scheme or url.startswith("//"):
                assert tag == "a" and urlparse(url).scheme == "https"
                self.links.add(url)
            else:
                self.assets.add(url.lstrip("/"))


def check():
    config = json.loads((root.parent / "vercel.json").read_text())
    assert config["outputDirectory"] == "dist"
    policy = {h["key"]: h["value"] for group in config["headers"] if group["source"] == "/(.*)" for h in group["headers"]}
    assert "microphone=()" in policy["Permissions-Policy"] and "connect-src 'none'" in policy["Content-Security-Policy"]
    assert f'<link rel="canonical" href="{production}">' in html
    assert f'<meta property="og:url" content="{production}">' in html
    assert f'<meta property="og:image" content="{production}cover.png">' in html
    assert "<title>Recap</title>" in html
    assert '<meta property="og:site_name" content="Recap">' in html
    page = Page()
    page.feed(html)
    assert not page.targets - page.ids, page.targets - page.ids
    assert page.questions == 5
    assert {"recording", "inside", "demo", "install", "faq"} <= page.ids
    image = f"{repository}/releases/download/v{version}/Recap-{version}-arm64.dmg"
    assert page.links == {image, f"{repository}/tree/v{version}", f"{repository}/tree/v{version}#build",
                          f"{repository}/blob/v{version}/docs/release.md#verify",
                          f"{repository}/releases/tag/v{version}",
                          "https://bolshakov-ai.vercel.app/", "https://bolshakov-ai.vercel.app/cases/shini-mac"}, page.links
    assert "Developer ID" in html and "macOS 15+" in html and "Apple Silicon" in html
    assert "Recap" in html and "noindex" not in html
    assert image in (repo / "README.md").read_text() and image in (repo / "docs/release.md").read_text()
    page.assets.update(re.findall(r"url\(/([^)]+)\)", css))
    page.assets.update(re.findall(r'"/([a-z0-9/-]+\.(?:png|svg|jpe?g|webp))"', js))
    expected = page.assets | set(licenses) | {"index.html", "cover.png", "workspace.js"}
    actual = {f.relative_to(root).as_posix() for f in root.rglob("*") if f.is_file() and f.name != ".DS_Store"}
    assert actual == expected, actual ^ expected
    assert struct.unpack(">2I", (root / "cover.png").read_bytes()[16:24]) == (1296, 864)
    for name, icon in [("recap.svg", "Recap.svg"), ("wordmark.svg", "RecapWordmark.svg")]:
        assert (root / name).read_bytes() == (repo / "Packaging" / icon).read_bytes()
    assert "prefers-reduced-motion" in css and "prefers-reduced-motion" in js
    subprocess.run(["node", "--check", str(bundle)], check=True)
    subprocess.run(["node", "--check", str(root / "theme.js")], check=True)
    workspace = (root / "workspace.js").read_text()
    native = (repo / "Sources/Shini/Web/chat.js").read_text()
    assert native.replace("window.webkit.messageHandlers.chat.postMessage", "window.shiniPreviewBridge") in workspace
    assert not re.search("Анн[ауеы]", workspace + html + js)
    subprocess.run(["node", "--check", str(root / "workspace.js")], check=True)
    print("OK", version, "download, app artwork, 5 FAQ, links, motion, scripts and", len(expected), "public files")


def embed(file):
    media = {".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
             ".woff2": "font/woff2", ".svg": "image/svg+xml"}[file.suffix]
    return "data:" + media + ";base64," + b64encode(file.read_bytes()).decode()


def package(output):
    doc = re.sub(r'<link rel="preload"[^>]*>', '', html)
    doc = doc.replace('<script src="/theme.js"></script>', '<script>' + (root / "theme.js").read_text() + '</script>')
    doc = doc.replace(f'<link rel="stylesheet" crossorigin href="/assets/{style.name}">', '<style>' + css + '</style>')
    doc = doc.replace(f'<script type="module" crossorigin src="/assets/{bundle.name}"></script>',
                      '<script type="module">' + js.replace('</script', r'<\/script') + '</script>')
    doc = doc.replace("/workspace.js", "data:text/javascript;base64," + b64encode((root / "workspace.js").read_bytes()).decode())
    for path in root.rglob("*"):
        if path.suffix in {".png", ".jpg", ".svg", ".webp", ".woff2"} and path.name != "cover.png":
            doc = doc.replace("/" + path.relative_to(root).as_posix(), embed(path))
    for license in licenses:
        doc = doc.replace("</body>", '<template class="credits-notice">' + escape((root / license).read_text()) + "</template>\n</body>")
    assert not re.search(r'(src|href)="/|url\(/', doc)
    assert root not in output.resolve().parents
    output.parent.mkdir(exist_ok=True, parents=True)
    output.write_text(doc)
    print("Wrote standalone HTML with embedded UI, styles, images, fonts and licenses")


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--offline", type=Path)
    args = cli.parse_args()
    check()
    if args.offline:
        package(args.offline)
