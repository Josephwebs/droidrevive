from __future__ import annotations

import shutil
import sys

from .runner import DroidReviveRunner


def main() -> None:
    problems: list[str] = []
    print("OK: interfaz web local (sin Tkinter)")
    if shutil.which("adb"):
        print(f"OK: ADB {shutil.which('adb')}")
    else:
        problems.append("ADB no está en PATH")
    try:
        result = DroidReviveRunner().run(["--version"], timeout=15)
        if result.ok:
            print(f"OK: DroidRevive CLI {result.stdout.strip()}")
        else:
            problems.append(result.output)
    except (FileNotFoundError, OSError) as error:
        problems.append(str(error))
    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        raise SystemExit(1)
    print("DroidRevive GUI puede iniciarse.")


if __name__ == "__main__":
    main()
