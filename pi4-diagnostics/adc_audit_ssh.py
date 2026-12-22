"""Read SPI configuration and collect bounded raw MCP3008 packets; no OLED writes."""
import argparse
import getpass
import json
from pathlib import Path
import shlex
import paramiko
from run_preflight_ssh import FirstUsePolicy

PROBE = r'''
import glob,json,pathlib,subprocess,time,statistics
import spidev
cfg=json.loads(pathlib.Path('hardware.adc-test.json').read_text())['adc']
result={'adc_config':cfg,'spi_nodes':glob.glob('/dev/spidev*'),
        'power_reference_measured':False,'sensor_identity_verified':False}
for name,command in [('pinmux',['pinctrl','get','8-11']),('throttled',['vcgencmd','get_throttled'])]:
 try:
  proc=subprocess.run(command,capture_output=True,text=True,timeout=5)
  result[name]={'stdout':proc.stdout,'stderr':proc.stderr,'returncode':proc.returncode}
 except (OSError,subprocess.TimeoutExpired) as exc:result[name]={'error':str(exc)}
spi=spidev.SpiDev()
packets=[]
try:
 spi.open(cfg['bus'],cfg['device'])
 spi.mode=0
 spi.max_speed_hz=cfg['speed_hz']
 for sample in range(8):
  for channel in range(8):
   command=[1,(8+channel)<<4,0]
   transmitted=list(command)
   rx=spi.xfer2(command)
   packets.append({'sample':sample,'channel':channel,'tx':transmitted,'rx':list(rx),'raw':((rx[1]&3)<<8)|rx[2]})
  time.sleep(.25)
finally:spi.close()
result['packets']=packets
result['summary']={f'CH{c}':{'min':min(v),'max':max(v),'mean':statistics.mean(v),'samples':v} for c in range(8) for v in [[p['raw'] for p in packets if p['channel']==c]]}
result['status']='RAW_ADC_AUDIT_ONLY'
pathlib.Path('adc-audit.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
'''


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--host',default='10.222.242.142')
    parser.add_argument('--phase',choices=['baseline','ch2-ground','ldr-disconnected'],default='baseline')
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
        _,stdout,stderr=client.exec_command(f'cd {shlex.quote(remote)} && .venv/bin/python -c '+shlex.quote(PROBE),timeout=30)
        output=stdout.read().decode(errors='replace')
        error=stderr.read().decode(errors='replace')
        code=stdout.channel.recv_exit_status()
        if error:print(error,flush=True)
        if code:
            print(output,flush=True)
            return code
        result=json.loads(output)
        local=Path(__file__).resolve().parent.parent/f'docs/research/pi4-preflight/adc-audit-{args.phase}.json'
        result['phase']=args.phase
        local.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
        print(json.dumps({k:v for k,v in result.items() if k!='packets'},indent=2))
        return code
    finally:client.close()


if __name__=='__main__':
    raise SystemExit(main())
