"""Enable I2C1 only, probe two SSD1306 addresses, show a bounded pattern."""
import argparse
import getpass
from pathlib import Path
import shlex
import sys
import paramiko
from run_preflight_ssh import FirstUsePolicy
from prepare_component_tests_ssh import run


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='10.208.103.142')
    parser.add_argument('--repeat', action='store_true', help='Repeat the existing OLED test for 30 seconds without changing interfaces')
    args = parser.parse_args()
    secret = getpass.getpass('Pi SSH password (not saved): ')
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    remote = '/home/manoj/smart_home_preflight_20261117T141533Z'
    try:
        client.connect(args.host, username='manoj', password=secret,
                       look_for_keys=False, allow_agent=False, timeout=12, auth_timeout=15)
        if args.repeat:
            del secret
            print('Repeating the OLED pattern for 30 seconds; interfaces remain unchanged.', flush=True)
            code = run(client, f'cd {shlex.quote(remote)} && .venv/bin/python test_hardware.py oled --config hardware.oled-test.json --wiring-confirmed --seconds 30 --report oled-repeat-test.json', 45)
            with client.open_sftp() as sftp:
                target = Path(__file__).resolve().parent.parent / 'docs/research/pi4-preflight/oled-repeat-test.json'
                sftp.get(remote + '/oled-repeat-test.json', str(target))
            return code
        wheel = next((Path(__file__).resolve().parent / 'vendor').glob('adafruit_circuitpython_framebuf-*.whl'))
        with client.open_sftp() as sftp:
            sftp.put(str(wheel), remote + '/vendor/' + wheel.name)
        if run(client, f'cd {shlex.quote(remote)} && .venv/bin/python -m pip install --no-index --no-deps vendor/{wheel.name}', 30):
            return 1
        print('Enabling I2C1 only. SPI and output GPIO configurations are unchanged.', flush=True)
        command = "sudo -S -p '' raspi-config nonint do_i2c 0"
        stdin, stdout, stderr = client.exec_command(command, timeout=30)
        stdin.write(secret + '\n')
        stdin.flush()
        stdin.channel.shutdown_write()
        print(stdout.read().decode(errors='replace'), end='', flush=True)
        err = stderr.read().decode(errors='replace')
        if err:
            print(err, end='', flush=True)
        enable_code = stdout.channel.recv_exit_status()
        del secret
        if enable_code:
            print('I2C enable failed; no display test was attempted.', flush=True)
            return 1
        probe = """import pathlib,time,json,sys
for _ in range(10):
 if pathlib.Path('/dev/i2c-1').exists():break
 time.sleep(.5)
if not pathlib.Path('/dev/i2c-1').exists():
 print('I2C1 device not present; reboot required before display testing. No reboot performed.');sys.exit(3)
import board,busio
bus=busio.I2C(board.SCL,board.SDA)
found=[]
try:
 deadline=time.monotonic()+3
 while not bus.try_lock():
  if time.monotonic()>deadline:raise TimeoutError('I2C lock timeout')
  time.sleep(.01)
 try:
  for address in (0x3c,0x3d):
   try:bus.writeto(address,b'');found.append(address)
   except OSError:pass
 finally:bus.unlock()
finally:bus.deinit()
result={'probed_addresses':['0x3c','0x3d'],'acknowledged':[hex(a) for a in found]}
pathlib.Path('oled-address-probe.json').write_text(json.dumps(result,indent=2))
print(json.dumps(result))
if len(found)!=1:print('No single SSD1306 candidate; no display pattern sent.');sys.exit(4)
cfg=json.loads(pathlib.Path('hardware.example.json').read_text())
cfg['oled'].update(wiring_verified=True,address=hex(found[0]))
pathlib.Path('hardware.oled-test.json').write_text(json.dumps(cfg,indent=2))
"""
        code = run(client, f'cd {shlex.quote(remote)} && .venv/bin/python -c ' + shlex.quote(probe), 30)
        if code == 0:
            print('OLED pattern will be visible for 15 seconds, then clear.', flush=True)
            code = run(client, f'cd {shlex.quote(remote)} && .venv/bin/python test_hardware.py oled --config hardware.oled-test.json --wiring-confirmed --seconds 15 --report oled-first-test.json', 35)
        local = Path(__file__).resolve().parent.parent / 'docs/research/pi4-preflight'
        with client.open_sftp() as sftp:
            for name in ('oled-address-probe.json','oled-first-test.json'):
                try:sftp.get(remote + '/' + name,str(local / name))
                except OSError:pass
        return code
    finally:
        client.close()


if __name__ == '__main__':
    sys.exit(main())
