# AutoHome — organized specification

**Current scope override (16 November 2026): the user has removed external MG811/CO₂ monitoring. Use the trainer's onboard gas sensor. Earlier MG811 sections below record the superseded proposal and are not implementation requirements. See DECISIONS.md and the active wiring-lab README for the implemented scope.**

Review date: 15 November 2026. Status: **DRAFT / awaiting answers**.

## 1. Authority and boundaries

- User request: analyze and organize the handover, ask for missing information before implementation.
- User-confirmed addition: an MG811 CO₂ sensor is owned.
- User has since confirmed ownership of the listed equipment, supplied a trainer front photo, and specified a three-hour MVP budget for tomorrow. Nothing is connected; no multimeter is available.
- See [current answers](DECISIONS.md) for inventory clarification. A front photo is now saved in `photos/`; backside, schematic, measurements and electrical test records remain unavailable.
- No code, deployment, GPIO assignments or physical wiring is authorized by this draft. Resolve the applicable questions first.

## 2. Proposed outcome

A locally hosted smart-home prototype, running on one Raspberry Pi 5, with live sensor monitoring, an unloaded relay demonstration, buzzer/OLED feedback, configurable rules, history and an interactive Three.js hardware viewer.

Carry forward for confirmation: no ESP32/Arduino/Pi 4 controller, no cloud requirement, no mains loads, no additional purchases assumed. These constraints do not eliminate the need for appropriate power or signal conditioning.

The system is a prototype, not a certified gas alarm. Outdoor/weatherproof operation is not established by offline operation.

## 3. Inventory and evidence

| Item | Evidence/status | Missing information |
|---|---|---|
| MG811 CO₂ sensor | Owned; user reports `AD, D0, GND, VCC`; breakout likely, photo needed | Manufacturer/revision; power; signal conditioning; output limits; calibration |
| Raspberry Pi 5, 8 GB | Ownership confirmed collectively | OS; storage; PSU; cooling |
| TMI-IoT-PRJ-RPi-02 trainer | Front photo supplied; model text visible | Backside; manual; connector and jumper maps |
| MCP3008-family ADC | U4 marking appears `MCP3008-I/P` in supplied photo | Confirm marking; VDD/VREF; SPI bus/CS; occupied channels |
| Onboard MQ/LDR/DHT/relay/buzzer/OLED/buttons/LEDs | Described in handover | Actual models, interfaces, pin maps, polarity and ratings |
| Separate gas sensor | User confirms `Flying-Fish`; photo shows such a module on trainer | Exact can marking; whether this is the same module the user means; target gases |
| DS18B20 and 4.7 kΩ resistor | Listed in handover | Sensor package/pinout; onboard pull-up; availability |
| ADXL335 | Listed in handover | Actual module; supply; output range; desired use |
| Hall sensor | Listed as 3.3 V module | Model; output topology/polarity; magnet; desired use |
| Display, cables and jumpers | Listed in handover | Display resolution/interface/touch; connector types |
| Tools and supplies | No multimeter; nothing connected | Breadboard; ribbon cable; extra resistors/conditioning; regulated supply |

Record MG811 as **CO₂**, and the separate `Flying-Fish` gas sensor as model unknown. The latter may be the trainer-mounted module shown in the photo; do not count it twice. No independently identified CO sensor is established.

## 4. MG811 integration requirement

The MG811 detects carbon dioxide. The manufacturer's material describes a solid-electrolyte sensor with a small electrical signal, high-impedance measurement requirements and a heater. A bare sensor therefore needs an appropriate interface; an assembled module may provide some of it. The user's exact module is unknown.

