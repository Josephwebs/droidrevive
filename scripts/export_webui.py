from pathlib import Path
import sys


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "desktop"))

from droidrevive_gui.webui import render_page  # noqa: E402


def main() -> None:
    target = ROOT / "desktop" / "electron" / "renderer" / "index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(render_page("__DROIDREVIVE_TOKEN__", "__DROIDREVIVE_NONCE__"))
    print(target)


if __name__ == "__main__":
    main()
