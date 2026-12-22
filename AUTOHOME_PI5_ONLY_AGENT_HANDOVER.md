# AutoHome — Raspberry Pi 5 Only
## Implementation handover for coding + hardware + interactive Three.js wiring documentation

**Document version:** 2.0 — 15 November 2026  
**Primary constraint:** **ONE computing/control board: Raspberry Pi 5.** No ESP32, Arduino, or Raspberry Pi 4 in the build.  
**Deliverable:** A working, locally hosted smart-home prototype plus a carefully modelled, **interactive Three.js 3D hardware/wiring viewer**.  
**Hardware source of truth:** The user's photo of the **TMI-IoT-PRJ-RPi-02 Raspberry Pi trainer board** and an on-site physical continuity/voltage inspection. **Do not invent electrical paths, GPIO mappings, model numbers, or PCB trace connections.**

> **Implementation principle:** Use the Raspberry Pi 5 to read digital sensors and MCP3008 analog data, control trainer-board outputs, run the API/database/automation engine and serve the web UI. The 3D experience is a *digital twin / assembly guide*, not a substitute for an electrically verified schematic.

---

## 1. User-owned equipment (no additional purchases assumed)

| Hardware | Quantity / status | Job | Verification |
|---|---|---|---|
| Raspberry Pi 5 (8 GB) | 1 | Only active controller, backend, database, web app, GPIO | Confirm OS, PSU, storage |
| TMI-IoT-PRJ-RPi-02 trainer PCB | 1, photographed | MQ gas module, DHT-type temperature/humidity sensor, LDR, relay, buzzer, OLED, buttons, LEDs, expansion and analog channels | **Trace all links** |
| MCP3008-family ADC on trainer board | IC appears to read **MCP3008-I/P** in earlier photo | Up to 8 single-ended analog inputs over SPI | Verify actual chip marking, ADC voltage, PCB connection, channel allocation |
| External CO sensor/module | 1 | Carbon monoxide-related monitoring | **Exact part no., voltage and AOUT/DOUT unknown** |
| DS18B20 | 1 | Digital temperature probe | Verify whether bare or pre-resistored module |
| One 4.7 kΩ resistor | 1 | DS18B20 1-Wire pull-up if not already included | Available |
| ADXL335 accelerometer module | 1 | Three analog axes | Confirm pin names, supply level and free ADC inputs |
| 3.3 V Hall sensor module | 1 | Magnet/door-open indication or pulse sensing | Confirm logic voltage and active polarity |
| Jumper wires | Available | Connections | Verify male/female endings, secure fit |
| External Pi display | Available | Kiosk UI, local dashboard and 3D viewer | Confirm HDMI, power, touch cable if required |
| Raspberry Pi 4, ESP32, Arduino | Available but **NOT USED** | No role in this project | Keep disconnected |

**Not required for a software-only / onboard-output demo:** external 5 V fan, LED load, extra relays, extra gas sensors. The relay may be toggled and status displayed **without connecting anything to its high-voltage contacts**. Never use mains electricity in the build or demonstration.

**Important practical prerequisite:** A correctly rated Pi 5 USB-C power supply and OS storage must be available. If the board lacks them, these are genuine blockers; jumper wires do not substitute for them.

---

## 2. Actual trainer board inventory from user's photo

The photographed PCB bears markings **`TMI-IoT-PRJ-RPi-02`**, **`RASPBERRY PI 99-01-24 REV 00`** (printing may vary by reading angle), **`40 PIN FRC`**, **`I2C LINES`**, **`SPI LINES`**, `CH0`–`CH7`-style channel headers, **`OLED`**, `SW1`, `SW2`, **`+3V3`**, **`+5V`** and **`GND`** groups. Visible are:

1. MQ-type gas-sensor breakout in top-left; model **not readable**.
2. Light-dependent resistor (LDR) near upper middle.
3. Relay and 3-position screw terminal near top-right (`COM`, `NO`, `NC` **must be established from the relay/contact labeling or continuity**, not assumed from terminal ordering).
4. Buzzer in upper-right quadrant.
5. DIP IC marked MCP3008-like and analog input headers near centre/upper centre.
6. Two tactile switches `SW1` and `SW2`.
7. Two green LEDs, onboard power indication and other status LEDs.
8. OLED at lower middle; visible `GND`, `VDD`, `SCK/SCL`, `SDA` style module pins.
9. White vented DHT-like sensor on lower right; the exact model must be established.
10. 40-pin FRC connector in the centre-left area, numerous I²C, SPI, GPIO breakouts and power jumpers.
11. Onboard trimmer / potentiometer and additional chips, likely used for conditioning/drive circuits. Their roles must be traced; do not guess.

