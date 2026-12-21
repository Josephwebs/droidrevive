from __future__ import annotations

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import re
import secrets
import threading
import webbrowser
from typing import Any, Mapping, Sequence

from .runner import DroidReviveRunner
from .webui import render_page


GROUPS = {"clima", "gaming", "meta", "multimedia", "conectividad", "extras", "google-opcional"}
SIMPLE_ACTIONS: Mapping[str, Sequence[str]] = {
    "discover": ("discover",), "connect_auto": ("connect", "--auto"), "status": ("connect",),
    "scan": ("scan",), "apps": ("apps",), "benchmark": ("benchmark",), "report": ("report",),
}


def _plan_values(payload: Mapping[str, Any]) -> tuple[str, str]:
    groups = [item.strip() for item in str(payload.get("groups", "")).split(",") if item.strip()]
    if not groups or any(item not in GROUPS for item in groups):
        raise ValueError("El plan contiene grupos inválidos")
    animations = str(payload.get("animations", "0.5"))
    if animations not in {"0", "0.5", "keep"}:
        raise ValueError("Modo de animación inválido")
    return ",".join(dict.fromkeys(groups)), animations


def build_args(action: str, payload: Mapping[str, Any]) -> list[str]:
    if action in SIMPLE_ACTIONS:
        return list(SIMPLE_ACTIONS[action])
    if action == "pair_auto":
        code = str(payload.get("code", "")).strip()
        if not re.fullmatch(r"\d{6}", code):
            raise ValueError("El código debe tener 6 dígitos")
        return ["connect", "--auto", "--code", code]
    if action in {"improve_preview", "improve_apply"}:
        groups, animations = _plan_values(payload)
        args = ["improve", "--groups", groups, "--animations", animations]
        if action == "improve_preview":
            return [*args, "--dry-run"]
        if payload.get("confirmation") != "MEJORAR":
            raise ValueError("Falta confirmar el plan; no se cambió el teléfono")
        plan_id = str(payload.get("planId", ""))
        if not re.fullmatch(r"[a-f0-9]{64}", plan_id):
            raise ValueError("El plan aprobado no tiene un identificador válido")
        return [*args, "--yes", "--plan-id", plan_id]
    if action == "rollback":
        if payload.get("confirmation") != "REVERTIR":
            raise ValueError("Confirmación incorrecta; no se cambió el teléfono")
        return ["rollback", "--yes"]
    raise ValueError("Acción no permitida")


class AppServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, address: tuple[str, int], runner: DroidReviveRunner) -> None:
        super().__init__(address, Handler)
        self.runner = runner
        self.token = secrets.token_urlsafe(32)
        self.nonce = secrets.token_urlsafe(18)
        self.mutation_lock = threading.Lock()


class Handler(BaseHTTPRequestHandler):
    server: AppServer

    def do_GET(self) -> None:
        if self.path == "/favicon.ico":
            self.send_response(204); self.end_headers(); return
        if self.path != "/":
            self.send_error(404); return
        body = render_page(self.server.token, self.server.nonce)
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", f"default-src 'self'; style-src 'nonce-{self.server.nonce}'; script-src 'nonce-{self.server.nonce}'; connect-src 'self'; frame-ancestors 'none'")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers(); self.wfile.write(body)

    def do_POST(self) -> None:
        if self.path != "/api/run" or self.headers.get("X-DroidRevive-Token") != self.server.token:
            self._json(403, {"ok": False, "error": "Solicitud no autorizada"}); return
        locked = False
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 1 or length > 16_384:
                raise ValueError("Solicitud inválida")
            request = json.loads(self.rfile.read(length))
            action, payload = str(request.get("action", "")), request.get("payload", {})
            if not isinstance(payload, dict):
                raise ValueError("Datos inválidos")
            if action in {"improve_apply", "rollback"}:
                locked = self.server.mutation_lock.acquire(blocking=False)
                if not locked:
                    self._json(409, {"ok": False, "error": "Ya hay una modificación en curso"}); return
            result = self.server.runner.run(build_args(action, payload), timeout=300)
            self._json(200 if result.ok else 400, {"ok": result.ok, "output": result.output})
        except (ValueError, json.JSONDecodeError) as error:
            self._json(400, {"ok": False, "error": str(error)})
        except Exception as error:
            self._json(500, {"ok": False, "error": f"Error local: {error}"})
        finally:
            if locked:
                self.server.mutation_lock.release()

    def _json(self, status: int, value: Mapping[str, Any]) -> None:
        body = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers(); self.wfile.write(body)

    def log_message(self, format: str, *args: Any) -> None:
        return


def main() -> None:
    url = "http://127.0.0.1:8765/"
    try:
        server = AppServer(("127.0.0.1", 8765), DroidReviveRunner())
    except OSError:
        webbrowser.open(url); return
    print(f"DroidRevive: {url}", flush=True)
    threading.Timer(0.2, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
