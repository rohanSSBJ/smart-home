# Current answers and MVP proposal

Updated 15 November 2026. **Scope superseded by the user's clarification: build the 3D wiring planner now; dashboard later.**

Latest confirmed decisions:

- **Scope reduction: external MG811 and CO₂ monitoring are removed by explicit user request.** Removed the model, component-picker entry, pins, proposed analog/ground wires, active ADC-channel reservation and setup steps. Saved/imported routes to the removed device are discarded. The onboard Flying-Fish/MQ-2 is retained as the project's gas sensor. No external 6 V supply is needed for the removed component. Earlier MG811 discussion below is historical only.

- Actual close-up supersedes the earlier incomplete J11A1 drawing: three posts, top unlabelled / middle BUZ / bottom RLY in the close-up's orientation. Adjacent J11 posts are top +5V / middle P38 / bottom P36. Pair only the labelled control candidates P36→RLY and P38→BUZ; leave the top unlabelled post unassigned. Recorded the photo and corrected both post order and saved control-wire sources. This does not establish the unknown top pin or measure electrical behavior.

- Corrected the nonphysical `DRIVER_IN` label: use the printed RLY/BUZ control-header labels and NO/COM/NC at the relay screw terminals. No additional male posts are drawn on those screw terminals. Saved wire endpoints migrate automatically; electrical GPIO routing remains unverified.

- Latest visual correction: use the reference sheet's portrait orientation and mounted Pi layout. MCP3008 has soldered package legs, not exposed jumper posts. Physical connection targets are trainer headers. J18 is the labelled SPI signal header; J19 is the adjacent supply/ground-marked header with individual posts left unassigned.
- User explicitly excludes the illustrated servo from the project. Removed its model and all servo wiring, including from saved plans. Keep only the real, unused J15 connector. No servo ownership or project role is assumed.
- Shrunk the oversized MQ breakout so it no longer crowds the J15 header. Added hollow FRC framing and visible female J12 sockets.

- User supplied an exact-board reference sheet after the physical front/back photos. Corrected component centers, FRC dimensions, ADC/OLED footprints, SPI and power headers to match that sheet in the original photo orientation. Added the sheet to the reference viewer. Its LCD/servo accessory illustrations are not added as installed hardware.
- Reference identifies MQ-2 and exposes connector labels. MCP3008 package function references were checked against Microchip's datasheet. This does not verify trainer traces or measured supply voltages.
- User explicitly confirms owning both Pi 4 and Pi 5. Pi 5 remains default while controller/mounting choices are pending.

- Scope correction: Hall, ADXL335 and DS18B20 are not needed for this MVP and are removed from its scene. Ownership does not make an optional component a requirement. Focus on the Pi, trainer-mounted devices and MG811.
- Visual correction: OLED moved clear of FRC/SPI; power/header clearances corrected. User requested solid wires instead of dotted lines. Wires now use rounded routing lanes and actual modeled pin-tip endpoints. Proposal states remain metadata; solid styling is not electrical verification.
- Browser control restored using the newly available Playwright tools. Runtime interaction and console checks can now be performed.

- Raspberry Pi OS is installed; SSH works; no trainer sample code is available.
- DHT22 is primary for temperature and humidity. A 4.7 kΩ resistor is available; DS18B20 is deferred.
- Trainer PCB measures 14 × 15 cm. Front and back photos have been supplied and saved.
- Pi and external modules should be movable in the viewer.
- Default page should show components/wiring, without text panels. Pin details and technical notes are available on demand.
- Implementation lives in `../wiring-lab/`. Exact external module shapes, pin order and trainer electrical routes still need evidence.

The earlier three-hour dashboard schedule below is retained as history and is no longer the active deliverable.

## Recorded answers

| Topic | User answer | Interpretation / remaining uncertainty |
|---|---|---|
| Gas devices | MG811 plus a separate sensor marked Flying-Fish | MG811 is CO₂; separate sensor's actual model unknown. No identified CO sensor established |
| MG811 package | Called bare, with `AD, D0, GND, VCC` pins | Pin labels suggest a breakout module. Need photo/product identity; preserve `AD` as reported rather than assume A0 |
| Trainer | Front photo supplied | Saved unchanged under `photos/trainer-front-2026-11-15.png` |
| Inventory | “all of them” | Listed equipment ownership confirmed collectively; exact modules and consumable details still unknown |
| Assembly | Nothing connected | No working setup or measured map available |
| Test tools | No multimeter | Unknown trainer routes and voltages cannot be resolved by electrical testing now |
| Wiring preference | Use standard connections | Standard Pi header pinout does not establish proprietary trainer routing or module output limits |
| Time | MVP tomorrow; three hours available | Narrow the first deliverable and defer unverified devices/features |

## What the photo establishes

- Trainer model text `TMI-IoT-PRJ-RPi-02` is visible.
- A blue gas breakout marked `Flying-Fish` is already mounted on the trainer. Its sensing-can model is not readable in this view.
- U4 appears marked `MCP3008-I/P`; channel headers CH0–CH7 are visible. This does not establish channel occupancy, supply/reference voltage or bus wiring.
- Visible: LDR, relay with 5 V coil marking, buzzer, OLED, vented white sensor, switches, LEDs, 40-pin FRC connector, SPI/I²C breakouts and power headers.
- Photo labels support identifying components, but do not verify hidden routes or safe electrical operation.
- The separate MG811 is not identified in this photo.

## Proposed three-hour scope — awaiting choice

1. **0–20 min:** establish OS/access/power, identify one usable sensor and obtain any trainer map/sample code.
2. **20–85 min:** minimal local API/dashboard, clear live/offline/simulation status, one real sensor if its interface is established.
3. **85–125 min:** short history and a simple rule/alert demonstration; physical outputs only with established driver/pin mapping.
4. **125–155 min:** basic inspectable hardware viewer with approximate geometry and verified/unverified labels.
5. **155–180 min:** Pi startup instructions and end-to-end demonstration checks.

This is a timebox proposal, not a guarantee of full original scope. Defer full assembly animation, advanced rule editing, all-sensor integration, precise CAD, ppm calibration and unverified physical outputs unless progress permits.

Without a trainer map, a direct DS18B20 may be the simplest live-data candidate if its actual package/pinout and resistor are confirmed; keep the trainer disconnected in that fallback. No connection is assigned here.

## Remaining essential answers

1. Priority: live-data-first with basic viewer, full visual simulation, or both live hardware and full 3D required?
2. Pi OS/version, PSU, storage/readiness, network/SSH access and display details.
3. Any trainer manual/pin-map/sample program; otherwise record trainer circuits as deferred.
4. MG811 front/back photo with sensor marking, PCB labels and supply specification/product link.
5. Exact sensing-can marking on Flying-Fish, and whether it is the trainer-mounted module or an additional external one.
6. DS18B20 photo/package/pin labels and confirmation of the 4.7 kΩ resistor, if selected for live fallback.

For undecided low-impact software choices, propose: one local admin account, no remote/cloud access, raw gas measurements only, outputs off on startup/fault, no physical automatic actuation in the first demo, and an approximate inspectable viewer. These are proposals, not answers from the user.
