# Review findings

**Subsequent update:** A trainer front photo and inventory answers have now been supplied. See [DECISIONS.md](DECISIONS.md). Statements below about absent photographs describe the initial review; no electrical mapping has since been verified.

The original provides a useful implementation outline but is not ready to serve as a final build specification.

| Finding | Why it matters | Proposed correction |
|---|---|---|
| MG811 absent; external CO sensor assumed | CO₂ and CO are different measurements | Add MG811; ask whether a separate CO device exists |
| Photos repeatedly treated as available | No photo/schematic is in this folder | Label placement, identity and dimensions as source claims awaiting evidence |
| Four spare ADC inputs assumed sufficient | ADXL335 + MG811 + separate analog CO would need five | Calculate occupancy after inventory and routing confirmation |
| Generic gas sensor wiring discussion | Bare MG811 and conditioned modules have different interfaces | Require module-specific heater/power and front-end evidence |
| Warm-up/calibration requirements incomplete | Raw voltage cannot automatically become ppm | Add warm-up/quality states and calibration records |
| Mixed `optional`, `pending`, `UNVERIFIED`, long proposal strings | Configuration/API/viewer can disagree | Separate verification, runtime and calibration states |
| `observed_state` for relay without feedback | A GPIO command does not prove contact movement | Record commanded state and separately identify any actual feedback |
| Rules table omits behavior required by prose | Hysteresis, hold times, priorities and stale behavior cannot be reproduced | Define complete rule and arbitration contract |
| Hardware service versus API process unclear | Multiple owners may contend for GPIO | Choose a single owner and explicit process model |
| Authentication named, account lifecycle undefined | No way specified to provision/log in/manage access | Define roles, credentials, kiosk and session behavior |
| Sampling/storage/performance unspecified | Resource use and acceptance cannot be estimated | Set rates, latency, retention, backup and display targets |
| Offline called weatherproof | Connectivity says nothing about enclosure/environmental protection | Ask indoor/outdoor use and remove implied weatherproof claim |
| DS18B20 represented as three sockets plus separate resistor | Actual sensor could be a probe or pre-resistored module | Model and wire the real package |
| Electrical validation warnings promise too much | Software lacks actual measurement of many failure conditions | Distinguish metadata checks from measured verification |
| Phase 0 says start mock implementation | Latest user asks for questions before implementing | Hold implementation until questions and scope are resolved |
| Broad requirements repeated across phases and agent prompt | Future edits may diverge | Use organized spec and decision list; retain source for traceability |

## What has not been verified

No hardware photographs, PCB continuity, rails, sensor outputs, ADC response, Pi software compatibility, display behavior or actual performance have been verified. Existing URLs and package choices in the source are references/proposals, not validation evidence.

The original handover remains unchanged. The new documents organize its requirements and record uncertainty; they do not supply invented answers.