**Do not incorrectly label the blue trimmer as the DHT sensor** — the vented white component at the lower right is the DHT-type sensor. **Do not claim that the board's resistors protect the Pi's GPIO against 5 V** until tested.

### Wiring verification gates — STOP before energising external wires

- `GATE-A`: Confirm how the board's 40-pin FRC connector mates to the Pi (physical orientation, pin-1 indication, cable type, connector gender). Do **not** push two boards together or attach a ribbon by appearance alone.
- `GATE-B`: Identify all jumpers/power rails and verify whether the trainer requires its own supply, or safely receives supply from the Pi. Never bridge two independently powered 5 V rails.
- `GATE-C`: Establish actual MCP3008 `VDD` and `VREF` (expect 3.3 V in Pi-safe arrangements but **do not assume**); analog inputs must stay within **0–VREF** and other IC absolute limits.
- `GATE-D`: Verify whether ADC is tied to Pi SPI0, which CE pin it uses, and exactly which `CH0–CH7` are already occupied by onboard LDR/MQ/trimmer.
- `GATE-E`: Verify the board's DHT GPIO, buzzer GPIO, relay GPIO, button GPIO, LED GPIO and I²C display connection and whether any jumpers must be fitted.
- `GATE-F`: Read the *actual* CO-module marking and datasheet, determine supply, whether it needs conditioning, and whether its output is analog or digital. A generic MQ breakout may require a 5 V heater and output unsafe for a 3.3 V ADC.
- `GATE-G`: Verify if the Hall module is genuinely 3.3 V tolerant, whether its output has onboard pull-up, and its logic polarity.
- `GATE-H`: Determine if there are **at least four available ADC analog channels** for ADXL335 X/Y/Z plus external CO AOUT (if analog). If not, prioritise base AutoHome and use *fewer optional extras*, or assign CO digital output **only if voltage-safe**. Do not pretend all analog signals can use one channel simultaneously.

**If a gate is not passed, the relevant wire in the 3D viewer must have `status: "unverified"` and hardware-driving code must remain disabled for that circuit.**

---

## 3. Design and topology: Pi-only

```mermaid
flowchart TD
    B[Trainer board: MQ / LDR / DHT / Relay / Buzzer / OLED / buttons] -->|Verified 40-pin GPIO / SPI / I2C interface| P[Raspberry Pi 5]
    X[DS18B20 / ADXL335 / Hall / CO module] -->|Pi GPIO or verified trainer MCP3008 ADC| P
    P --> H[Python hardware service: gpiozero/lgpio, spidev, 1-Wire, SMBus]
    H <--> A[FastAPI backend + rules engine]
    A <--> D[(SQLite database)]
    A <--> W[WebSocket + REST]
    W <--> U[Next.js dashboard + Three.js digital twin]
    A --> R[Alert log and relay/buzzer actions]
```

Everything executes **on the Pi 5**. The display opens the local web app in kiosk mode; laptops/phones on the LAN can access the same app. No cloud dependency is required. Do not introduce MQTT, a second SBC, microcontroller firmware or external managed services unless explicitly requested later.

---

## 4. Raspberry Pi 5 reference connector map (BCM GPIO numbering)

This is the **standard Raspberry Pi 40-pin header pinout**, *not proof that the trainer board internally wires its onboard features to those pins*.

