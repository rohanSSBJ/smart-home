"""Install and launch the OLED demo in a detached process on the Pi."""
import argparse
import getpass
import json
from pathlib import Path
import shlex
import paramiko
from run_preflight_ssh import FirstUsePolicy

LAUNCH = r'''
import json,os,pathlib,subprocess,time
base=pathlib.Path.cwd()
pidfile=base/'oled-demo.pid'
if pidfile.exists():
 pid=int(pidfile.read_text())
 command=pathlib.Path(f'/proc/{pid}/cmdline')
 if command.exists() and b'oled_demo.py' in command.read_bytes():
  raise RuntimeError('OLED demo is already running, PID '+str(pid))
statusfile=base/'oled-demo-status.json'
statusfile.unlink(missing_ok=True)
with (base/'oled-demo.log').open('ab') as log:
 process=subprocess.Popen([str(base/'.venv/bin/python'),'-u',str(base/'oled_demo.py')],cwd=base,stdout=log,stderr=log,stdin=subprocess.DEVNULL,start_new_session=True)
pidfile.write_text(str(process.pid)+'\n')
deadline=time.monotonic()+22
while time.monotonic()<deadline:
 if process.poll() is not None:
  raise RuntimeError((base/'oled-demo.log').read_text()[-4000:])
 if statusfile.exists():
  status=json.loads(statusfile.read_text())
  if status['temperature_c'] is not None and status['frame']>=2:break
 time.sleep(1)
if not statusfile.exists():raise RuntimeError('No live OLED status was produced')
print(json.dumps({'pid':process.pid,'live':json.loads(statusfile.read_text())},indent=2))
'''


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='10.222.242.142')
    args = parser.parse_args()
    secret = getpass.getpass('Pi SSH password (not saved): ')
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    local = Path(__file__).resolve().parent
    remote = '/home/manoj/smart_home_preflight_20261117T141533Z'
    try:
        client.connect(args.host, username='manoj', password=secret,
                       look_for_keys=False, allow_agent=False, timeout=12, auth_timeout=15)
        del secret
        with client.open_sftp() as sftp:
            sftp.put(str(local/'oled_demo.py'), remote+'/oled_demo.py')
            sftp.put(str(local/'vendor/font5x8.bin'), remote+'/font5x8.bin')
        _, stdout, stderr = client.exec_command(
            f'cd {shlex.quote(remote)} && .venv/bin/python -c '+shlex.quote(LAUNCH), timeout=35)
        output = stdout.read().decode(errors='replace')
        error = stderr.read().decode(errors='replace')
        print(output + error, flush=True)
        code = stdout.channel.recv_exit_status()
        if not code:
            result = json.loads(output)
            (local.parent/'docs/research/pi4-preflight/oled-demo-launch.json').write_text(
                json.dumps(result, indent=2)+'\n', encoding='utf-8')
        return code
    finally:
        client.close()


if __name__ == '__main__':
    raise SystemExit(main())
