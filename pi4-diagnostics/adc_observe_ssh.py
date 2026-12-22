"""Record a bounded raw ADC observation after a user-applied light change."""
import argparse
import getpass
import json
from pathlib import Path
import shlex
import sys
import paramiko
from run_preflight_ssh import FirstUsePolicy


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('phase',choices=['covered','uncovered','baseline','gas-ambient'])
    args=parser.parse_args()
    secret=getpass.getpass('Pi SSH password (not saved): ')
    client=paramiko.SSHClient();client.load_system_host_keys();client.set_missing_host_key_policy(FirstUsePolicy())
    remote='/home/manoj/smart_home_preflight_20261117T141533Z'
    name=f'adc-{args.phase}.json'
    try:
        client.connect('10.208.103.142',username='manoj',password=secret,look_for_keys=False,allow_agent=False,timeout=12,auth_timeout=15)
        del secret
        count,interval=(20,1.0) if args.phase=='gas-ambient' else (10,0.5)
        print(f'Recording {args.phase} state for approximately {count*interval:g} seconds. ADC channel identity is not established.',flush=True)
        command=f'cd {shlex.quote(remote)} && .venv/bin/python test_hardware.py adc --config hardware.adc-test.json --wiring-confirmed --samples {count} --interval {interval} --report {name} > adc-{args.phase}-output.log'
        _,stdout,stderr=client.exec_command(command,timeout=45)
        stdout.read();error=stderr.read().decode(errors='replace');code=stdout.channel.recv_exit_status()
        if error:print(error,flush=True)
        local=Path(__file__).resolve().parent.parent/'docs/research/pi4-preflight'/name
        with client.open_sftp() as sftp:sftp.get(remote+'/'+name,str(local))
        result=json.loads(local.read_text())
        print(json.dumps({'phase':args.phase,'status':result['status'],'summary':result.get('summary'),'report':str(local)},indent=2))
        return code
    finally:client.close()


if __name__=='__main__':sys.exit(main())