| Signal | BCM GPIO | Physical Pi pin | Purpose |
|---|---:|---:|---|
| 3.3 V | — | 1 or 17 | Logic rail; respect power budget |
| 5 V | — | 2 or 4 | Board power only if validated |
| GND | — | 6, 9, 14, 20, 25, 30, 34 or 39 | Common reference |
| I²C1 SDA | GPIO2 | 3 | OLED SDA when connected |
| I²C1 SCL | GPIO3 | 5 | OLED SCL when connected |
| SPI0 MOSI | GPIO10 | 19 | MCP3008 DIN |
| SPI0 MISO | GPIO9 | 21 | MCP3008 DOUT |
| SPI0 SCLK | GPIO11 | 23 | MCP3008 CLK |
| SPI0 CE0 | GPIO8 | 24 | MCP3008 CS **only if board uses CE0** |
| SPI0 CE1 | GPIO7 | 26 | Alternative CS if verified |
| 1-Wire proposal | GPIO4 | 7 | External DS18B20 DQ, only if free |
| Hall input proposal | GPIO17 | 11 | External Hall module OUT, only if free |

**Conflict warning:** Because the 40-pin connector passes Pi signals into the trainer, `GPIO4`, `GPIO17`, I²C, or SPI may already be attached to onboard components. Confirm no contention before assigning a spare line.

**Pi 5 software:** Prefer `gpiozero` with `lgpio`, Linux `spidev` for SPI, and standard Linux 1-Wire; avoid assuming legacy `RPi.GPIO` works unchanged. Use one hardware-access process to avoid pin ownership conflicts.

**Reference docs:** https://www.raspberrypi.com/documentation/computers/raspberry-pi.html ; https://gpiozero.readthedocs.io/en/stable/api_pins.html

---

## 5. Detailed external wiring plan — conditional until hardware gates pass

### 5.1 DS18B20 temperature sensor — simplest additional connection

**Proposed connection assuming GPIO4 is confirmed free and sensor leads are verified:**

| DS18B20 function | Pi connection | Wire designation |
|---|---|---|
| VDD / VCC | 3V3 (physical pin 1 or verified breakout 3.3 V) | Orange |
| GND | GND (physical pin 6 or verified GND breakout) | Black |
| DQ / DATA | GPIO4 (physical pin 7) | Blue |
| **4.7 kΩ resistor** | Between **DQ/DATA and 3.3 V** | Pull-up |

```text
Pi 3V3 (pin 1) ----+---------------------- DS18B20 VDD
                    |
                 [4.7 kΩ]
                    |
Pi GPIO4 (pin 7) ---+---------------------- DS18B20 DATA
Pi GND (pin 6) --------------------------- DS18B20 GND
```

- For a **bare TO-92** sensor, establish its orientation from the manufacturer pin diagram. For a **waterproof probe**, do not rely on wire colour alone; verify the vendor pinout.
- If the sensor is a 3-pin breakout with onboard 4.7 kΩ pull-up, omit the external resistor.
- To enable on the Pi, add `dtoverlay=w1-gpio,gpiopin=4` to the correct `config.txt` location (commonly `/boot/firmware/config.txt` on modern Raspberry Pi OS), reboot, then inspect `/sys/bus/w1/devices/28-*/w1_slave` (or a supported `w1thermsensor` library). Ensure compatibility on Pi 5.
- Never connect the sensor to 5 V while its data line is attached to Pi GPIO unless suitable verified level conversion is in place.

### 5.2 Hall sensor module — optional door/window magnet status

**Proposed mapping, ONLY after confirming board GPIO17 is unused:**

| Hall module pin | Pi connection | Notes |
|---|---|---|
| VCC | 3.3 V | Check module datasheet |
| GND | GND | Common ground |
| OUT / DO | GPIO17, physical pin 11 | Must be 0–3.3 V |

- Verify whether output is **active-low**, **open collector**, or push-pull; if open collector, use a 3.3 V pull-up (internal may be sufficient) only as appropriate for the module.
- Test with a magnet, debouncing/filtering and a state label: `magnet_detected` / `magnet_absent`. It is **not inherently a certified door-security sensor**.

### 5.3 ADXL335 analog accelerometer — requires THREE ADC inputs

The ADXL335 is a **3-axis analog accelerometer**, not an I²C accelerometer. Its `XOUT`, `YOUT` and `ZOUT` cannot be read directly by Pi GPIO; route them to **three verified spare MCP3008 inputs**.

