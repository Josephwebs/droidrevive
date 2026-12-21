from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from droidrevive_gui.runner import DroidReviveRunner  # noqa: E402
from droidrevive_gui.app import build_args  # noqa: E402
from droidrevive_gui.webui import render_page  # noqa: E402


class RunnerTests(unittest.TestCase):
    @patch("droidrevive_gui.runner.subprocess.run")
    def test_never_uses_shell_and_passes_serial_as_argument(self, run):
        run.return_value.returncode = 0
        run.return_value.stdout = "ok"
        run.return_value.stderr = ""
        runner = DroidReviveRunner(["droidrevive"])
        result = runner.run(["scan"], serial="phone:123")
        self.assertTrue(result.ok)
        command = run.call_args.args[0]
        self.assertEqual(command, ["droidrevive", "--serial", "phone:123", "scan"])
        self.assertFalse(run.call_args.kwargs["shell"])

    def test_server_only_builds_allowed_commands(self):
        self.assertEqual(build_args("improve_preview", {"groups": "clima,extras", "animations": "0.5"}), ["improve", "--groups", "clima,extras", "--animations", "0.5", "--dry-run"])
        with self.assertRaises(ValueError):
            build_args("arbitrary_shell", {"command": "rm -rf"})

    def test_improve_apply_requires_exact_confirmation(self):
        with self.assertRaises(ValueError):
            build_args("improve_apply", {"groups": "clima,meta", "animations": "0", "confirmation": "si"})
        plan_id = "a" * 64
        self.assertEqual(build_args("improve_apply", {"groups": "clima,meta", "animations": "0", "confirmation": "MEJORAR", "planId": plan_id}), ["improve", "--groups", "clima,meta", "--animations", "0", "--yes", "--plan-id", plan_id])
        with self.assertRaises(ValueError):
            build_args("improve_apply", {"groups": "clima,meta", "animations": "0", "confirmation": "MEJORAR", "planId": "invalido"})

    def test_rollback_requires_confirmation_and_cli_yes(self):
        with self.assertRaises(ValueError):
            build_args("rollback", {"confirmation": "si"})
        self.assertEqual(build_args("rollback", {"confirmation": "REVERTIR"}), ["rollback", "--yes"])

    def test_pair_auto_only_needs_six_digit_code(self):
        self.assertEqual(build_args("pair_auto", {"code": "123456"}), ["connect", "--auto", "--code", "123456"])
        with self.assertRaises(ValueError):
            build_args("pair_auto", {"code": "12"})

    def test_rendered_script_keeps_newline_regex_valid(self):
        page = render_page("token", "nonce")
        self.assertIn(b"split(/\\n/)", page)
        self.assertIn(b".bar.p35", page)
        self.assertIn(b'id="usbHelp"', page)
        self.assertIn("Depuración USB".encode(), page)
        self.assertIn(b"Detectando Android por USB o Wi", page)
        self.assertNotIn(b"style=", page)


if __name__ == "__main__":
    unittest.main()
