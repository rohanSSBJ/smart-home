import builtins
import importlib.util
import json
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("diagnostics", ROOT / "test_hardware.py")
diag = importlib.util.module_from_spec(spec)
spec.loader.exec_module(diag)


class DiagnosticsTests(unittest.TestCase):
    def config(self):
        return json.loads((ROOT / "hardware.example.json").read_text(encoding="utf-8"))

    def test_preflight_uses_no_hardware_libraries_and_saves_report(self):
        real_import = builtins.__import__
        def guarded(name, *args, **kwargs):
            if name.split(".")[0] in {"board", "busio", "gpiozero", "spidev", "adafruit_dht", "adafruit_ssd1306"}:
                raise AssertionError(f"Unexpected hardware import: {name}")
            return real_import(name, *args, **kwargs)
        with tempfile.TemporaryDirectory() as tmp, patch("builtins.__import__", side_effect=guarded), patch("builtins.print"):
            report = Path(tmp) / "report.json"
            self.assertEqual(diag.main(["preflight", "--report", str(report)]), 0)
            self.assertEqual(json.loads(report.read_text())["status"], "SOFTWARE_CHECK_ONLY")

    def test_every_hardware_command_is_blocked_by_default(self):
        for name in diag.COMMANDS[1:]:
            with self.subTest(command=name), self.assertRaises(diag.ConfigurationError):
                diag.validate_profile(self.config(), name, True, True)

    def test_acknowledgment_and_output_confirmation_are_required(self):
        cfg = self.config()
        cfg["relay"].update(wiring_verified=True, bcm=16, active_high=True)
        for ack, output_ack in [(False, True), (True, False)]:
            with self.assertRaises(diag.ConfigurationError):
                diag.validate_profile(cfg, "relay", ack, output_ack)
        self.assertEqual(diag.validate_profile(cfg, "relay", True, True)["bcm"], 16)

    def test_boolean_pin_polarity_and_nonfinite_numbers_rejected(self):
        cfg = self.config()
        cfg["relay"].update(wiring_verified=True, bcm=True, active_high=True)
        with self.assertRaises(diag.ConfigurationError):
            diag.validate_profile(cfg, "relay", True, True)
        cfg["relay"]["bcm"] = 16
        cfg["relay"]["active_high"] = "false"
        with self.assertRaises(diag.ConfigurationError):
            diag.validate_profile(cfg, "relay", True, True)
        for value in [float("nan"), float("inf"), True, -1]:
            with self.assertRaises(diag.ConfigurationError):
                diag.finite_number(value, 0.05, 2, "duration")

    def test_conflicting_spi_i2c_and_gpio_claims_rejected(self):
        for name, bcm in [("adc", 9), ("oled", 2)]:
            cfg = self.config()
            cfg["dht22"].update(wiring_verified=True, bcm=bcm)
            cfg[name]["wiring_verified"] = True
            with self.subTest(bus=name), self.assertRaisesRegex(diag.ConfigurationError, "conflict"):
                diag.validate_profile(cfg, "dht22", True)

    def test_adc_requires_explicit_nonduplicate_channels(self):
        cfg = self.config()
        cfg["adc"]["wiring_verified"] = True
        with self.assertRaises(diag.ConfigurationError):
            diag.validate_profile(cfg, "adc", True)
        cfg["adc"]["channels"] = {"gas": 1, "light": 1}
        with self.assertRaises(diag.ConfigurationError):
            diag.validate_profile(cfg, "adc", True)
        cfg["adc"]["channels"] = {"confirmed_sensor": 3}
        self.assertEqual(diag.validate_profile(cfg, "adc", True)["channels"], {"confirmed_sensor": 3})

    def test_adc_decode_and_rail_readings_do_not_claim_success(self):
        self.assertEqual(diag.decode_mcp3008([0, 0, 0]), 0)
        self.assertEqual(diag.decode_mcp3008([0, 2, 0]), 512)
        self.assertEqual(diag.decode_mcp3008([0, 3, 255]), 1023)
        with self.assertRaises(ValueError):
            diag.decode_mcp3008([0, 0])
        for raw in [0, 1023]:
            records = [{"channels": {"gas": {"raw": raw}}} for _ in range(3)]
            self.assertIn("INCONCLUSIVE", diag.adc_summary(records)["gas"]["note"])

    def test_adc_constructs_single_ended_command_and_closes_on_error(self):
        spi = Mock()
        spi.xfer2.return_value = [0, 2, 0]
        args = types.SimpleNamespace(samples=1, interval=0.1)
        section = {"bus": 0, "device": 0, "speed_hz": 100000, "channels": {"sensor": 3}, "vref": 3.3}
        with patch.dict(sys.modules, {"spidev": types.SimpleNamespace(SpiDev=lambda: spi)}), patch("builtins.print"):
            result = diag.run_adc(section, args)
            spi.xfer2.assert_called_once_with([1, 176, 0])
            self.assertEqual(result["samples"][0]["channels"]["sensor"]["estimated_adc_volts"], 1.65)
            spi.close.assert_called_once()
            spi.reset_mock()
            spi.xfer2.side_effect = OSError("transfer failed")
            with self.assertRaises(OSError):
                diag.run_adc(section, args)
            spi.close.assert_called_once()

    def test_output_attempts_off_and_close_on_interruption_or_error(self):
        for exc in [KeyboardInterrupt(), OSError("write failed")]:
            device = Mock()
            device.on.side_effect = exc
            factory = Mock(return_value=device)
            with patch.dict(sys.modules, {"gpiozero": types.SimpleNamespace(DigitalOutputDevice=factory)}), patch("builtins.print"):
                with self.assertRaises(type(exc)):
                    diag.run_output({"bcm": 16, "active_high": False}, types.SimpleNamespace(command="relay", pulse_seconds=0.5))
            factory.assert_called_once_with(16, active_high=False, initial_value=False)
            device.off.assert_called_once()
            device.close.assert_called_once()

    def test_dht_retries_transient_errors_and_releases_pin(self):
        class Sensor:
            calls = 0
            released = False
            humidity = 45
            @property
            def temperature(self):
                self.calls += 1
                if self.calls == 1:
                    raise RuntimeError("checksum")
                return 24
            def exit(self):
                self.released = True
        sensor = Sensor()
        with patch.dict(sys.modules, {"board": types.SimpleNamespace(D4="pin4"), "adafruit_dht": types.SimpleNamespace(DHT22=lambda *a, **kw: sensor)}), patch.object(diag.time, "sleep") as sleep, patch("builtins.print"):
            result = diag.run_dht({"bcm": 4}, types.SimpleNamespace(samples=2, interval=0.1))
        self.assertTrue(sensor.released)
        self.assertEqual(result["status"], "READINGS_RECEIVED")
        self.assertEqual(len(result["read_errors"]), 1)
        sleep.assert_called_once_with(2.2)

    def test_oled_bus_is_released_when_display_communication_fails(self):
        bus, display = Mock(), Mock()
        display.show.side_effect = OSError("I2C failed")
        with patch.dict(sys.modules, {
            "board": types.SimpleNamespace(SCL="scl", SDA="sda"),
            "busio": types.SimpleNamespace(I2C=lambda *a: bus),
            "adafruit_ssd1306": types.SimpleNamespace(SSD1306_I2C=lambda *a, **kw: display),
        }):
            with self.assertRaises(OSError):
                diag.run_oled({"width": 128, "height": 64, "address": "0x3c"}, types.SimpleNamespace(seconds=1))
        bus.deinit.assert_called_once()


if __name__ == "__main__":
    unittest.main()