| ADXL335 module pin | Destination | Notes |
|---|---|---|
| VCC / VIN | Verified module supply; prefer 3.3 V if breakout supports it | Do not equate regulator VIN to bare chip VDD without checking |
| GND | Common GND | — |
| XOUT | `ADC_FREE_X` | E.g. CH2 **only if proven free** |
| YOUT | `ADC_FREE_Y` | E.g. CH3 **only if proven free** |
| ZOUT | `ADC_FREE_Z` | E.g. CH4 **only if proven free** |
| ST / TEST (if present) | Unconnected | Unless datasheet says otherwise |

- The `CH2/CH3/CH4` example is **not an authorised wiring instruction**. Use a `verified-wiring.json` file containing channel allocation established by inspection and measurement.
- Ensure each analog signal is within **ADC 0–VREF**, and voltage scaling is correct before attaching.
- Purpose for AutoHome: optional door/window tamper/vibration visualization. It is *not required* for the original smart-home capabilities.

### 5.4 CO gas sensor/module — exact hardware identification mandatory

Do **not** give a fixed pin connection until its model is identified. Required discovery:

1. Read the part number (e.g. is it an MQ-7 breakout, electrochemical CO sensor, or something else?).
2. Read required sensor/module supply voltage, heater requirements and calibration procedure.
3. Identify outputs: analog (`AOUT/AO`), digital threshold (`DOUT/DO`), UART, I²C or other.
4. Measure the output's *maximum possible* voltage relative to ground; determine whether an input conditioner is required.
5. If analog and 0–VREF safe, allocate `ADC_FREE_CO`. If digital, use a verified spare GPIO after checking 3.3 V safety. If not safe, **do not connect until appropriate voltage conditioning is available**. The user's lone 4.7kΩ resistor is reserved for 1-Wire and is not a magic replacement for a properly designed divider or interface.
6. Do not present MQ sensor raw ADC counts as calibrated ppm or claim certified CO safety detection. Log `raw_signal` / `estimated_index` unless calibrated against the relevant datasheet procedure and reference equipment.

### 5.5 Trainer board's onboard MQ, LDR, DHT, relay, OLED, buzzer, buttons

No arbitrary new wires should be attached to the sensor bodies on the trainer: they are already PCB-mounted. Connect the trainer through a **verified** 40-pin interface and jumper configuration; select logical channels/pins only once a continuity/pin-mapping record exists.

| Device | Likely interface | Configuration key | What to verify |
|---|---|---|---|
| MQ breakout | Analog via MCP3008, or digital via board conditioning | `mq_adc_channel` / `mq_gpio` | Output route and voltage |
| LDR | Analog via MCP3008 | `ldr_adc_channel` | Channel and resistor network |
| DHT-type temp/humidity | One GPIO | `dht_gpio` | Sensor model, GPIO, pull-up, 3.3 V line |
| Relay | GPIO via driver transistor/IC | `relay_gpio`, `relay_active_level` | Driving circuit, pin, active-high/low; output contact labeling |
| Buzzer | GPIO via driver | `buzzer_gpio`, `buzzer_active_level` | Active/passive and safe driver |
| OLED | I²C | `oled_address` | Probe `i2cdetect -y 1` only after correct electrical setup; address may be 0x3C/0x3D |
| Buttons SW1/SW2 | GPIO inputs | `switch_1_gpio`, `switch_2_gpio` | Pull-up/down, active level |
| Status LEDs | GPIO outputs via board electronics | `led_1_gpio`, `led_2_gpio` | GPIO and polarity |
| MCP3008 | SPI, probably SPI0 | `spi_bus`, `spi_cs`, `vref_volts` | Exact wiring, CS and reference voltage |

**Important:** The user can still complete **base AutoHome** without adding ADXL335 or Hall to the first demo. Their pins remain represented and documented in 3D, with status `optional` or `pending` as appropriate.

---

## 6. Hardware bring-up order (strict)

