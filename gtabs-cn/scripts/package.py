"""Build a repeatable ZIP using only the Python standard library."""
import hashlib
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
FILES = """
manifest.json panel.html panel.css panel.js worker.js rules.js content.js
grouper.js layout.js llm.js types.js icons/icon16.png icons/icon48.png
icons/icon128.png icons/icon.svg LICENSE
""".split()


def build():
    manifest = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))
    package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    if manifest["version"] != package["version"]:
        raise ValueError("Manifest and package versions differ")
    if (SRC / "LICENSE").read_bytes() != (ROOT / "LICENSE").read_bytes():
        raise ValueError("Missing or changed license")
    payload = {name: (SRC / name).read_bytes() for name in FILES}
    payload["PRIVACY.md"] = (ROOT / "PRIVACY.md").read_bytes()
    # Git on Windows may check out CRLF even for a newly added .gitattributes.
    for name in payload:
        if not name.endswith(".png"):
            payload[name] = payload[name].replace(b"\r\n", b"\n")
    output = ROOT / "gtabs-cn.zip"
    with ZipFile(output, "w") as archive:
        for name, data in sorted(payload.items()):
            entry = ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(output) as archive:
        if archive.testzip() or any(archive.read(k) != v for k, v in payload.items()):
            raise ValueError("ZIP verification failed")
    digest = hashlib.sha256(output.read_bytes()).hexdigest()
    (ROOT / "gtabs-cn.zip.sha256").write_bytes(f"{digest}  {output.name}\n".encode())
    print(f"gTabs-CN {manifest['version']} · {len(payload)} files · {digest}")


if __name__ == "__main__":
    build()
