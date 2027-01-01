import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Box, boxesOf, type NamedParts } from './apollo/cabinBoxes'
import { toCmFrame } from './apollo/csmNassp'
import { stageLifts, toLmFrame } from './apollo/lmNassp'
import { NASSP_MESHES, nasspFile } from './apollo/nassp'
import { readOrbiterMesh } from './spacecraft/orbiterMesh'

// Where the controls and the equipment of the two cockpits are, for the tours on board to frame
// them: each one's box in its craft's frame (metres), from the names Project Apollo - NASSP gives the
// parts of its meshes (which switch is which: its lemvc.cpp and saturnvc.cpp).
//
// `npm run build-cabin-boxes`: packages/app/src/learn/apollo/cabinBoxes.json

const EAGLE: NamedParts = {
  windowScale: /^LPD$/,
  attitudeController: /^ACA_CMR$/,
  thrustController: /^TTCA_CDR_/,
  attitudeBall: /^FDAI.*_cdr$/,
  tapeMeter: /^Panel1_Tapemeter/,
  contactLight: /^L10_ContactLight$/,
  computer: /^(PB_P4|DSKY_)/,
  abort: /^AbortButton$/,
  abortStage: /^AbortStageButton$/,
  engineArm: /^Sw_P1_12$/,
  engineStart: /^StartButton$/,
  engineStop: /^StopButtonCDR$/,
  warningLights: /^CW_Frame$/,
  breakers: /^CB_P16/,
  engineArmBreaker: /^CB_P16R2_07$/,
  telescope: /^AOT$/,
  hoses: /^Suit_Flow_Hose/,
  oxygenValves: /^Rot_(DesO2|AscO2_1|AscO2_2|PressRegA|PressRegB|CabinRepress|PlssFill)$/,
  canisters: /^ECS_Frame_Rot_Canister/,
  waterGun: /^Water_Dispenser$/,
  waterValves: /^Water_Control_Module$/,
  rearBags: /^Lefthand_Rear_Bags/,
  engineCover: /^Ascent_Engine_Cover$/,
  backpack: /^PLSS$/,
  forwardHatch: /^FwdHatch$/,
  overheadHatch: /^UpperHatch$/,
}

const COLUMBIA: NamedParts = {
  attitudeController: { labels: /^RHC$/, port: true },
  translationController: /^THChandle$/,
  attitudeBall: /^FDAI.*_L$/,
  computer: /^(PB_P2_|DSKY_P2$|DSKY_Lights)/,
  engineSwitches: /^Sw_P1_2[34]$/,
  thrustOn: /^PB_P1_10$/,
  entryMonitor: /^(EMS_Scroll|EMSDeltaV)/,
  warningLights: /^Caution_n_Warnings_Frame$/,
  fuelCells: /^Needle_P3_/,
  cabinPressure: /^Needle_P2_16$/,
  altimeter: /^Altimeter_Cover$/,
  parachutes: /^PB_P1_0[5-7]$/,
  suitFlow: /^Panel30[0-2]_SuitFlowValve_Handle$/,
  oxygenValves: /^Rot_P326_0[4-6]$/,
  cabinRelief: /^Cab_Press_Rel_Handle[12]$/,
  hotWater: /^Panel305_FootPrepWater_Lever01$/,
  coldWater: /^Panel305_FootPrepWater_Lever02$/,
  waterNozzle: /^Panel305_WaterPipe$/,
  telescope: /^Group_10_02_Optics_Teleskop$/,
  sextant: /^Group_10_02_Sextant_Eyepiece$/,
  navigatorComputer: /^(Group_10_03|DSKY_LIGHT_LEB)/,
  urineDump: /^Rot_LEB_Right_01$/,
  wasteDoor: /^WasteDisposal/,
  wasteVent: /^Rot_LEB_Right_03$/,
  sideHatch: /^SideHatch_[1-7]$/,
  forwardHatch: /^FwdHatch_01$/,
}

const parts = async (path: string) => readOrbiterMesh((await nasspFile(path)).toString('latin1')).groups

const [cockpit, descent, cabin, couches] = await Promise.all([NASSP_MESHES.cockpit, NASSP_MESHES.descent, NASSP_MESHES.cmCockpit, NASSP_MESHES.cmCouches].map(parts))
const lift = stageLifts(descent).ascent
const boxes: Record<string, Record<string, Box>> = {
  eagle: boxesOf(EAGLE, cockpit.map((group) => toLmFrame(group, lift))),
  columbia: boxesOf(COLUMBIA, [...cabin, ...couches].map((group) => toCmFrame(group))),
}
const rows = Object.entries(boxes).map(([craft, named]) => ` "${craft}": {\n${Object.entries(named).map(([name, box]) => `  "${name}": ${JSON.stringify(box)}`).join(',\n')}\n }`)
const out = join(dirname(fileURLToPath(import.meta.url)), '../../app/src/learn/apollo/cabinBoxes.json')
writeFileSync(out, `{\n${rows.join(',\n')}\n}\n`)
console.log(rows.join('\n'))