1. **Photograph both sides** of the trainer PCB; capture legible close-ups of `U4`, jumper blocks, 40-pin orientation, IC markings, MQ module and CO module.
2. Prepare a pin-mapping worksheet: net, component pin, Pi physical pin, BCM GPIO, expected voltage, measured voltage, continuity evidence, verified by, date.
3. With **all power disconnected**, inspect orientation and perform continuity checks. **Do not continuity-test powered circuits**.
4. Verify current power source and voltage rails with a multimeter before connecting extra sensors. If a multimeter is unavailable, **do not guess** about uncertain 5 V vs 3.3 V outputs; proceed with software mock mode until verified.
5. Power the Pi using its approved supply. Connect the trainer only after the mechanical and electrical interface is established.
6. Confirm `gpioinfo`, `pinctrl`, `ls /dev/spidev*`, `ls /dev/i2c*` and sensor bus discovery; enable I²C and SPI using `raspi-config` or the current OS configuration.
7. Test board sensors **one at a time**: I²C OLED, MCP3008 known-safe input, DHT, buttons, buzzer, LEDs, relay (NO EXTERNAL LOAD).
8. Wire and test DS18B20 with its pull-up.
9. Wire Hall if its output is verified 3.3 V safe and the Pi GPIO is free.
10. Wire ADXL335 only after ADC free-channel allocation and safe voltage proof.
11. Wire the CO module only after datasheet and voltage verification.
12. Run the complete sensor/automation integration; demonstrate dashboard and 3D representation.

### GPIO/SPI/I²C quick checks

```bash
sudo apt update
sudo apt install -y python3-gpiozero python3-lgpio python3-spidev python3-smbus i2c-tools python3-venv git
sudo raspi-config                   # enable SPI and I2C in Interface Options
ls -l /dev/spidev* /dev/i2c* 2>/dev/null
pinout                              # check installed tool and board mapping
```

Never interpret an empty `i2cdetect` scan as proof that a component is defective: the board, jumper, power rail or address may differ.

---

## 7. Full-stack application requirements

**Product identity:** `AutoHome` — edge-first household monitoring and control. **Not** a medically or legally certified gas alarm.

### 7.1 Core functionality (must work end-to-end)

- Dashboard with **live** temperature, humidity, ambient light, MQ gas *raw signal*, optional CO *raw signal*, connection status and device health.
- Relay control (on/off) via authenticated UI **with actual confirmed on-board driver pin**, plus clear hardware/automated/manual state.
- Buzzer alert with local silence/acknowledge action; do not silence warnings silently.
- OLED shows selected sensor values and warning state, if its address is confirmed.
- User-configurable automation rules such as `if brightness < threshold for 5 seconds, request relay ON`; use hysteresis and rate limiting.
- Audit trail of sensor readings, rule triggers, manual overrides, faults and acknowledgements.
- Weatherproof/no-internet requirement: all core functions continue on a local network without cloud connectivity.
- Graceful `not connected`, `sensor missing`, `out of range`, `unverified` and `simulated` states. Never fabricate live readings.
- Safe restart policy: output defaults are configured to prevent accidental activation; state restored **only if safe** and explicitly designed.

### 7.2 Suggested minimal stack (single Pi)

| Layer | Choice |
|---|---|
| OS | Current 64-bit Raspberry Pi OS |
| Hardware adapters | Python `gpiozero` + `lgpio`, `spidev`, `smbus2`, Linux 1-Wire |
| Backend | Python FastAPI + Pydantic + SQLAlchemy |
| Database | SQLite in WAL mode with retention policy (no need for PostgreSQL) |
| Streaming | FastAPI WebSockets (or SSE if all streams one-way) |
| Frontend | Next.js + TypeScript + Tailwind CSS |
| 3D | Three.js via React Three Fiber, Drei, labels, orbit controls |
| Operation | `systemd` units for hardware API and frontend, documented configuration |
| Test mode | Pure Python sensor mocks + deterministic demo fixtures |

Avoid stacking unnecessary cloud services, MQTT brokers, Docker layers and databases into the minimum version. If building the Next.js production bundle on Pi is resource-constrained, build elsewhere and deploy artifacts to the Pi; the application still **runs entirely on the Pi**.

### 7.3 API contract (illustrative)

```text
GET    /api/health
GET    /api/devices
GET    /api/sensors/latest
GET    /api/sensors/history?device_id=&from=&to=
GET    /api/incidents
POST   /api/incidents/{id}/acknowledge
GET    /api/rules
POST   /api/rules
PATCH  /api/rules/{id}
POST   /api/actuators/relay       {"on":true,"source":"manual"}
POST   /api/actuators/buzzer      {"on":false,"source":"acknowledge"}
GET    /api/wiring/verified
WS     /ws/telemetry
```

