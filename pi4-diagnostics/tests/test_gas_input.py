import importlib.util
import json
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('gas_input', ROOT / 'test_gas_digital.py')
gas = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gas)


class GasInputTests(unittest.TestCase):
    def test_default_dry_run_never_opens_gpio(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(gas, 'observe', side_effect=AssertionError('GPIO accessed')), patch('builtins.print'):
            path = Path(folder) / 'report.json'
            self.assertEqual(gas.main(['--report', str(path)]), 0)
            self.assertEqual(json.loads(path.read_text())['status'], 'DRY_RUN_NO_GPIO_ACCESS')

    def test_unverified_run_is_blocked_before_observation(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(gas, 'observe', side_effect=AssertionError('GPIO accessed')), patch('builtins.print'):
            path = Path(folder) / 'report.json'
            self.assertEqual(gas.main(['--run', '--wiring-confirmed', '--report', str(path)]), 1)
            self.assertEqual(json.loads(path.read_text())['status'], 'BLOCKED_OR_ERROR')

    def test_reserved_pins_and_missing_divider_are_rejected(self):
        config = {'power_path_verified': True, 'signal_route_verified': True,
                  'divider_installed': True, 'divider_resistors_ohms': [4700, 4700],
                  'physical_pin_order': ['A0', 'D0', 'GND', 'VCC'], 'bcm': 17}
        self.assertEqual(gas.validate(config), 17)
        for bcm in gas.RESERVED:
            with self.assertRaises(ValueError):
                gas.validate({**config, 'bcm': bcm})
        with self.assertRaises(ValueError):
            gas.validate({**config, 'divider_installed': False})

    def test_input_is_released_on_interruption(self):
        device = Mock(value=0)
        factory = Mock(return_value=device)
        with patch.dict(sys.modules, {'gpiozero': types.SimpleNamespace(DigitalInputDevice=factory)}), patch.object(gas.time, 'sleep', side_effect=KeyboardInterrupt), patch('builtins.print'):
            with self.assertRaises(KeyboardInterrupt):
                gas.observe(17, 5)
        factory.assert_called_once_with(17, pull_up=None, active_state=True)
        device.close.assert_called_once()


if __name__ == '__main__':
    unittest.main()
