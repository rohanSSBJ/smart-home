# AutoHome — Raspberry Pi smart-home demo

Live OLED temperature, humidity and gas-threshold display for a Raspberry Pi 4 and TMI-IoT-PRJ-RPi-02 trainer, with an interactive 3D wiring planner and a 2D breadboard guide.

The OLED program is [oled_demo.py](pi4-diagnostics/oled_demo.py), with a [systemd service](pi4-diagnostics/autohome-oled.service) for startup at boot. Deployment paths and SSH host defaults in the operator scripts must be adapted to your Pi.

Temperature/humidity communication and the gas digital threshold path were tested. Gas concentration calibration, relay/buzzer operation and the LDR remain unresolved. Wiring diagrams contain proposed connections and require checking against the physical board.

Pi 4 diagnostic script and transfer/run instructions: [pi4-diagnostics/README.md](pi4-diagnostics/README.md). Preflight needs no hardware libraries or GPIO access; component tests require established mappings and explicit selection.

**Active deliverable: [3D Wiring Lab](wiring-lab/README.md). Dashboard deferred by user.**

Run `npm install` then `npm run dev` inside `wiring-lab/`. The trainer is modeled from supplied front/back photos with a 14 × 15 cm outline. Modules are movable; pins and planned wires are interactive. Electrical routing remains unverified where evidence is missing.

This folder contains a proposed Raspberry Pi 5 smart-home project. The original handover is preserved unchanged. The review separates the user's confirmed information from assumptions and puts decisions before implementation.

Read in this order:

1. [Organized specification](docs/PROJECT_SPEC.md) — scope, inventory, architecture, verification gates, phases and acceptance criteria.
2. [Questions to answer](docs/OPEN_QUESTIONS.md) — numbered hardware and product questions. Answer by ID; `unknown` is a valid answer.
3. [Review findings](docs/REVIEW_FINDINGS.md) — contradictions, missing requirements and proposed corrections.
4. [Original handover](AUTOHOME_PI5_ONLY_AGENT_HANDOVER.md) — source material, not an electrically verified schematic.

The organized specification is a **draft for discussion**, not an approved build instruction. Unresolved requirements remain unresolved; examples in the original are not confirmed wiring.

Latest scope: **external MG811/CO₂ monitoring is removed**. Use the trainer's onboard Flying-Fish/MQ-2 gas sensor and DHT22, with its existing display and outputs. Hall, ADXL335, DS18B20 and the illustrated servo are outside this MVP. See [current decisions](docs/DECISIONS.md). The original handover remains historical reference, not the current scope.