All state-changing operations require authentication and authorization; bind access to the local network by default. Validate parameters server-side, apply audit logging, and use CSRF-aware session handling if using cookies.

### 7.4 Data model

```text
sensors(id, key, display_name, unit, interface, enabled, calibrated, status)
readings(id, sensor_id, observed_at, raw_value, converted_value, quality)
actuators(id, key, gpio, active_level, desired_state, observed_state)
rules(id, name, enabled, sensor_key, comparator, threshold, debounce_ms, action)
incidents(id, type, severity, created_at, resolved_at, acknowledged_at, source)
commands(id, actuator_id, requested_by, command, success, timestamp)
hardware_connections(id, from_component, from_pin, to_component, to_pin, voltage, status, evidence)
```

### 7.5 Automation safety

- Local automation must never override an emergency-stop/safe-off constraint.
- Use sensor freshness timeouts; if data is stale, show `UNKNOWN`, not `SAFE`.
- Add hysteresis and minimum hold times to avoid relay chatter.
- No unattended hazardous actuation: no gas valves, no mains connections, no life-safety promises.
- For demonstrations, relay is exercised unloaded (its LED/click and UI state) or with a separately verified low-voltage circuit.

---

## 8. Interactive Three.js hardware digital twin — mandatory, NOT a static picture

### Outcome

A high-quality 3D assembly and troubleshooting room at `/hardware`: users can rotate/zoom/pan, click each component/pin, see exactly what connects, toggle layers, inspect electrical metadata, and watch *real telemetry* propagate from a sensor to the Pi and browser. The **original board photo is a visual reference**, not proof of backside traces.

### 8.1 Objects that must appear

**Accurately model these owned items:**
1. Raspberry Pi 5 board with 40-pin header; position/orientation and labelled pin 1, pin 40, SPI, I²C, 3.3 V, 5 V, GND, USB-C, USB-A, Ethernet and HDMI ports.
2. TMI-IoT-PRJ-RPi-02 PCB with approximate dimensions measured from the real board, rounded green substrate, solder-mask appearance, 40-pin FRC, MQ module, LDR, vented DHT, relay, screw terminal, buzzer, OLED, tactile buttons, indicators, jumpers, MCP3008-like DIP IC and annotated channel groups.
3. DS18B20 component with 3 explicit pin sockets, a visible *separate* 4.7 kΩ resistor in the power–data branch.
4. ADXL335 3-axis accelerometer breakout with VCC/GND/X/Y/Z (pin names from the actual module).
5. Hall sensor module showing power, ground and output.
6. CO module with **generic placeholder geometry until model identified**, *visibly labelled model unverified*.
7. A breadboard/wire routing layer as optional presentation only if the user physically has/uses a breadboard; do not pretend unowned hardware exists.
8. The user's display as a screen displaying the dashboard URL.

**Do not show ESP32, Arduino or Pi 4 as installed parts.** A separate inventory sidebar may note they are owned but unused, without routes or connections.

### 8.2 3D fidelity instructions

- Three.js/React Three Fiber scene; physically based green FR4 materials, metallic pin contacts, component packages, labels on PCB and port geometries.
- Do not falsely claim exact CAD dimensions. Maintain `dimensions_verified: false` until measured; the initial model is **photo-derived approximate geometry**.
- In a first pass construct procedural meshes (board box, IC packages, cylinders for MQ can/buzzer, rectangular relay/OLED, GPIO pins). Later offer GLB replacement models where reliable open-license assets exist.
- Lay out trainer PCB using user photo, not generic `breadboard+LED` template. Correct obvious visual placement: MQ top-left, relay top-right, LDR upper middle, buzzer upper right, DHT lower right, OLED lower middle, FRC centre-left.
- Wires are curved 3D tubes with endpoint marker spheres, legible tags and route separation. Color by function, not arbitrary material colors.
- Pin labels must be readable when zoomed, with detailed tooltip and pin 1 orientation warning.
- Click a wire → highlight both ends, electrical voltage, GPIO number, current verification state and step-by-step physical connection instruction.
- Red = 5 V, orange = 3.3 V, black = GND, blue = digital, green = analog, purple = I²C/SPI logical bus, dashed grey = `UNVERIFIED` and therefore **do not wire yet**.
- For GPIO pin maps, show both **BCM** and **physical header pin** to prevent off-by-one errors.
- Show exact schematic subsection for DS18B20 branch and indicate 4.7 kΩ pull-up between DQ and 3.3 V.
- Simulate event transitions if device is offline, with a huge `SIMULATED` overlay. Never display simulation as hardware data.
- Persist camera positions as URL query parameters for sharing views; provide reset and "exploded view".

