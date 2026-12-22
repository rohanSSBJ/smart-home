"""Install local wheels, then request DHT22 data on the user's traced GPIO4."""
import getpass
import argparse
from pathlib import Path
import shlex
import sys
import paramiko
from run_preflight_ssh import FirstUsePolicy
from prepare_component_tests_ssh import run


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='10.208.103.142')
    args = parser.parse_args()
    secret = getpass.getpass("Pi SSH password (not saved): ")
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    remote = "/home/manoj/smart_home_preflight_20261117T141533Z"
    source = Path(__file__).resolve().parent
    try:
        client.connect(args.host, username="manoj", password=secret,
                       look_for_keys=False, allow_agent=False, timeout=12, auth_timeout=15)
        del secret
        with client.open_sftp() as sftp:
            with sftp.open('/proc/device-tree/model', 'rb') as f:
                model = f.read().decode().strip('\x00\n')
            print('Connected to ' + model, flush=True)
            if 'Raspberry Pi 4' not in model:
                raise RuntimeError('Unexpected controller; no hardware test started.')
            sftp.stat(remote)
            vendor = remote + "/vendor"
            try:
                sftp.mkdir(vendor)
            except OSError:
                sftp.stat(vendor)
            for f in (source / "vendor").iterdir():
                if f.is_file() and not f.name.startswith("adafruit_blinka-10"):
                    sftp.put(str(f), vendor + "/" + f.name)
            sftp.put(str(source / "test_hardware.py"), remote + "/test_hardware.py")
            sftp.put(str(source / "hardware.example.json"), remote + "/hardware.example.json")
        print("Transferred packages. Installing offline into the dedicated venv.", flush=True)
        cmd = (f"cd {shlex.quote(remote)} && python3 -m venv --system-site-packages .venv && .venv/bin/python -m pip install --no-index --no-deps vendor/*.whl && "
               ".venv/bin/python -m pip install --no-index --no-deps --no-build-isolation vendor/sysv_ipc-*.tar.gz")
        code = run(client, cmd, 180)
        if code:
            print("Offline install failed; no DHT request was sent.", flush=True)
            return code
        setup = """import json,pathlib
p=pathlib.Path('hardware.example.json');c=json.loads(p.read_text());c['dht22']={'wiring_verified':True,'bcm':4}
pathlib.Path('hardware.dht-test.json').write_text(json.dumps(c,indent=2))
print('DHT22-only test profile: DATA physical 7 / BCM4; VCC physical 17, reported by user. Outputs remain disabled.')
"""
        if run(client, f"cd {shlex.quote(remote)} && .venv/bin/python -c " + shlex.quote(setup), 20):
            return 1
        print("Starting five DHT22 requests, with 2.2 seconds between requests.", flush=True)
        code = run(client, f"cd {shlex.quote(remote)} && .venv/bin/python test_hardware.py dht22 --config hardware.dht-test.json --wiring-confirmed --samples 5 --report dht22-first-test.json", 45)
        with client.open_sftp() as sftp:
            target = source.parent / "docs/research/pi4-preflight/dht22-first-test.json"
            sftp.get(remote + "/dht22-first-test.json", str(target))
        return code
    finally:
        client.close()


if __name__ == "__main__":
    sys.exit(main())
