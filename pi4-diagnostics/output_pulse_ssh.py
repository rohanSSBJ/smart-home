"""Brief unloaded output tests on explicitly user-confirmed ULN2003 input routes."""
import argparse
import getpass
import json
from pathlib import Path
import shlex
import paramiko
from run_preflight_ssh import FirstUsePolicy

PROBE = r'''
import json,pathlib,signal,sys,time
from gpiozero import DigitalOutputDevice
duration=float(sys.argv[1])
if not .05 <= duration <= 2:raise ValueError('Pulse duration outside allowed range')
def interrupt(signum,frame):raise KeyboardInterrupt
signal.signal(signal.SIGTERM,interrupt)
model=pathlib.Path('/proc/device-tree/model').read_bytes().decode().strip('\x00')
if 'Raspberry Pi 4' not in model:raise RuntimeError('Expected the previously tested Pi 4')
records=[]
for name,bcm,physical in [('relay',16,36),('buzzer',20,38)]:
 device=DigitalOutputDevice(bcm,active_high=True,initial_value=False)
 try:
  time.sleep(.3)
  print(name.upper()+': pulse starting',flush=True)
  device.on()
  time.sleep(duration)
 finally:
  try:device.off()
  finally:device.close()
 print(name.upper()+': pulse finished, commanded LOW',flush=True)
 records.append({'component':name,'bcm':bcm,'physical_pin':physical,'pulse_seconds':duration,'active_high':True,'status':'PULSE_SENT_OBSERVATION_REQUIRED'})
 if name=='relay':time.sleep(3)
result={'status':'PULSES_SENT_OBSERVATION_REQUIRED','outputs':records,
        'basis':'User confirmed Pi36 to J11A1 RLY and Pi38 to J11A1 BUZ, relay contacts empty. ULN2003 driver visible in supplied photograph.',
        'driver_supply_verified':False,'relay_contact_switching_verified':False,
        'note':'Successful GPIO commands do not prove sound, coil actuation or contact operation. No driver supply jumper was changed.'}
pathlib.Path('output-pulse-test.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result),flush=True)
'''


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--host',default='10.222.242.142')
    parser.add_argument('--pulse-seconds',type=float,default=.5)
    parser.add_argument('--wiring-confirmed',action='store_true')
    parser.add_argument('--contacts-empty',action='store_true')
    args=parser.parse_args()
    if not .05 <= args.pulse_seconds <= 2:
        parser.error('Pulse duration must be between 0.05 and 2 seconds.')
    if not (args.wiring_confirmed and args.contacts_empty):
        parser.error('Explicitly confirmed direct control wiring and empty load terminals are required.')
    secret=getpass.getpass('Pi SSH password (not saved): ')
    client=paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    remote='/home/manoj/smart_home_preflight_20261117T141533Z'
    try:
        client.connect(args.host,username='manoj',password=secret,
                       look_for_keys=False,allow_agent=False,timeout=12,auth_timeout=15)
        del secret
        _,stdout,stderr=client.exec_command(f'cd {shlex.quote(remote)} && .venv/bin/python -u -c '+shlex.quote(PROBE)+' '+str(args.pulse_seconds),timeout=20)
        for line in stdout:print(line,end='',flush=True)
        error=stderr.read().decode(errors='replace')
        if error:print(error,flush=True)
        code=stdout.channel.recv_exit_status()
        if not code:
            local=Path(__file__).resolve().parent.parent/'docs/research/pi4-preflight/output-pulse-test.json'
            with client.open_sftp() as sftp:sftp.get(remote+'/output-pulse-test.json',str(local))
        return code
    finally:client.close()


if __name__=='__main__':
    raise SystemExit(main())