### 8.3 Required controls

- `All / Power / Digital / Analog / SPI / I2C / Unverified` wire visibility controls.
- `Assembly mode`: one verified physical step at a time with next/back, checkboxes, source and destination highlights.
- `Inspect mode`: select part, pins, datasheet notes, verification notes and live readout.
- `Operations mode`: animation of readings along verified data routes; safe relay control + incidents.
- `Show cable orientation`: highlight FRC pin 1 and show photo/schematic reference.
- `Export verified netlist` JSON / CSV; no export of invented connections.
- `Electrical validation warnings`: GPIO >3.3 V, ADC input >VREF, missing common ground, floating input, duplicate GPIO assignment, insufficient ADC channels, conflicting I²C addresses.

### 8.4 Data-driven netlist schema

```json
{
  "componentId": "ds18b20",
  "pinId": "DATA",
  "targetComponentId": "raspberry_pi_5",
  "targetPinId": "GPIO4_PHYSICAL7",
  "signalType": "one_wire",
  "logicVoltage": 3.3,
  "status": "PROPOSED_PENDING_FREE_PIN_VERIFICATION",
  "evidence": null,
  "note": "requires 4.7k pull-up DATA->3V3"
}
```

Every trainer-board internal mapping should start with `UNVERIFIED` and be promoted to `VERIFIED` only when a hardware inspection or authoritative schematic establishes it. **Do not silently convert the illustrative channel labels `CH2/CH3/CH4` to actual connections.**

---

## 9. Repository structure and work assignments

```text
autohome-pi5/
  README.md
  .env.example
  docs/
    HARDWARE_INVENTORY.md
    ELECTRICAL_VERIFICATION.md
    CONNECTION_MATRIX.md
    SAFETY_AND_LIMITATIONS.md
    ASSEMBLY_GUIDE.md
    photos/                    # user-provided real photos, not AI reconstructions
  config/
    devices.example.yaml       # all unverified pins initially null
    verified-wiring.json      # evidence-backed mapping only
  backend/
    app/
      main.py
      api/{health,sensors,actuators,rules,incidents,wiring}.py
      hardware/{base,mcp3008,dht,ds18b20,hall,oled,relay,buzzer,co,adxl335}.py
      services/{collector,automation,alerts,websocket}.py
      db/{models,migrations}.py
      schemas/
    tests/{test_mock_devices,test_rules,test_api,test_hardware_guards}.py
    requirements.txt
  frontend/
    app/{page.tsx,hardware/page.tsx,settings/page.tsx,incidents/page.tsx}
    components/{Dashboard,SensorCard,AutomationRules,Scene3D,Board3D,Wire3D,PinLabel,Inspector}.tsx
    lib/{api,hardware-model,netlist,telemetry}.ts
    public/models/             # generated or licensed 3D models
    package.json
  scripts/{bringup.sh,verify_buses.sh,launch_kiosk.sh,diagnostics.py}
  systemd/{autohome-api.service,autohome-ui.service}
```

**Execution phases:**

**Phase 0 — Documentation and blockers:** Identify board CO/MQ model, connector polarity, chip marking, supply voltage, free GPIOs and ADC channels. Write safety gates and evidence table. Build a simulated UI without touching outputs.

**Phase 1 — Bus-level read tests:** `spidev`, `i2c`, 1-Wire, one sensor at a time; add verified GPIO mapping to configuration.

**Phase 2 — Minimum working smart home:** onboard temperature/humidity, LDR, MQ raw signal, OLED, buzzer, one relay, live dashboard and automatic light-related rule with safe unloaded relay.

**Phase 3 — Add-ons:** DS18B20, Hall, external CO and ADXL335 one at a time, provided enough channels, correct conditioning and verified outputs.

