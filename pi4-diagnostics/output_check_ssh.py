"""Inspect candidate relay/buzzer GPIOs without driving them."""
import argparse
import getpass
import json
from pathlib import Path
import shlex
import paramiko
from run_preflight_ssh import FirstUsePolicy

PROBE = r'''
import glob,json,pathlib,subprocess
result={'outputs_activated':False,'configuration_files':[]}
for name in glob.glob('hardware*.json'):
 try:
  cfg=json.loads(pathlib.Path(name).read_text())
  result['configuration_files'].append({'name':name,'relay':cfg.get('relay'),'buzzer':cfg.get('buzzer')})
 except (OSError,ValueError):pass
proc=subprocess.run(['pinctrl','get','16,20'],capture_output=True,text=True,timeout=5)
result['pin_state']={'stdout':proc.stdout,'stderr':proc.stderr,'returncode':proc.returncode}
print(json.dumps(result,indent=2))
'''


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--host',default='10.222.242.142')
    args=parser.parse_args()
    secret=getpass.getpass('Pi SSH password (not saved): ')
    client=paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    remote='/home/manoj/smart_home_preflight_20261117T141533Z'
    try:
        client.connect(args.host,username='manoj',password=secret,
                       look_for_keys=False,allow_agent=False,timeout=12,auth_timeout=15)
        del secret
        _,stdout,stderr=client.exec_command(f'cd {shlex.quote(remote)} && .venv/bin/python -c '+shlex.quote(PROBE),timeout=20)
        output=stdout.read().decode(errors='replace')
        error=stderr.read().decode(errors='replace')
        print(output+error,flush=True)
        code=stdout.channel.recv_exit_status()
        if not code:
            result=json.loads(output)
            path=Path(__file__).resolve().parent.parent/'docs/research/pi4-preflight/output-readonly-check.json'
            path.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
        return code
    finally:client.close()


if __name__=='__main__':
    raise SystemExit(main())
