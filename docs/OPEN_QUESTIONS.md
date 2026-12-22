# Questions before implementation

**MG811/CO₂ questions are retired from the MVP.** The user removed that sensor; its supply, calibration and interface questions no longer block the current project.

**Update:** Some inventory questions now have answers. Read [current answers and remaining MVP blockers](DECISIONS.md) first; this file retains the full requirements questionnaire for reference.

Answer by ID. `Unknown`, `not owned`, `defer`, or `use your recommended default` are valid responses. An unknown electrical fact stays blocked until evidence is available; it cannot be resolved by a software default.

## A. Scope and priorities

**Q01. Purpose and deadline:** Is this a college/hackathon demo, a personal prototype, or intended daily household use? What is the deadline, and are any report/video/presentation deliverables required?

**Q02. Constraints:** Confirm one Pi 5 only, local/offline core operation, no mains loads, and the proposed FastAPI/Next.js/Three.js stack. Is buying small missing parts allowed? If so, what budget?

**Q03. First-version scope:** Which are mandatory for the first working version: onboard sensors, MG811, DS18B20, Hall, ADXL335, OLED, buttons, LEDs, relay, buzzer, history, editable rules, and full 3D assembly viewer? Rank the essentials if time is limited.

## B. Inventory and physical evidence

**Q04. CO versus CO₂:** Is MG811 the sensor the document mistakenly calls “external CO sensor,” or do you also own a separate carbon monoxide sensor? If separate, what exact model/module?

**Q05. MG811 hardware:** Is yours a bare metal sensor or a sensor mounted on a PCB? Provide the seller/product link if available, board manufacturer/revision, every printed pin label, supply marking and any documentation. Are its power and amplifier/buffer requirements already known?

**Q06. Trainer identity:** Is the trainer actually TMI-IoT-PRJ-RPi-02? What revision is printed? Is there a manual, schematic, experiment booklet, pin mapping or vendor link?

**Q07. Physical references:** Can you provide front/back trainer photographs and readable close-ups of the ADC, MQ sensor, DHT, OLED, jumpers, power connector, 40-pin connector and MG811 module? These are absent from this folder. Board dimensions and module dimensions would support the 3D model.

**Q08. Other owned parts:** Confirm DS18B20, 4.7 kΩ resistor, ADXL335, Hall module, display and available cables. Give their module names/pin labels. Is DS18B20 bare/probe/breakout? Is a Hall magnet available? Do you own a breadboard, ribbon cable, multimeter, extra resistors or level/analog-conditioning hardware?

**Q09. Existing assembly:** What is connected now, how is it powered, and has anything been tested successfully? List any working scripts, GPIO/channel mappings or measured values. Can you perform multimeter checks, or is someone available to help?

## C. Electrical facts — must be evidenced, not guessed

**Q10. Power and Pi setup:** Confirm Pi model/RAM, PSU rating, storage type/capacity, cooling and trainer power source. Does MG811 have a suitable separate supply if its actual module requires one? Are the trainer and Pi currently powered independently?

**Q11. Connector and onboard mapping:** Is pin 1/orientation verified? Which jumpers connect each device? Which BCM GPIOs serve DHT, relay, buzzer, buttons and LEDs, with what active levels and driver circuitry? What are the MQ/DHT/OLED model numbers and OLED interface/address/resolution?

**Q12. ADC:** What is the exact ADC marking, measured VDD/VREF, SPI bus/chip select, and occupied/free CH0–CH7 allocation? Are the channels externally accessible without joining an already driven signal?

**Q13. External interfaces:** What are the documented output ranges/topologies and pinouts of MG811, Hall and ADXL335? Does DS18B20 already have a pull-up? Are any supply/output measurements or module schematics available? Record unknowns instead of connecting to trial pins.

**Q14. MG811 measurement goal:** Are raw voltage/trend readings sufficient initially, or is calibrated ppm mandatory? Do you have a reference CO₂ meter/calibration source or existing calibration records? Can the sensor remain powered for its required conditioning and warm-up period?

## D. Behaviors to specify

**Q15. Sensor placement and meaning:** What will each sensor monitor physically? Which temperature source is primary? Is Hall for a door or pulse counting, and is ADXL335 for vibration/tamper/tilt? Is the system indoors only?

**Q16. Relay and buttons:** Will the relay remain unloaded, or is there a specific low-voltage load? What should SW1/SW2 and LEDs do? What values/messages should OLED display?

**Q17. Rules and thresholds:** Which exact conditions should cause which actions? Specify units, threshold/direction, persistence and reset conditions if known. Should users edit/create rules? May gas/CO₂ signals actuate the relay, or only create warnings?

**Q18. Control priority and faults:** How long should a manual override last? Which wins when rules conflict? On stale/missing data, API/hardware failure and reboot, should each output turn off, stay as-is, or require manual rearming? Is a physical stop/safe-off button required?

**Q19. Alerts:** Which events should sound the buzzer? Should silence expire or last until resolution? Does acknowledgement differ from silencing? Are alerts local-only, or are notifications required elsewhere?

## E. Software, access and data

**Q20. Development and deployment:** What OS/version/architecture is on the Pi? Is the Pi on the same LAN, and can it be reached by SSH? Should development happen here on Windows and deployment later, or directly on the Pi? Do not put passwords/private keys in this file or chat.

**Q21. Display/network:** What display model/resolution/touch interface, target browsers and phone sizes should work? Should kiosk launch automatically? Does the Pi join an existing router or host its own network? Is setup internet available even though operation must work offline?

**Q22. Accounts and access:** How many users/roles are needed? May visitors view readings without login? May the kiosk control outputs? Is LAN-only sufficient, or is remote access required? Any HTTPS or session timeout requirement?

**Q23. Sampling and history:** Desired update rate for each sensor, acceptable dashboard delay, ADXL335 vibration/detail expectations, history duration, CSV export and backup requirements? If undecided, may rates be chosen per sensor capability and a storage budget proposed?

**Q24. UI and 3D:** Any preferred appearance/language/accessibility needs? Is approximate procedural geometry acceptable until measurements are supplied? Which viewer features must ship first: inspect, assembly, operations, exploded view, shared camera links or netlist export?

## F. Decisions and completion

**Q25. Verification workflow:** Who can supply/approve measured wiring evidence? Should future mappings be edited only through reviewed files or through an authenticated UI? Which circuits can remain deferred if evidence is unavailable?

**Q26. Delivery and acceptance:** Is delivery source code plus instructions, or also installation and a live demonstration on the Pi? What runtime/restart/disconnect tests and performance targets are required? If hardware evidence is delayed, do you want to explicitly approve a software-only simulated phase after this clarification round?

## Response worksheet

Copy IDs into a reply or fill answers here. First answer Q01–Q09; those may eliminate unnecessary electrical questions. Complete the remaining applicable decisions before implementation. No answers have been assumed or recorded yet.
