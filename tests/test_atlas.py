"""Check static gallery links and generated map against a minimal clone."""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
import unittest
from xml.etree import ElementTree

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"tools"))
from photograph import VIEWS
from r4 import ROOT


class Gallery(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = []

    def handle_starttag(self, tag, attrs):
        self.items.append((tag, dict(attrs)))


class Publication(unittest.TestCase):
    def test_gallery(self):
        page = Gallery()
        page.feed((ROOT/"index.html").read_text(encoding="utf8"))
        self.assertFalse(any(tag in ("canvas", "script", "iframe") for tag, _ in page.items))
        downloads = [a["href"] for tag, a in page.items if tag == "a" and "download" in a]
        self.assertCountEqual(downloads, ["models/Qishan-extension.blend", "models/Qishan-teaching.blend"])
        images = {a["src"] for tag, a in page.items if tag == "img" and a.get("alt")}
        published = {f.stem for f in (ROOT/"docs/renders").glob("*.png")}
        self.assertEqual(published, set(VIEWS))
        self.assertEqual(images, {"docs/fzu-emblem.png", "docs/coverage.svg"} |
                         {f"docs/renders/{name}.png" for name in VIEWS})
        for _, attrs in page.items:
            for key in ("href", "src"):
                path = attrs.get(key)
                if path and not path.startswith(("https://", "#")):
                    self.assertTrue((ROOT/path).is_file(), path)

    def test_local_document_links(self):
        for path in [*ROOT.glob("*.md"), *ROOT.glob("*/README.md")]:
            links = re.findall(r"\]\(([^)]+)\)", path.read_text(encoding="utf8"))
            for link in links:
                if not link.startswith(("https://", "#")):
                    self.assertTrue((path.parent/link).exists(), (path.name, link))

    def test_coverage(self):
        root = ElementTree.parse(ROOT/"docs/coverage.svg").getroot()
        self.assertEqual(root.attrib["viewBox"], "0 0 1440 1390")
        body = "".join(root.itertext())
        for name in ("18 西区宿舍", "19 西南生活区", "20 南区运动场", "21 东南水岸",
                     "集合 22", "OpenStreetMap", "LILTJAYGOIN"):
            self.assertIn(name, body)


if __name__ == "__main__":
    unittest.main()
