# Review of the supplied 3D board model

Reference: `C:\Users\rohan\Downloads\TMI-IoT-PRJ-RPi-02 3D board model.html`.

The original was preserved and copied to `reference-model.html`. Its embedded photograph was extracted to `board-photo-from-reference.jpg`. The file provides component geometry and photo coordinates, but no electrical netlist, jumper configuration or wire connections. Its estimated dimensions and component heights are visual references.

## Gas connection: missing information

The photo shows two four-post groups beside the gas module: J3A1 and J3. CH1 is printed near J3. This establishes landmarks, but does not identify which individual post carries analog output, power or ground. No gas wire was added by assuming positional pairing. The current model's AO?/DO?/VCC?/GND? endpoints are placeholders, not established physical jumper locations.

Required next evidence: the individual labels beside J3A1 and J3, in order, or a close-up that makes those labels readable. If those posts have no labels, a board-specific schematic or pin map is necessary; a standard MQ-2 breakout pinout does not establish the trainer's traces.

## Existing routes reviewed

| Routes | What is established | What remains unresolved |
| --- | --- | --- |
| Pi 19/21/23/24 to J18 MOSI/MISO/SCLK/CE0 | Pi signal functions and J18 printed SPI labels | Actual J18-to-ADC routing, chip select and ADC power/reference voltage |
| Pi 1/6/7 to DHT supply/ground/data | Generic proposed DHT wiring | Trainer's physical sensor header, data routing, existing power and pull-up connections |
| Pi 1/6/3/5 to OLED VDD/GND/SDA/SCK | Visible OLED functional labels and Pi I2C functions | Module voltage, pull-ups and existing trainer routes |
| J11 P36 to J11A1 RLY | Labels and their positions in the supplied close-up | Continuity, driver input compatibility and active level |
| J11 P38 to J11A1 BUZ | Labels and their positions in the supplied close-up | Continuity, driver input compatibility and active level |

J11A1's unlabelled top post remains disconnected. Relay load terminals remain empty. No wires terminate on the soldered MCP3008 package legs. MG811, servo, Hall and ADXL335 remain outside the project scope.

These are proposed routes, not a complete ready-to-power wiring instruction. A photo-accurate 3D model cannot validate electrical connectivity or detect an existing connection through PCB traces. The manufacturer product page found during review describes related IoT boards, but supplies no pin map for this exact revision: https://www.alsindia.net/iot-evaluation-boards.html .
