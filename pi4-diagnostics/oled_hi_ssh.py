"""Send the greeting to the already-tested OLED over SSH."""
import argparse
import getpass
from pathlib import Path
import shlex
import paramiko
from run_preflight_ssh import FirstUsePolicy


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='10.222.242.142')
    args = parser.parse_args()
    secret = getpass.getpass('Pi SSH password (not saved): ')
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(FirstUsePolicy())
    remote = '/home/manoj/smart_home_preflight_20261117T141533Z'
    try:
        client.connect(args.host, username='manoj', password=secret,
                       look_for_keys=False, allow_agent=False, timeout=12, auth_timeout=15)
        del secret
        with client.open_sftp() as sftp:
            sftp.put(str(Path(__file__).with_name('oled_hi.py')), remote + '/oled_hi.py')
        _, stdout, stderr = client.exec_command(
            f'cd {shlex.quote(remote)} && .venv/bin/python oled_hi.py', timeout=25)
        output = stdout.read().decode(errors='replace')
        error = stderr.read().decode(errors='replace')
        print(output, end='', flush=True)
        if error:
            print(error, end='', flush=True)
        code = stdout.channel.recv_exit_status()
        report = Path(__file__).resolve().parent.parent / 'docs/research/pi4-preflight/oled-hi-result.txt'
        report.write_text(output + error, encoding='utf-8')
        return code
    finally:
        client.close()


if __name__ == '__main__':
    raise SystemExit(main())
