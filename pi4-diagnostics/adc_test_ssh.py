"""Enable the traced SPI0 connection and collect eight raw ADC channels."""
import getpass
from pathlib import Path
import shlex
import sys
import paramiko
from run_preflight_ssh import FirstUsePolicy
from prepare_component_tests_ssh import run


def main():
    secret = getpass.getpass('Pi SSH password (not saved): ')
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    remote = '/home/manoj/smart_home_preflight_20261117T141533Z'
    try:
        client.connect('10.208.103.142', username='manoj', password=secret,
                       look_for_keys=False, allow_agent=False, timeout=12, auth_timeout=15)
        stdin, stdout, stderr = client.exec_command("sudo -S -p '' raspi-config nonint do_spi 0", timeout=30)
        stdin.write(secret + '\n'); stdin.flush(); stdin.channel.shutdown_write()
        del secret
        print(stdout.read().decode(errors='replace'),end='',flush=True)
        print(stderr.read().decode(errors='replace'),end='',flush=True)
        if stdout.channel.recv_exit_status():
            print('SPI enable failed; no ADC transfers sent.');return 1
        setup = """import pathlib,json,time,sys
for _ in range(10):
 if pathlib.Path('/dev/spidev0.0').exists():break
 time.sleep(.5)
print('SPI nodes:',[str(p) for p in pathlib.Path('/dev').glob('spidev*')])
if not pathlib.Path('/dev/spidev0.0').exists():
 print('SPI0 CE0 device missing; no transfer sent. Reboot or overlay review may be needed.');sys.exit(3)
cfg=json.loads(pathlib.Path('hardware.example.json').read_text())
cfg['adc'].update(wiring_verified=True,bus=0,device=0,vref=None,channels={f'CH{i}':i for i in range(8)})
pathlib.Path('hardware.adc-test.json').write_text(json.dumps(cfg,indent=2))
print('SPI mapping traced by user: physical 19 MOSI / 21 MISO / 23 SCLK / 24 CE0. Raw channels only; sensor allocation and VREF unknown.')
"""
        code=run(client,f'cd {shlex.quote(remote)} && .venv/bin/python -c '+shlex.quote(setup),20)
        if code:return code
        code=run(client,f'cd {shlex.quote(remote)} && .venv/bin/python test_hardware.py adc --config hardware.adc-test.json --wiring-confirmed --samples 10 --interval 0.5 --report adc-first-test.json',25)
        with client.open_sftp() as sftp:
            target=Path(__file__).resolve().parent.parent/'docs/research/pi4-preflight/adc-first-test.json'
            sftp.get(remote+'/adc-first-test.json',str(target))
        return code
    finally:
        client.close()


if __name__=='__main__':
    sys.exit(main())
