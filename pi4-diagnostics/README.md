# Pi 4 component diagnostics

Copy this entire folder to the Pi 4. This is a terminal diagnostic tool, not home-automation firmware or a dashboard. It tests one component per command and writes a JSON report.

**Current trainer wiring is unresolved. Do not power the wired assembly merely to run these tests.** Pi pin functions do not establish J16/J16A1, gas/ADC, OLED, ribbon or driver connectivity. A script cannot detect an electrical short before power is applied, or establish a safe signal voltage. Supply and header mapping must be established first. To run software-only preflight now, disconnect the trainer from the Pi (power off before unplugging wiring), then boot the Pi by itself.

## 1. Transfer from Windows

In PowerShell, replace `YOUR_USER` and `YOUR_PI4_HOST` with your working SSH details:

```powershell
scp -r "C:\Users\rohan\Desktop\smart_home\pi4-diagnostics" YOUR_USER@YOUR_PI4_HOST:~/
ssh YOUR_USER@YOUR_PI4_HOST
```

No credentials or SSH destination are stored in this package. The assistant has not connected to or run code on your Pi.

## 2. Run preflight first — no additional packages needed

On the Pi:

```bash
cd ~/pi4-diagnostics
python3 test_hardware.py preflight --report preflight.json
```

Preflight reads model/OS/Python/package information and lists existing device files. It does not import hardware drivers, open GPIO, scan I2C addresses or send SPI traffic. It can also run on a non-Pi computer for a software report. Missing device nodes usually mean interfaces are disabled or unsupported; their presence is not a sensor test.

## 3. Prepare dependencies once wiring is ready for later tests

These commands target Raspberry Pi OS on Pi 4:

```bash
sudo apt update
sudo apt install -y python3-venv python3-pip python3-dev python3-lgpio python3-rpi.gpio build-essential
python3 -m venv --system-site-packages .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Use `sudo raspi-config` → Interface Options to enable SPI for the ADC and I2C for the OLED, when needed. Reboot if prompted. The user should have permission for the GPIO/I2C/SPI device nodes (normally the `gpio`, `i2c` and `spi` groups). Log out/in after any group-membership change. Don't run the program with sudo as a substitute for fixing permissions.

No setup script automatically enables buses, edits boot configuration, upgrades the OS or changes GPIO settings. Library versions have compatible major-version bounds; actual Pi OS/kernel compatibility still needs a Pi-side check.

## 4. Fill only established mappings

```bash
cp hardware.example.json hardware.json
nano hardware.json
```

All hardware sections start with `wiring_verified: false`. Keep unresolved sections false. For a component you have independently mapped, set its actual values and only then change its section to true. `--wiring-confirmed` is a separate per-run acknowledgement; it does not electrically verify the hardware.

- **Pin numbers are BCM GPIO numbers, not physical header positions.** A supply post never goes in a `bcm` field. The earlier diagram's GPIO4 DHT choice was a proposal, not a confirmed trainer mapping. Do not copy it into the configuration unless established on the physical circuit.
- `dht22.bcm`: actual DHT data GPIO. The library drives a request pulse, then reads the response. Use `use_pulseio=False` on this Linux implementation; readings are spaced by at least 2.2 seconds.
- `adc.bus/device`: SPI0 only. Device 0 uses CE0 (BCM8), device 1 uses CE1 (BCM7). Confirm the actual chip select, ADC supply/reference, input scaling and Pi-safe MISO voltage first. `channels` must contain only established channel numbers. Remove unknown entries rather than guessing them. Leave `vref: null` for raw readings only; set a known reference to estimate ADC input voltage. No ppm, AQI, lux or gas alarm threshold is inferred.
- `oled.address`: confirmed SSD1306 I2C address as `"0x3c"` or `"0x3d"`. Width is 128; height is 32 or 64. The test uses Pi I2C1 (BCM2 SDA, BCM3 SCL), sends a pattern, then clears it. It does not scan unknown devices or infer an address from the model.
- `relay/buzzer/led1/led2`: actual driver-input GPIO and `active_high` boolean. Do not connect a relay coil directly to GPIO. Keep relay NO/COM/NC unloaded. A passive buzzer may only click with this brief DC test; the result won't establish its type.
- `sw1/sw2`: actual input GPIO and `pull_up` boolean matching the circuit. Pull-up means an active-low switch to ground; pull-down means an active-high switch to a Pi-safe logic voltage. Do not use this test until the switch circuit is identified.

The program rejects pin conflicts between verified GPIO functions and its fixed SPI0/I2C1 pins. This is a software configuration check, not a PCB netlist check.

## 5. Run one test at a time, after its wiring is confirmed

Only run the command for the section you configured. Do not paste this entire block as an automatic test sequence:

```bash
python test_hardware.py dht22 --wiring-confirmed --report dht22.json
python test_hardware.py adc --wiring-confirmed --samples 10 --report adc.json
python test_hardware.py oled --wiring-confirmed --seconds 8 --report oled.json
python test_hardware.py sw1 --wiring-confirmed --seconds 15 --report sw1.json
python test_hardware.py led1 --wiring-confirmed --confirm-output --report led1.json
python test_hardware.py buzzer --wiring-confirmed --confirm-output --report buzzer.json
python test_hardware.py relay --wiring-confirmed --confirm-output --pulse-seconds 0.5 --report relay.json
```

`sw2` and `led2` work the same way. No `all` command is provided: sensor reads, bus transfers and output activation have different electrical prerequisites.

Press Ctrl+C to stop. Output cleanup attempts to set the chosen driver inactive before releasing the GPIO; power loss, SIGKILL, interpreter crashes and unknown external hardware bias can defeat software cleanup. This is not a hardware interlock. Relay output is limited to one pulse of at most two seconds; the inactive polarity must be known first.

## 6. Interpret and share the report

| Status | Meaning |
| --- | --- |
| `SOFTWARE_CHECK_ONLY` | Pi/software information collected; no component tested |
| `BLOCKED_CONFIGURATION` | No test started; acknowledgement/mapping/configuration missing or conflicting |
| `READINGS_RECEIVED` | Plausible DHT data received; not proof of calibration |
| `NO_VALID_READINGS` | No usable DHT response; investigate mapping/power/pull-up/dependencies without trying arbitrary pins |
| `RAW_SAMPLES_ONLY` | ADC transfers completed; inspect per-channel notes. Constant 0/1023 is inconclusive, not a passed sensor test |
| `OBSERVATION_REQUIRED` | Commands sent; visually confirm OLED/LED or physically observe relay/buzzer response |
| `TRANSITIONS_RECEIVED` | Switch input changed during the observation window |
| `INCONCLUSIVE` | No switch transition observed |
| `TEST_ERROR` / `MISSING_DEPENDENCY` | See the report error and hint |

Exit code 0 means the requested operation completed, **not that the assembly is electrically verified or every component passed**. Exit 1 is a runtime/read/dependency/report failure, 2 is a configuration/CLI block, and 130 is interruption. Reports overwrite the selected report path, so use separate names as above. Preserve the reports and describe what you physically observed. For the gas sensor, use normal ambient observations; don't release gas or use a flame to force a response.

Download a report from Windows with:

```powershell
scp YOUR_USER@YOUR_PI4_HOST:~/pi4-diagnostics/preflight.json .
```

## References and validation limits

- [Raspberry Pi interface configuration](https://www.raspberrypi.com/documentation/computers/configuration.html)
- [Adafruit Linux/venv setup](https://learn.adafruit.com/circuitpython-on-raspberrypi-linux/installing-circuitpython-on-raspberry-pi)
- [DHT library usage](https://docs.circuitpython.org/projects/dht/en/latest/)
- [SSD1306 library example](https://docs.circuitpython.org/projects/ssd1306/en/latest/examples.html)
- [gpiozero output API and BCM numbering](https://gpiozero.readthedocs.io/en/stable/api_output.html)
- [spidev API](https://pypi.org/project/spidev/)
- [Microchip MCP3008 data sheet](https://ww1.microchip.com/downloads/aemDocuments/documents/MSLD/ProductDocuments/DataSheets/MCP3004-MCP3008-Data-Sheet-DS20001295.pdf)

Development checks use mocked hardware to test configuration blocks, ADC decoding, transient DHT errors and cleanup on failure/interruption. They do not test physical Pi GPIO, sensor timing, power or this trainer board. Run them with `python3 -m unittest discover -s tests -v`.
