# Board connection research — 17 November 2026

## Result and immediate correction

No public schematic, exact-revision jumper table, example netlist or firmware defining this trainer's complete header mapping was located in the searches below. The current hosted wiring is a proposed functional diagram, not a verified physical wiring guide. The user reports having followed it. Keep power disconnected pending a physical connection audit; do not add a guessed power input or infer a post function from its proximity to a component.

The earlier instructions confirming J16A1 and recommending direct Pi supplies to the trainer-mounted DHT22 were insufficiently established and are withdrawn as physical wiring instructions. The same limitation applies to the OLED, ADC and driver routes. Resolving duplicated sockets does not resolve unknown PCB connectivity.

## Primary sources found

1. AES product family listing: https://aesindia.net/iot-project-board/ . Closest model name: ALS-IoT-PRJ-RPi-02. It specifies Pi 4, an onboard regulator producing 3.3 V from 5 V, DHT22/gas/LDR, SSD1306 OLED interface, MCP3008 interface, one relay and five-post supply/ground groups. It lists a 5 V DC, 2 A adapter. It does not give its connection point, polarity, isolation, ribbon orientation, sensor jumper order or GPIO assignment. This is a strong family/layout match, not proof of identical traces on the user's TMI-branded revision.
2. Full manufacturer image: https://aesindia.net/wp-content/uploads/2025/02/RPi-02.jpg . Downloaded unchanged as `manufacturer-RPi-02.jpg`. Its layout matches the user's supplied reference sheet. No jumper wires are depicted.
3. Earlier ALS board family: https://www.alsindia.net/iot-evaluation-boards.html . Describes older hardware with a different feature set. Do not transfer its mappings to this board.
4. TMI downloads: https://tmisystems.in/downloads.php . The public page reads “Coming soon”; no board manual link was found there.
5. AES public contact: https://aesindia.net/contact-us/ . Email info@aesindia.net; phones +91 98860 59662 and +91 91484 51827.
6. TMI public contact: https://tmisystems.in/contact.php . Bangalore phones +91 98454 84767 and +91 99009 81979.
7. Raspberry Pi hardware reference: https://www.raspberrypi.com/documentation/computers/raspberry-pi.html . GPIO uses 3.3 V logic and is not 5 V tolerant. This establishes Pi functions only.
8. Microchip MCP3004/3008 data sheet: https://ww1.microchip.com/downloads/aemDocuments/documents/MSLD/ProductDocuments/DataSheets/MCP3004-MCP3008-Data-Sheet-DS20001295.pdf . Establishes IC pin functions and voltage specifications, not trainer supply or trace routing.

## Physical connection review

| Area | Evidence | Missing before physical wiring can be approved |
| --- | --- | --- |
| Trainer power | Product lists 5 V input and onboard 3.3 V regulator | Exact input connector/post, polarity, current path, whether ribbon supplies power, whether Pi 3.3 V is isolated from regulator output |
| 40-pin FRC | Connector exists in photographs | Pin 1 orientation, ribbon termination and full net mapping; no ribbon was added to the model |
| DHT22 | Actual photograph shows J16, J16A1 and module solder connections; +5V/O/P/GND appear in the area | Electrical identity of each post, which row is sensor side, existing VCC connection, data pull-up voltage and assigned GPIO. Earlier generic supply/data wires do not establish these |
| OLED | Module has GND/VDD/SCK/SDA labels; J17/J17A1 are nearby | Existing module supply, header-side mapping, pull-up voltage and whether jumpers duplicate traces |
| Gas | J3/J3A1 and CH1 are visible near module | Actual analog-output post, supply connections, output scaling and ADC limits. CH1 proximity alone is not a connection instruction |
| LDR | CH0 is near the light-sensor circuit | Divider net and ADC mapping are not electrically verified |
| ADC | U4 marked MCP3008; J18 has SPI signal labels | ADC VDD/VREF, logic levels, actual J18 routes and chip select. Do not attach jumpers to soldered IC legs |
| Ground group | J4 GND silkscreen and distribution groups shown | Common-net continuity and existing ribbon/module ground routes; model branches are functional proposals |
| Relay/buzzer | User close-up confirms J11 +5V/P38/P36 and J11A1 unlabelled/BUZ/RLY | Driver power, input circuit, voltage/active polarity and trainer-to-Pi routing. Do not bridge the unlabelled top post to +5V by position |

## Search coverage and limits

Searched exact and partial TMI/ALS model names, RPi/RBPi project-board variants, manual/schematic/PDF queries, DHT/J16A1, gas and MCP3008 combinations, indexed GitHub/YouTube results, manufacturer product/download/video pages, and institutional workshop references. The AES public media index exposed the full product photograph but no matching manual; its relevant public pages had no usable board schematic archive or code link. Related-board brochures and generic Pi tutorials were not accepted as revision-specific wiring evidence. Some direct HTTP reads of TMI/older ALS pages were denied; their public pages were readable through web search/open. No claim is made to have searched every page on the internet or private vendor material.

## Specific request to the supplier

Copy/send or read this to AES/TMI (no message has been sent by the assistant):

> I have a TMI-IoT-PRJ-RPi-02 trainer, PCB marked 99-01-24 REV 00, with DHT22, Flying-Fish gas module, MCP3008, OLED and one relay. Please supply the schematic, header/jumper pinout and matching sample wiring or source package. Specifically: J16/J16A1 DHT post order and data pull-up voltage; J3/J3A1 gas post order and ADC channel/scaling; J17/J17A1 OLED wiring; J18/J19 ADC connections and VDD/VREF; J11/J11A1 relay/buzzer driver inputs; and the correct 5 V input and 40-pin FRC pin-1 orientation. Is the onboard 3.3 V regulator isolated from the Pi 3.3 V pins? Please identify which existing onboard traces make additional supply jumpers unnecessary, and whether this revision supports Pi 5 as well as Pi 4.

## Next physical audit

Need an overhead image of the *currently wired assembly*, including both wire ends and any ribbon/supply connection. Existing bare-board photos are retained and need not be repeated. This identifies what the user actually connected; it cannot by itself measure voltage or prove hidden trace connectivity. Obtain the supplier mapping before energizing unresolved nets.
