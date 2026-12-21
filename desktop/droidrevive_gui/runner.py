from __future__ import annotations

from dataclasses import dataclass
import os
from pathlib import Path
import shutil
import subprocess
from typing import Sequence


@dataclass(frozen=True)
class CommandResult:
    command: tuple[str, ...]
    returncode: int
    stdout: str
    stderr: str

    @property
    def ok(self) -> bool:
        return self.returncode == 0

    @property
    def output(self) -> str:
        chunks = [part.strip() for part in (self.stdout, self.stderr) if part.strip()]
        return "\n".join(chunks)


class DroidReviveRunner:
    def __init__(self, executable: Sequence[str] | None = None) -> None:
        self.executable = tuple(executable or self._find_executable())

    @staticmethod
    def _find_executable() -> Sequence[str]:
        configured = os.environ.get("DROIDREVIVE_CLI")
        if configured:
            return [configured]
        installed = shutil.which("droidrevive")
        if installed:
            return [installed]
        project_root = Path(__file__).resolve().parents[2]
        local_cli = project_root / "dist" / "cli" / "index.js"
        node = shutil.which("node")
        if node and local_cli.is_file():
            return [node, str(local_cli)]
        raise FileNotFoundError("No encuentro 'droidrevive'. Ejecuta npm install, npm run build y npm link.")

    def run(self, args: Sequence[str], serial: str = "", timeout: int = 180) -> CommandResult:
        command = [*self.executable]
        if serial.strip():
            command.extend(["--serial", serial.strip()])
        command.extend(args)
        completed = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=timeout,
            shell=False,
            env={**os.environ, "NO_COLOR": "1"},
            encoding="utf-8",
            errors="replace",
        )
        return CommandResult(tuple(command), completed.returncode, completed.stdout, completed.stderr)
