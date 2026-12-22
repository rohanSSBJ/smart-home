# AutoHome 3D Wiring Lab

This deliverable is an interactive visual smart-home wiring demo, not a telemetry dashboard or hardware controller. The initial scene shows a **logical reference plan using solid 3D wires** for DHT22, SPI, OLED and relay/buzzer control candidates. The external MG811 and all CO₂ requirements have been removed by user request. The onboard MQ gas sensor remains. Connections are proposed functional routes, not evidence of actual trainer PCB routing. Onboard MQ/LDR channels remain unassigned rather than invented.

Run locally with Node 20+:

```powershell
npm install
npm run dev
```

Open the URL printed by Vite. Production build: `npm run build`. Serve `dist/` with a static HTTP server; no internet, external CDN, cloud runtime, GPIO backend or API is required once the files have been built and downloaded.

## Controls

- Drag empty space to orbit; right-drag to pan; scroll/pinch to zoom.
- Arrow icon: inspect components and pins. Pin selection shows physical Pi numbers and BCM signals.
- Move icon: drag the Pi, trainer or external modules on the workplane. Mounted trainer components move with the trainer.
- Branch icon: select two pins to draft a wire. Solid tubes use ordered routing lanes with rounded bends, connecting to the pin tips. Proposal/verification state is in connection metadata, not encoded as dashes. Known power-to-ground, 5 V-to-GPIO and mixed-power-rail shorts are blocked.
- Layers: explode trainer components. Eye: toggle component labels. Box: component picker.
- Photo icon: front/back reference images; mirror view for comparing board sides.
- Link icon: planned connections; the unplug icon in this panel adds conditional DHT22 reference nets.
- Download/upload: export/import wiring JSON and layout. Camera: export the 3D image.
- Escape cancels a draft/closes selection; Ctrl+Z undoes a wiring edit.

Wires and module placement persist in this browser. Export JSON to transfer a plan to another browser/device. Exports identify every route as proposed; no route is certified by this app.

## Physical fidelity

Trainer outline uses the user's 14 × 15 cm measurement (14 cm along scene X, 15 cm along scene Z). Component locations and FRC/ADC/OLED footprints were corrected against the subsequently supplied exact-board reference sheet, rotated to match the original physical-photo orientation. Front/back photos and the reference sheet are preserved as reference assets. The sheet's LCD and servo illustrations are not installed components. External module geometry/pin order remains generic pending close-ups and measurements. Pi ports and packages are approximate geometry, not exact CAD. Pin hotspots are functional/illustrative locations, not a substitute for physical silkscreen or a schematic. ADC occupancy, FRC orientation, internal net continuity and board power remain unverified. Both Pi 4 and Pi 5 are owned; Pi 5 remains the demo controller pending the user's choice.

The reference labels the gas module MQ-2. The scene now uses the reference sheet's portrait orientation, with Pi 5 on the mounting area. MCP3008 is a soldered DIP package, with no added vertical jumper posts; accessible channel and SPI headers are separate. SPI reference wires end at J18 (CE0/MOSI/MISO/SCLK). J19 is displayed separately with its supply/ground marking note and no assumed individual post assignments. Old saved chip-leg routes are migrated or removed. J12 is modeled as a female socket, and the FRC housing is hollow so its internal contacts are visible.

The illustrated servo is **excluded** from the project, along with all servo wires. J15 remains an unused physical connector on the board. The user clarified that the illustration was not a request to add a servo.

Relay controls use the printed `RLY` label at `J11A1`, and buzzer controls use `BUZ`. The relay component itself exposes only `NO`, `COM`, and `NC` screw terminals; there is no invented `DRIVER_IN` jumper pin. Saved plans using the old names migrate to the real header names. GPIO choices remain proposals until board routing is established.

The subsequent actual close-up establishes both three-post groups. In that photo's orientation: J11 is +5V / P38 / P36 from top to bottom; J11A1 is unlabelled / BUZ / RLY from top to bottom. Modelled control jumpers now pair P36→RLY and P38→BUZ, replacing the earlier arbitrary GPIO candidates. The unlabelled top post is visible but cannot be wired in the planner; its function is not inferred from the neighbouring +5V label. These observations identify printed positions, not the unlabelled post's function or measured driver/power behavior. Evidence: `public/relay-header-closeup.png`.

DHT22 is primary for temperature/humidity. The trainer-mounted Flying-Fish/MQ-2 is the gas sensor used in this MVP. MG811, Hall, ADXL335 and DS18B20 are excluded from the scene. Imported/saved plans automatically discard routes to removed components.

Validation: `node --test tests/*.test.js` and `npm run build`. Browser checks cover pin selection, wire creation/undo, front/back reference images, corrected component clearances, removed-component migration and console errors. Routing tests check exact endpoints and distinct lanes. Actual electrical operation remains untested.
