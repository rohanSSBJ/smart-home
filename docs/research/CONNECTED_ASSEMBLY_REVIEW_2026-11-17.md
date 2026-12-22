# Review of the user's connected assembly

Five images supplied from `C:\Users\rohan\Downloads\WhatsApp Unknown 2026-11-17 at 7.12.26 PM` were reviewed. Local inspection copies and crops are under `docs/photos/connections-2026-11-17/`. Image numbers follow sorted source filenames; the source images in Downloads were not modified.

## Correction from physical inspection

The user confirms that the entire +5V distribution row between GND and +3V3 has **no wires connected**. The earlier photo interpretation mistook overlapping wires and header housings for occupied +5V posts. That concern is withdrawn; the user's direct physical observation supersedes the ambiguous image interpretation.

## Observations and user-confirmed corrections

| Area | Visible observation | Limit |
| --- | --- | --- |
| DHT22 | Three jumper sockets occupy **J16A1**, the row beside the sensor. The adjacent **J16** row appears unoccupied in image 5 | Confirms which row was used, not the electrical order of its posts or destination GPIOs |
| OLED | Four jumper wires are fitted at the OLED-side connection area, with J17A1 visible nearby | Wire overlaps prevent reliable end-to-end pairing with Pi pins |
| Supply groups | User physically confirms the entire middle **+5V** row is unused. Wires passing over it were misinterpreted in the initial photo review | No +5V-wire discrepancy is established. GND/+3V3 wire destinations still require end-to-end mapping |
| Relay contacts | NO/COM/NC screw terminals appear empty | No load is visible; this does not validate driver wiring |
| Relay control area | J11 has sockets at the P38/P36 positions; its +5V post appears unoccupied in the crop. J11A1 also has jumpers | Cannot establish the actual P38→BUZ/P36→RLY pairings from wire colour/overlap |
| FRC | The large 40-pin ribbon connector is visibly empty | There is no visible ribbon connecting the Pi and trainer; the intended trainer supply remains unresolved |
| SPI area | Several jumper wires occupy headers beside the SPI markings | Individual end-to-end signal pairing is not clear enough to approve |
| Pi | Individual jumper sockets occupy the Pi's 40-pin header | The angled view and socket bodies obscure exact post assignments. Counting against a foreshortened row is insufficient to certify a physical pin number |

## Immediate disposition

Keep Pi/trainer power disconnected. Do not run the hardware commands in the diagnostic script yet. No hardware profile has been marked verified from these photos. Software-only preflight can run on the Pi by itself, after disconnecting the trainer with power off.

The previous request to trace supposed +5V wires is withdrawn: there are none, according to the user’s physical inspection. Remaining work is to establish the actual Pi-to-component signal/supply endpoints and the trainer header functions. The absence of a +5V connection neither proves nor disproves the rest of the circuit. Do not move existing wires based on the withdrawn image interpretation.

All prior electrical uncertainties in `BOARD_RESEARCH_2026-11-17.md` remain. In particular, identifying that the user selected J16A1 does not retrospectively establish its post order or validate the earlier generic DHT diagram.
