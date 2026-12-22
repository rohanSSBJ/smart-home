"""Copy and run the bounded, input-only gas divider test over SSH."""
import argparse
import getpass
import json
from pathlib import Path
import shlex
import sys

import paramiko
from run_preflight_ssh import FirstUsePolicy


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='10.208.103.142')
    parser.add_argument('--seconds', type=int, default=45, choices=range(5, 61))
    args = parser.parse_args()
    secret = getpass.getpass('Pi SSH password (not saved): ')
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    remote = '/home/manoj/smart_home_preflight_20261117T141533Z'
    base = Path(__file__).resolve().parent
    report = base.parent / 'docs/research/pi4-preflight/gas-digital-first-test.json'
    config = {
        'bcm': 17, 'physical_pin_order': ['A0', 'D0', 'GND', 'VCC'],
        'power_path_verified': True, 'signal_route_verified': True,
        'divider_installed': True, 'divider_resistors_ohms': [4700, 4700],
        'confirmation_basis': 'User reports completing published breadboard diagram; not measured or independently electrically verified.'
    }
    try:
        client.connect(args.host, username='manoj', password=secret,
                       look_for_keys=False, allow_agent=False, timeout=12, auth_timeout=15)
        del secret
        with client.open_sftp() as sftp:
            sftp.put(str(base / 'test_gas_digital.py'), remote + '/test_gas_digital.py')
            with sftp.open(remote + '/gas-digital.user-confirmed.json', 'w') as handle:
                handle.write(json.dumps(config, indent=2))
        command = (f'cd {shlex.quote(remote)} && .venv/bin/python -u test_gas_digital.py '
                   f'--config gas-digital.user-confirmed.json --run --wiring-confirmed '
                   f'--seconds {args.seconds} --report gas-digital-first-test.json')
        _, stdout, stderr = client.exec_command(command, timeout=args.seconds + 20)
        print(f'CONNECTED: observing GPIO17 for {args.seconds} seconds. Only the input is opened.', flush=True)
        for line in stdout:
            print(line, end='', flush=True)
        error = stderr.read().decode(errors='replace')
        if error:
            print(error, file=sys.stderr, flush=True)
        code = stdout.channel.recv_exit_status()
        with client.open_sftp() as sftp:
            sftp.get(remote + '/gas-digital-first-test.json', str(report))
        print(f'Saved report: {report}', flush=True)
        return code
    except (OSError, paramiko.SSHException) as exc:
        print(f'SSH/test unavailable: {type(exc).__name__}: {exc}', flush=True)
        return 1
    finally:
        client.close()


if __name__ == '__main__':
    raise SystemExit(main())