**Phase 4 — 3D digital twin:** procedural board geometry, pin hotspots, verified colored wires, assembly mode, 3D-to-live telemetry, evidence panel, export.

**Phase 5 — Reliability:** restart behavior, disconnect tests, stale data, browser reconnection, auth, persistence, demo mode, Pi CPU/memory impact and display kiosk.

---

## 10. Acceptance criteria (must pass before claiming complete)

- [ ] Repo installs on Raspberry Pi 5 64-bit Raspberry Pi OS and starts from documented commands.
- [ ] UI and server run *on one Pi 5*, no ESP32, Arduino, Pi 4 or cloud required.
- [ ] Trainer-board model precisely matches visible placement in user's photograph; unverified internal pins are labelled.
- [ ] Every **physically connected** wire has verified endpoints, voltage and pin names; conflicting routes are blocked.
- [ ] MCP3008 identified and responding, VREF documented, used ADC channels recorded, and channel conflicts prevented.
- [ ] One complete sensor → Python → database → API/WebSocket → dashboard flow works with **real** readings.
- [ ] One safe relay/buzzer action works through verified onboard driver with no mains load.
- [ ] DS18B20 functions with a pull-up if installed; Pi GPIO conflicts checked.
- [ ] Optional Hall, ADXL335 and CO sections clearly show actual state (`working`, `pending`, `unsupported`) rather than fabricated values.
- [ ] Alert acknowledgement, dashboard history and automated threshold rule work, with audit logging.
- [ ] Camera orbit, pan, zoom, pin selection, wire highlights, netlist export and per-wire validation work in Three.js.
- [ ] Kiosk display renders the local dashboard; phone/laptop can view over LAN with authentication.
- [ ] Graceful handling of unplugged sensors, ADC errors, missing CO calibration and Pi restart.
- [ ] Demo simulator is visibly marked and cannot drive GPIO accidentally.
- [ ] No feature is described as a certified gas/CO alarm.

---

## 11. Coding-agent master instruction (paste as task prompt)

> **Build `AutoHome` strictly from this handover. Use ONLY the Raspberry Pi 5 as the active controller. The Raspberry Pi IoT trainer board supplies onboard sensors/actuators and its MCP3008-family ADC; external DS18B20, ADXL335, Hall and CO sensors connect directly to appropriate verified Raspberry Pi GPIO or accessible verified trainer-board ADC channels. DO NOT introduce ESP32, Pi 4 or Arduino.**
>
> Implement working Python hardware drivers, FastAPI backend, SQLite persistence, automation rules, WebSockets, a high-quality Next.js dashboard and a detailed interactive Three.js/React Three Fiber digital twin modelled from the user's actual board photo. The 3D scene must include selectable 3D pins, all used wires, the DS18B20 4.7 kΩ pull-up, netlist, component identification, GPIO numbering, voltage information, `verified/unverified` states, and assembly guidance.
>
> **Safety-first requirement:** Do not invent the board's undocumented GPIO maps, jumper positions, CO sensor characteristics, ADC channel allocation or 5 V→3.3 V interface. First create a verification checklist, mock drivers and data-driven configuration. Block output control until mapping is confirmed. Include full setup scripts, tests, local deployment and kiosk-mode instructions. Deliver real running code, not merely a mockup or a static image.

---

## 12. Authoritative implementation references

- Raspberry Pi GPIO header and SPI0 pins: https://www.raspberrypi.com/documentation/computers/raspberry-pi.html
- GPIO Zero pin factory / Pi 5 compatibility: https://gpiozero.readthedocs.io/en/stable/api_pins.html
- Raspberry Pi hardware GPIO best practices: https://pip-assets.raspberrypi.com/categories/685-app-notes-guides-whitepapers/documents/RP-006553-WP-2-A%20history%20of%20GPIO%20usage%20on%20Raspberry%20Pi%20devices%2C%20and%20current%20best%20practices.pdf
- Original AutoHome hackathon project: https://devpost.com/software/autohome-lvs3ji

**Status:** Engineering specification and conditional wiring guide. **Not** an electrically validated trainer PCB schematic and **not** a completed project. Collect the board's reverse-side image, exact CO sensor model and electrical test results before connecting uncertain wires.
