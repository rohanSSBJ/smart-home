"""Enable the live OLED display at boot and validate fresh readings after restart."""
import argparse
import getpass
import json
from pathlib import Path
import shlex
import time

import paramiko
from run_preflight_ssh import FirstUsePolicy

REMOTE = '/home/manoj/smart_home_preflight_20261117T141533Z'


def execute(client, command, secret=None):
    stdin, stdout, stderr = client.exec_command(command, timeout=35)
    if secret is not None:
        stdin.write(secret + '\n')
        stdin.flush()
        stdin.channel.shutdown_write()
    output = stdout.read().decode(errors='replace')
    error = stderr.read().decode(errors='replace')
    if stdout.channel.recv_exit_status():
        raise RuntimeError(output + error)
    return output


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='10.222.242.142')
    args = parser.parse_args()
    secret = getpass.getpass('Pi SSH password (not saved): ')
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    local = Path(__file__).resolve().parent
    try:
        client.connect(args.host, username='manoj', password=secret,
                       look_for_keys=False, allow_agent=False, timeout=12, auth_timeout=15)
        with client.open_sftp() as sftp:
            for name in ('oled_demo.py', 'autohome-oled.service'):
                sftp.put(str(local / name), REMOTE + '/' + name)
            sftp.put(str(local / 'vendor/font5x8.bin'), REMOTE + '/font5x8.bin')
        execute(client, 'sudo -S -p "" install -m 0644 ' + shlex.quote(REMOTE + '/autohome-oled.service') + ' /etc/systemd/system/autohome-oled.service', secret)
        execute(client, 'sudo -S -p "" systemctl daemon-reload', secret)
        # Stop only our old detached process, identified by its exact script path.
        stop_old = """import os,pathlib,signal,time
p=pathlib.Path('oled-demo.pid')
if p.exists():
 pid=int(p.read_text())
 cmd=pathlib.Path(f'/proc/{pid}/cmdline')
 if cmd.exists() and str(pathlib.Path('oled_demo.py').resolve()).encode() in cmd.read_bytes().split(b'\\x00'):
  os.kill(pid,signal.SIGTERM)
  deadline=time.monotonic()+10
  while cmd.exists() and time.monotonic()<deadline:time.sleep(.2)
  if cmd.exists():raise RuntimeError('Old OLED process did not stop')
 p.unlink()
"""
        execute(client, f'cd {shlex.quote(REMOTE)} && .venv/bin/python -c ' + shlex.quote(stop_old))
        execute(client, 'sudo -S -p "" systemctl enable --now autohome-oled.service', secret)
        print('Boot service enabled. Verifying restart and fresh live readings.', flush=True)
        execute(client, 'sudo -S -p "" systemctl restart autohome-oled.service', secret)
        del secret
        check = """import json,pathlib,time
p=pathlib.Path('oled-demo-status.json')
deadline=time.monotonic()+25
while time.monotonic()<deadline:
 if p.exists():
  state=json.loads(p.read_text())
  if time.time()-state['updated_epoch']<3 and state['temperature_c'] is not None and state['frame']>=2:
   print(json.dumps(state));break
 time.sleep(1)
else:raise RuntimeError('Fresh sensor readings unavailable after service restart')
"""
        live = json.loads(execute(client, f'cd {shlex.quote(REMOTE)} && .venv/bin/python -c ' + shlex.quote(check)))
        service = execute(client, 'systemctl show autohome-oled.service --property=ActiveState,SubState,UnitFileState,MainPID,NRestarts')
        result = {'service': service, 'live': live, 'verified_by': 'Service enablement, restart and fresh sensor readings', 'reboot_performed': False}
        print(json.dumps(result, indent=2), flush=True)
        (local.parent / 'docs/research/pi4-preflight/oled-service-install.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    finally:
        client.close()


if __name__ == '__main__':
    main()
