"""Prepare isolated test libraries; do not enable buses or drive GPIO."""
import getpass
from pathlib import Path
import shlex
import sys
import time

import paramiko
from run_preflight_ssh import FirstUsePolicy


def run(client, command, timeout=240):
    _, stdout, _ = client.exec_command(command, get_pty=True, timeout=timeout)
    channel = stdout.channel
    deadline = time.monotonic() + timeout
    while not channel.exit_status_ready() or channel.recv_ready():
        if channel.recv_ready():
            print(channel.recv(8192).decode(errors="replace"), end="", flush=True)
        elif time.monotonic() > deadline:
            channel.close()
            raise TimeoutError("Remote command timed out")
        else:
            time.sleep(0.1)
    return channel.recv_exit_status()


def main():
    password = getpass.getpass("Pi SSH password (not saved): ")
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    try:
        client.connect("10.50.99.142", username="manoj", password=password,
                       look_for_keys=False, allow_agent=False, timeout=12, auth_timeout=15)
        del password
        print("Read-only device/configuration checks:", flush=True)
        probe = """import json, pathlib, subprocess, shutil, os
p=pathlib.Path('/boot/firmware/config.txt')
print(json.dumps({'interface_config_lines': [x for x in p.read_text().splitlines() if any(s in x for s in ('dtparam=i2c','dtparam=spi','dtoverlay'))] if p.exists() else [],'groups':subprocess.check_output(['id','-nG'],text=True).strip()},indent=2))
for cmd in (['pinctrl','get','2-4'],['vcgencmd','get_throttled'],['vcgencmd','measure_temp']):
 if shutil.which(cmd[0]):
  print(' '.join(cmd)); r=subprocess.run(cmd,capture_output=True,text=True,timeout=10); print(r.stdout); print(r.stderr)
"""
        if run(client, "python3 -c " + shlex.quote(probe), 30):
            return 1
        remote = "/home/manoj/smart_home_preflight_20261117T141533Z"
        print("Creating a dedicated venv and installing sensor/display libraries. No buses are enabled.", flush=True)
        cmd = (f"cd {shlex.quote(remote)} && python3 -m venv --system-site-packages .venv && "
               ".venv/bin/python -m pip install --disable-pip-version-check -r requirements.txt")
        code = run(client, cmd)
        print(f"Library preparation exit code: {code}", flush=True)
        if code == 0:
            code = run(client, f"cd {shlex.quote(remote)} && .venv/bin/python test_hardware.py preflight --report prepared-preflight.json", 30)
            with client.open_sftp() as sftp:
                target = Path(__file__).resolve().parent.parent / "docs/research/pi4-preflight/prepared-preflight.json"
                sftp.get(remote + "/prepared-preflight.json", str(target))
        return code
    finally:
        client.close()


if __name__ == "__main__":
    sys.exit(main())