Source: [Winsen MG811 manual](https://www.winsen-sensor.com/d/files/PDF/Solid%20Electrolyte%20CO2%20Sensor/MG811%20CO2%20Manual.pdf). Manufacturer search-index text was available during review; direct PDF retrieval was blocked. Verify the exact purchased module's documentation before engineering its interface.

Before assigning a connection, establish:

1. Bare sensor versus module, exact markings and pin labels.
2. Module input supply versus internal heater requirements and total current demand.
3. Amplifier/buffer presence and analog or other output interface.
4. Documented worst-case output voltage, including startup/fault behavior; spot measurement alone does not prove the maximum.
5. ADC compatibility, conditioning and a verified spare channel if analog.
6. Conditioning/warm-up procedure and calibration evidence for this device/module.

Until then, use `mg811_co2` as a logical device ID with no assigned pins. Display raw ADC counts/volts only when electrically verified; show warm-up, stale and uncalibrated states. Display ppm only after a defensible conversion and calibration are established. No universal transfer formula or GPIO assignment is approved.

## 5. Electrical verification gates

| Gate | Required evidence | Blocks |
|---|---|---|
| A — connector | Pin 1, orientation, cable and trainer connector map | Trainer attachment |
| B — power | Supply topology, rail measurements, current budget, common ground | Power connections |
| C — ADC | Exact IC, VDD/VREF, input limits, SPI routing | Analog acquisition |
| D — resources | Occupied/free ADC channels and GPIOs | External assignments |
| E — onboard devices | Model, driver circuit, pin, voltage and polarity | Each onboard device |
| F — MG811 | Module-specific supply, interface, conditioning and output bounds | CO₂ acquisition |
| G — external sensors | DS18B20 pinout/pull-up, Hall logic, ADXL335 supply/output | Each external device |
| H — outputs | Relay/buzzer/LED driver, boot behavior, safe level | Actuation |

Retain a separate gate for a CO sensor only if ownership is confirmed. Continuity checks require power disconnected. Unverified circuits remain disabled.

ADC capacity must be calculated from actual occupancy: onboard analog inputs + ADXL335's three axes + MG811's channel if analog + separate CO input if present. This can require **five external channels** if both gas devices are analog, rather than the original four. No channel is assigned yet.

GPIO4/physical 7 for DS18B20, GPIO17/physical 11 for Hall, CE0 and CH2/CH3/CH4 in the original remain illustrative proposals only. The DS18B20 pull-up belongs between DATA and 3.3 V if required by the actual module.

## 6. Proposed system architecture

Verified devices → one Python hardware owner → FastAPI/rules → SQLite → REST/WebSocket → dashboard and Three.js viewer.

Suggested stack, pending confirmation: 64-bit Raspberry Pi OS; gpiozero/lgpio, spidev, SMBus and Linux 1-Wire; FastAPI/Pydantic/SQLAlchemy; SQLite WAL; Next.js/TypeScript/Tailwind; React Three Fiber/Drei; systemd and a kiosk browser.

Resolve whether the hardware owner lives inside the single backend process or runs separately with explicit IPC. Do not launch multiple hardware-owning API workers. Confirm package versions and Pi 5 support during implementation.

Use distinct hardware and simulation modes. Simulation must be conspicuous and unable to drive outputs. Missing/stale values must never look live or safe.

## 7. Proposed feature groups

### Monitoring

Temperature/humidity, light, onboard MQ raw signal, MG811 CO₂ raw signal and device health. DS18B20/Hall/ADXL335 and separate CO inclusion depend on the answers. Establish which temperature source drives each rule.

### Control and automation

Unloaded relay, buzzer acknowledgement/silence, optional OLED/buttons/LEDs, and threshold rules with hysteresis, persistence and minimum switching intervals. Specify manual-versus-rule priority, stale-data behavior, restart defaults and fault handling before implementation.

Relay `commanded_state` must not be described as measured physical contact state unless feedback hardware exists.

### History and access

Sensor history, rule/command/incident audit log, local authentication, authorization, reconnect handling, retention and export. Choose account roles, kiosk access, sampling rates, retention and backup requirements.

### Hardware viewer

Interactive rotation/pan/zoom; component/pin inspection; both BCM and physical numbering; wire layers; evidence; assembly steps; exploded view; telemetry; JSON/CSV verified-net export. Include MG811 separately, with generic geometry until identified. Use the actual sensor package for DS18B20. Show only owned equipment as installed.

The viewer can explain verified connections. It cannot certify electrical safety from metadata or infer unseen PCB traces. Exact dimensions require measurements.

## 8. Shared data contracts to settle

- One component/pin registry shared by configuration, API and viewer.
- Separate connection verification (`unverified`, `proposed`, `verified`, `rejected`) from device runtime health (`disabled`, `warming_up`, `online`, `stale`, `fault`, `simulated`) and calibration state.
- Connections need endpoints, signal/interface, voltage bounds, verification evidence, verifier and date. ADC routes also need channel, reference voltage and source conditioning.
- Readings need source timestamp, raw count/voltage, optional calibrated value/unit, quality and calibration version. History needs filtering, limits and pagination.
- Rules need comparator, threshold/unit, hysteresis, persistence, cooldown/hold time, action, priority and stale-data policy.
- Commands need user identity, requested action, result and timestamp; incidents need acknowledgement, resolution and silence state as separate concepts.
- API authentication, user management, wiring verification updates, calibration, configuration changes and history export need explicit contracts beyond the illustrative endpoints in the source.

## 9. Implementation sequence — held pending clarification

1. Resolve scope/inventory questions and record decisions. Collect or explicitly defer missing evidence.
2. Establish power, connector, GPIO and ADC evidence. Create configuration with unresolved assignments unset.
3. Build the agreed software foundation and isolated simulation mode.
4. Test buses and sensors individually on the Pi, enabling only verified circuits.
5. Complete one real sensor-to-history-to-dashboard flow, then verified unloaded outputs and agreed rules.
6. Add MG811 and other selected sensors once their electrical and calibration gates pass.
7. Build and validate the interactive viewer against actual board evidence.
8. Validate authentication, stale/fault behavior, restart behavior, kiosk operation and agreed performance targets.

If hardware evidence remains unavailable, ask the user to choose an explicitly limited software-only scope before proceeding. The earlier handover's instruction to start a simulated UI does not override the user's request to clarify first.

## 10. Acceptance criteria to finalize

- Installation and all services run on the confirmed Pi OS and hardware.
- Each connected circuit has verified endpoints, voltage limits and no resource conflicts.
- At least one real sensor completes the acquisition/storage/API/UI flow; selected sensors meet agreed update/accuracy expectations.
- Confirmed outputs obey safe startup, manual/automation priority, stale-data policy and restart policy.
- MG811 is represented as CO₂; no unsupported ppm or live-data claims.
- Authentication, history, audit trail and acknowledgement behave as agreed.
- Viewer matches supplied physical references, labels approximation, distinguishes verified wiring and exports verified connections only.
- Simulation cannot actuate hardware; missing devices and disconnects are visible.
- Kiosk/LAN operation, offline behavior and resource/performance targets pass agreed checks.

No real-hardware completion claim can be made from development on this Windows workspace alone.
