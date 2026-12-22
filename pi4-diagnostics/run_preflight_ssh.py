"""Operator-side transfer/preflight helper; password is read without echo."""
import base64
from datetime import datetime, timezone
import getpass
import hashlib
import json
from pathlib import Path
import shlex
import sys

import paramiko


class FirstUsePolicy(paramiko.MissingHostKeyPolicy):
    def missing_host_key(self, client, hostname, key):
        fingerprint = base64.b64encode(hashlib.sha256(key.asbytes()).digest()).decode().rstrip("=")
        print(f"First-use SSH host key: {key.get_name()} SHA256:{fingerprint}", flush=True)
        client.get_host_keys().add(hostname, key.get_name(), key)


def main():
    host = "10.50.99.142"
    username = "manoj"
    password = getpass.getpass("Pi SSH password (not saved): ")
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    try:
        client.connect(host, username=username, password=password, look_for_keys=False,
                       allow_agent=False, timeout=12, auth_timeout=15, banner_timeout=15)
        del password
        source = Path(__file__).resolve().parent
        stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        with client.open_sftp() as sftp:
            home = sftp.normalize(".")
            remote = f"{home}/smart_home_preflight_{stamp}"
            sftp.mkdir(remote, mode=0o700)
            for name in ("test_hardware.py", "hardware.example.json", "requirements.txt", "README.md"):
                sftp.put(str(source / name), f"{remote}/{name}")
        command = f"cd {shlex.quote(remote)} && python3 test_hardware.py preflight --report preflight.json"
        print(f"Connected. Uploaded diagnostic files to {remote}", flush=True)
        print("Running software-only preflight; no hardware command will be issued.", flush=True)
        _, stdout, stderr = client.exec_command(command, timeout=45)
        output = stdout.read().decode(errors="replace")
        errors = stderr.read().decode(errors="replace")
        code = stdout.channel.recv_exit_status()
        print(output, end="", flush=True)
        if errors:
            print(errors, file=sys.stderr, flush=True)
        destination = source.parent / "docs" / "research" / "pi4-preflight"
        destination.mkdir(parents=True, exist_ok=True)
        with client.open_sftp() as sftp:
            sftp.get(f"{remote}/preflight.json", str(destination / f"{stamp}.json"))
        print(json.dumps({"remote_directory": remote, "exit_code": code,
                          "local_report": str(destination / f"{stamp}.json")}))
        return code
    finally:
        client.close()


if __name__ == "__main__":
    raise SystemExit(main())
