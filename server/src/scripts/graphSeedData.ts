import { GraphStateModel } from '../models/GraphState.js';
import { HospitalLocationModel } from '../models/HospitalLocation.js';
import { NavigationEdgeModel } from '../models/NavigationEdge.js';
import { NavigationNodeModel } from '../models/NavigationNode.js';
import { QrCheckpointModel } from '../models/QrCheckpoint.js';

export interface SeedNodeDef {
  nodeKey: string;
  floor: 1 | 2 | 3;
  name: string;
  code: string;
  type:
    | 'ROOM'
    | 'DEPARTMENT'
    | 'CORRIDOR'
    | 'ELEVATOR'
    | 'STAIRS'
    | 'ENTRANCE'
    | 'FACILITY';
  department?: string;
  description?: string;
  hours?: string;
  x: number;
  y: number;
  qrCodeId?: string;
  isAccessible: boolean;
}

export interface SeedEdgeDef {
  edgeKey: string;
  fromNodeKey: string;
  toNodeKey: string;
  floor: 1 | 2 | 3;
  toFloor?: 1 | 2 | 3;
  distanceMeters: number;
  isStepFree: boolean;
  isTransition: boolean;
}

/**
 * DEMO HOSPITAL — original, synthetic three-floor teaching layout.
 *
 * Coordinate system: 1000 x 560 SVG units, shared by every floor.
 * North is at the top. The central horizontal corridor sits at y = 310,
 * the elevator core at x = 740 and the stair core at x = 860.
 *
 * This is not a real hospital. It is a sample layout created for WardRoute
 * and must stay labelled as a demo everywhere it is displayed.
 */
export const HOSPITAL_NODES_DATA: SeedNodeDef[] = [
  // -------------------------------------------------------------------------
  // Floor 1 — Ground: entrance, reception, emergency, OPD, pharmacy
  // -------------------------------------------------------------------------
  {
    nodeKey: 'F1-N-ENTRANCE',
    floor: 1,
    name: 'Main Entrance',
    code: 'F1-ENT',
    type: 'ENTRANCE',
    description: 'Primary hospital entrance with wheelchair ramp and drop-off.',
    hours: '24/7',
    x: 90,
    y: 310,
    qrCodeId: 'WR-F1-ENTRANCE',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-RECEPTION',
    floor: 1,
    name: 'Main Lobby & Reception',
    code: 'F1-LOB',
    type: 'FACILITY',
    description: 'Visitor check-in, information desk, and wheelchair assistance.',
    hours: '24/7',
    x: 210,
    y: 430,
    qrCodeId: 'WR-F1-LOBBY',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-WAITING',
    floor: 1,
    name: 'Waiting Area',
    code: 'F1-WTG',
    type: 'FACILITY',
    description: 'Seated waiting area beside Reception with accessible washrooms nearby.',
    hours: '24/7',
    x: 210,
    y: 190,
    qrCodeId: 'WR-F1-WAITING',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-CORR-1A',
    floor: 1,
    name: 'Ground Corridor West',
    code: 'F1-CW',
    type: 'CORRIDOR',
    x: 320,
    y: 310,
    qrCodeId: 'WR-F1-CORR-1A',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-ER',
    floor: 1,
    name: 'Emergency Department',
    code: 'F1-ER',
    type: 'DEPARTMENT',
    department: 'Emergency Medicine',
    description: '24/7 Emergency & Trauma triage.',
    hours: '24/7',
    x: 380,
    y: 190,
    qrCodeId: 'WR-F1-ER',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-OPD',
    floor: 1,
    name: 'Outpatient Department (OPD)',
    code: 'F1-OPD',
    type: 'DEPARTMENT',
    department: 'Outpatient Clinics',
    description: 'General outpatient consultation rooms and clinic check-in.',
    hours: '07:00 – 20:00',
    x: 560,
    y: 190,
    qrCodeId: 'WR-F1-OPD',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-PHARMACY',
    floor: 1,
    name: 'Outpatient Pharmacy',
    code: 'F1-PHM',
    type: 'DEPARTMENT',
    department: 'Pharmacy',
    description: 'Prescription pickup and clinical consultation.',
    hours: '07:00 – 22:00',
    x: 380,
    y: 430,
    qrCodeId: 'WR-F1-PHARMACY',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-WASHROOM',
    floor: 1,
    name: 'Ground Floor Washrooms',
    code: 'F1-WC',
    type: 'FACILITY',
    description: 'Accessible and family washrooms next to the Pharmacy.',
    hours: '24/7',
    x: 530,
    y: 430,
    qrCodeId: 'WR-F1-WASHROOM',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-CORR-1B',
    floor: 1,
    name: 'Ground Corridor East',
    code: 'F1-CE',
    type: 'CORRIDOR',
    x: 650,
    y: 310,
    qrCodeId: 'WR-F1-CORR-1B',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-ELEV-A',
    floor: 1,
    name: 'Central Elevator A (F1)',
    code: 'F1-ELV',
    type: 'ELEVATOR',
    description: 'Step-free accessible elevator serving Floors 1, 2, and 3.',
    hours: '24/7',
    x: 740,
    y: 310,
    qrCodeId: 'WR-F1-ELEV-A',
    isAccessible: true,
  },
  {
    nodeKey: 'F1-N-STAIRS-A',
    floor: 1,
    name: 'East Stairwell (F1)',
    code: 'F1-STR',
    type: 'STAIRS',
    description: 'Staircase access to Floors 2 and 3 (not step-free).',
    hours: '24/7',
    x: 860,
    y: 310,
    qrCodeId: 'WR-F1-STAIRS-A',
    isAccessible: false,
  },

  // -------------------------------------------------------------------------
  // Floor 2 — First: diagnostics, ICU step-down, consultation rooms
  // -------------------------------------------------------------------------
  {
    nodeKey: 'F2-N-ELEV-A',
    floor: 2,
    name: 'Central Elevator A (F2)',
    code: 'F2-ELV',
    type: 'ELEVATOR',
    hours: '24/7',
    x: 740,
    y: 310,
    qrCodeId: 'WR-F2-ELEV-A',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-STAIRS-A',
    floor: 2,
    name: 'East Stairwell (F2)',
    code: 'F2-STR',
    type: 'STAIRS',
    hours: '24/7',
    x: 860,
    y: 310,
    qrCodeId: 'WR-F2-STAIRS-A',
    isAccessible: false,
  },
  {
    nodeKey: 'F2-N-CORR-2A',
    floor: 2,
    name: 'Diagnostics Corridor West',
    code: 'F2-CW',
    type: 'CORRIDOR',
    x: 320,
    y: 310,
    qrCodeId: 'WR-F2-CORR-2A',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-CORR-2B',
    floor: 2,
    name: 'Diagnostics Corridor East',
    code: 'F2-CE',
    type: 'CORRIDOR',
    x: 650,
    y: 310,
    qrCodeId: 'WR-F2-CORR-2B',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-LAB',
    floor: 2,
    name: 'Clinical Laboratory',
    code: 'F2-LAB',
    type: 'DEPARTMENT',
    department: 'Pathology & Labs',
    description: 'Blood draw, pathology, and specimen drop-off.',
    hours: '06:30 – 20:00',
    x: 210,
    y: 190,
    qrCodeId: 'WR-F2-LAB',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-RADIOLOGY',
    floor: 2,
    name: 'Radiology & Imaging',
    code: 'F2-RAD',
    type: 'DEPARTMENT',
    department: 'Diagnostic Imaging',
    description: 'X-Ray, MRI, CT, and Ultrasound suites.',
    hours: '07:00 – 21:00',
    x: 380,
    y: 190,
    qrCodeId: 'WR-F2-RADIOLOGY',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-CONSULT-1',
    floor: 2,
    name: 'Consultation Room 201',
    code: 'F2-C201',
    type: 'ROOM',
    department: 'Outpatient Clinics',
    hours: '08:00 – 18:00',
    x: 530,
    y: 190,
    qrCodeId: 'WR-F2-CONSULT-1',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-CONSULT-2',
    floor: 2,
    name: 'Consultation Room 202',
    code: 'F2-C202',
    type: 'ROOM',
    department: 'Outpatient Clinics',
    hours: '08:00 – 18:00',
    x: 650,
    y: 190,
    qrCodeId: 'WR-F2-CONSULT-2',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-ICU-STEPDOWN',
    floor: 2,
    name: 'ICU Step-Down Unit',
    code: 'F2-ICUS',
    type: 'DEPARTMENT',
    department: 'Critical Care',
    description: 'Step-down critical care beds for patients leaving the main ICU.',
    hours: '24/7',
    x: 220,
    y: 430,
    qrCodeId: 'WR-F2-ICU-STEPDOWN',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-NURSE-2',
    floor: 2,
    name: 'Floor 2 Nursing Station',
    code: 'F2-NS',
    type: 'FACILITY',
    hours: '24/7',
    x: 390,
    y: 430,
    qrCodeId: 'WR-F2-NURSE-2',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-CONSULT-3',
    floor: 2,
    name: 'Consultation Room 203',
    code: 'F2-C203',
    type: 'ROOM',
    department: 'Outpatient Clinics',
    hours: '08:00 – 18:00',
    x: 530,
    y: 430,
    qrCodeId: 'WR-F2-CONSULT-3',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-WASHROOM',
    floor: 2,
    name: 'Floor 2 Washrooms',
    code: 'F2-WC',
    type: 'FACILITY',
    hours: '24/7',
    x: 640,
    y: 430,
    qrCodeId: 'WR-F2-WASHROOM',
    isAccessible: true,
  },
  {
    nodeKey: 'F2-N-WAITING',
    floor: 2,
    name: 'Diagnostics Waiting Area',
    code: 'F2-WTG',
    type: 'FACILITY',
    description: 'Waiting area for Laboratory and Imaging appointments.',
    hours: '06:30 – 21:00',
    x: 750,
    y: 430,
    qrCodeId: 'WR-F2-WAITING',
    isAccessible: true,
  },

  // -------------------------------------------------------------------------
  // Floor 3 — Second: ICU, cardiology, wards, patient rooms, staff facilities
  // -------------------------------------------------------------------------
  {
    nodeKey: 'F3-N-ELEV-A',
    floor: 3,
    name: 'Central Elevator A (F3)',
    code: 'F3-ELV',
    type: 'ELEVATOR',
    hours: '24/7',
    x: 740,
    y: 310,
    qrCodeId: 'WR-F3-ELEV-A',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-STAIRS-A',
    floor: 3,
    name: 'East Stairwell (F3)',
    code: 'F3-STR',
    type: 'STAIRS',
    hours: '24/7',
    x: 860,
    y: 310,
    qrCodeId: 'WR-F3-STAIRS-A',
    isAccessible: false,
  },
  {
    nodeKey: 'F3-N-CORR-3A',
    floor: 3,
    name: 'Critical Care Corridor',
    code: 'F3-CC',
    type: 'CORRIDOR',
    x: 320,
    y: 310,
    qrCodeId: 'WR-F3-CORR-3A',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-CORR-3B',
    floor: 3,
    name: 'Ward Corridor',
    code: 'F3-WC',
    type: 'CORRIDOR',
    x: 650,
    y: 310,
    qrCodeId: 'WR-F3-CORR-3B',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-ICU',
    floor: 3,
    name: 'Intensive Care Unit (ICU)',
    code: 'F3-ICU',
    type: 'DEPARTMENT',
    department: 'Critical Care',
    description: '24/7 Intensive Care Unit. Visitor check-in required.',
    hours: '24/7',
    x: 220,
    y: 190,
    qrCodeId: 'WR-F3-ICU',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-CARDIO',
    floor: 3,
    name: 'Cardiology Department',
    code: 'F3-CRD',
    type: 'DEPARTMENT',
    department: 'Cardiology',
    description: 'Cardiac outpatient clinic and telemetry.',
    hours: '08:00 – 18:00',
    x: 380,
    y: 190,
    qrCodeId: 'WR-F3-CARDIO',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-STAFF',
    floor: 3,
    name: 'Staff Facilities & Lounge',
    code: 'F3-STF',
    type: 'FACILITY',
    description: 'Staff break room, lockers, and changing facilities.',
    hours: '24/7',
    x: 550,
    y: 190,
    qrCodeId: 'WR-F3-STAFF',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-WASHROOM',
    floor: 3,
    name: 'Floor 3 Washrooms',
    code: 'F3-WC',
    type: 'FACILITY',
    hours: '24/7',
    x: 670,
    y: 190,
    qrCodeId: 'WR-F3-WASHROOM',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-SURGERY',
    floor: 3,
    name: 'Surgical Recovery Ward',
    code: 'F3-SRG',
    type: 'ROOM',
    department: 'Surgery',
    hours: '24/7',
    x: 210,
    y: 430,
    qrCodeId: 'WR-F3-SURGERY',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-WARD-A',
    floor: 3,
    name: 'General Ward A',
    code: 'F3-WA',
    type: 'ROOM',
    department: 'Inpatient Wards',
    description: 'General inpatient beds 301–316 with shared nursing support.',
    hours: '24/7',
    x: 380,
    y: 430,
    qrCodeId: 'WR-F3-WARD-A',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-PATIENT-301',
    floor: 3,
    name: 'Patient Rooms 301–304',
    code: 'F3-P301',
    type: 'ROOM',
    department: 'Inpatient Wards',
    hours: '24/7',
    x: 550,
    y: 430,
    qrCodeId: 'WR-F3-PATIENT-301',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-NURSE-3',
    floor: 3,
    name: 'Floor 3 Nursing Station',
    code: 'F3-NS',
    type: 'FACILITY',
    hours: '24/7',
    x: 700,
    y: 430,
    qrCodeId: 'WR-F3-NURSE-3',
    isAccessible: true,
  },
  {
    nodeKey: 'F3-N-WARD-B',
    floor: 3,
    name: 'General Ward B',
    code: 'F3-WB',
    type: 'ROOM',
    department: 'Inpatient Wards',
    description: 'General inpatient beds 317–332 at the east end of the ward corridor.',
    hours: '24/7',
    x: 860,
    y: 430,
    qrCodeId: 'WR-F3-WARD-B',
    isAccessible: true,
  },
];

export const HOSPITAL_EDGES_DATA: SeedEdgeDef[] = [
  // Floor 1
  { edgeKey: 'F1-E-ENT-LOB', fromNodeKey: 'F1-N-ENTRANCE', toNodeKey: 'F1-N-RECEPTION', floor: 1, distanceMeters: 12, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-ENT-C1', fromNodeKey: 'F1-N-ENTRANCE', toNodeKey: 'F1-N-CORR-1A', floor: 1, distanceMeters: 23, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-LOB-CW', fromNodeKey: 'F1-N-RECEPTION', toNodeKey: 'F1-N-CORR-1A', floor: 1, distanceMeters: 17, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-CW-WAIT', fromNodeKey: 'F1-N-CORR-1A', toNodeKey: 'F1-N-WAITING', floor: 1, distanceMeters: 12, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-CW-ER', fromNodeKey: 'F1-N-CORR-1A', toNodeKey: 'F1-N-ER', floor: 1, distanceMeters: 14, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-CW-PHM', fromNodeKey: 'F1-N-CORR-1A', toNodeKey: 'F1-N-PHARMACY', floor: 1, distanceMeters: 14, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-ER-ELV', fromNodeKey: 'F1-N-CORR-1A', toNodeKey: 'F1-N-CORR-1B', floor: 1, distanceMeters: 33, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-C2-OPD', fromNodeKey: 'F1-N-CORR-1B', toNodeKey: 'F1-N-OPD', floor: 1, distanceMeters: 15, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-C2-WASH', fromNodeKey: 'F1-N-CORR-1B', toNodeKey: 'F1-N-WASHROOM', floor: 1, distanceMeters: 15, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-PHM-ELV', fromNodeKey: 'F1-N-CORR-1B', toNodeKey: 'F1-N-ELEV-A', floor: 1, distanceMeters: 9, isStepFree: true, isTransition: false },
  { edgeKey: 'F1-E-ELV-STR', fromNodeKey: 'F1-N-ELEV-A', toNodeKey: 'F1-N-STAIRS-A', floor: 1, distanceMeters: 12, isStepFree: true, isTransition: false },

  // Floor 2
  { edgeKey: 'F2-E-ELV-CD', fromNodeKey: 'F2-N-ELEV-A', toNodeKey: 'F2-N-CORR-2B', floor: 2, distanceMeters: 9, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-ELV-STR', fromNodeKey: 'F2-N-ELEV-A', toNodeKey: 'F2-N-STAIRS-A', floor: 2, distanceMeters: 12, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-CD-LAB', fromNodeKey: 'F2-N-CORR-2A', toNodeKey: 'F2-N-LAB', floor: 2, distanceMeters: 14, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-CD-NS', fromNodeKey: 'F2-N-CORR-2A', toNodeKey: 'F2-N-NURSE-2', floor: 2, distanceMeters: 14, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-NS-RAD', fromNodeKey: 'F2-N-CORR-2A', toNodeKey: 'F2-N-RADIOLOGY', floor: 2, distanceMeters: 12, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-LAB-RAD', fromNodeKey: 'F2-N-LAB', toNodeKey: 'F2-N-RADIOLOGY', floor: 2, distanceMeters: 17, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-C1-ICU', fromNodeKey: 'F2-N-CORR-2A', toNodeKey: 'F2-N-ICU-STEPDOWN', floor: 2, distanceMeters: 14, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-C1-C2', fromNodeKey: 'F2-N-CORR-2A', toNodeKey: 'F2-N-CORR-2B', floor: 2, distanceMeters: 33, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-C2-CON1', fromNodeKey: 'F2-N-CORR-2B', toNodeKey: 'F2-N-CONSULT-1', floor: 2, distanceMeters: 13, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-C2-CON2', fromNodeKey: 'F2-N-CORR-2B', toNodeKey: 'F2-N-CONSULT-2', floor: 2, distanceMeters: 11, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-C2-CON3', fromNodeKey: 'F2-N-CORR-2B', toNodeKey: 'F2-N-CONSULT-3', floor: 2, distanceMeters: 14, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-C2-WASH', fromNodeKey: 'F2-N-CORR-2B', toNodeKey: 'F2-N-WASHROOM', floor: 2, distanceMeters: 9, isStepFree: true, isTransition: false },
  { edgeKey: 'F2-E-C2-WAIT', fromNodeKey: 'F2-N-CORR-2B', toNodeKey: 'F2-N-WAITING', floor: 2, distanceMeters: 14, isStepFree: true, isTransition: false },

  // Floor 3
  { edgeKey: 'F3-E-ELV-CC', fromNodeKey: 'F3-N-ELEV-A', toNodeKey: 'F3-N-CORR-3A', floor: 3, distanceMeters: 42, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-ELV-WARD', fromNodeKey: 'F3-N-ELEV-A', toNodeKey: 'F3-N-CORR-3B', floor: 3, distanceMeters: 9, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-ELV-STR', fromNodeKey: 'F3-N-ELEV-A', toNodeKey: 'F3-N-STAIRS-A', floor: 3, distanceMeters: 12, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-CC-ICU', fromNodeKey: 'F3-N-CORR-3A', toNodeKey: 'F3-N-ICU', floor: 3, distanceMeters: 12, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-CC-CRD', fromNodeKey: 'F3-N-CORR-3A', toNodeKey: 'F3-N-CARDIO', floor: 3, distanceMeters: 12, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-ICU-SRG', fromNodeKey: 'F3-N-ICU', toNodeKey: 'F3-N-SURGERY', floor: 3, distanceMeters: 24, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-SRG-CRD', fromNodeKey: 'F3-N-SURGERY', toNodeKey: 'F3-N-CARDIO', floor: 3, distanceMeters: 24, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-C1-C2', fromNodeKey: 'F3-N-CORR-3A', toNodeKey: 'F3-N-CORR-3B', floor: 3, distanceMeters: 33, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-C2-WARD-A', fromNodeKey: 'F3-N-CORR-3B', toNodeKey: 'F3-N-WARD-A', floor: 3, distanceMeters: 14, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-C2-PATIENT', fromNodeKey: 'F3-N-CORR-3B', toNodeKey: 'F3-N-PATIENT-301', floor: 3, distanceMeters: 12, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-C2-NURSE', fromNodeKey: 'F3-N-CORR-3B', toNodeKey: 'F3-N-NURSE-3', floor: 3, distanceMeters: 9, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-C2-STAFF', fromNodeKey: 'F3-N-CORR-3B', toNodeKey: 'F3-N-STAFF', floor: 3, distanceMeters: 13, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-C2-WASH', fromNodeKey: 'F3-N-CORR-3B', toNodeKey: 'F3-N-WASHROOM', floor: 3, distanceMeters: 12, isStepFree: true, isTransition: false },
  { edgeKey: 'F3-E-C2-WARD-B', fromNodeKey: 'F3-N-CORR-3B', toNodeKey: 'F3-N-WARD-B', floor: 3, distanceMeters: 25, isStepFree: true, isTransition: false },

  // Floor Transitions (Elevators = Step-Free, Stairs = Not Step-Free)
  { edgeKey: 'T-ELV-1-2', fromNodeKey: 'F1-N-ELEV-A', toNodeKey: 'F2-N-ELEV-A', floor: 1, toFloor: 2, distanceMeters: 12, isStepFree: true, isTransition: true },
  { edgeKey: 'T-ELV-2-3', fromNodeKey: 'F2-N-ELEV-A', toNodeKey: 'F3-N-ELEV-A', floor: 2, toFloor: 3, distanceMeters: 12, isStepFree: true, isTransition: true },
  { edgeKey: 'T-STR-1-2', fromNodeKey: 'F1-N-STAIRS-A', toNodeKey: 'F2-N-STAIRS-A', floor: 1, toFloor: 2, distanceMeters: 10, isStepFree: false, isTransition: true },
  { edgeKey: 'T-STR-2-3', fromNodeKey: 'F2-N-STAIRS-A', toNodeKey: 'F3-N-STAIRS-A', floor: 2, toFloor: 3, distanceMeters: 10, isStepFree: false, isTransition: true },
];

export interface SeedQrCheckpointDef {
  checkpointId: string;
  hospitalId: string;
  floor: 1 | 2 | 3;
  nodeKey: string;
  locationName: string;
  isActive: boolean;
}

export const HOSPITAL_QR_CHECKPOINTS_DATA: SeedQrCheckpointDef[] =
  HOSPITAL_NODES_DATA.filter((node) => Boolean(node.qrCodeId)).map((node) => ({
    checkpointId: node.qrCodeId!.toUpperCase(),
    hospitalId: 'DEMO-HOSPITAL-01',
    floor: node.floor,
    nodeKey: node.nodeKey,
    locationName: node.name,
    isActive: true,
  }));

export async function seedHospitalGraph() {
  await GraphStateModel.findOneAndUpdate(
    { key: 'GLOBAL' },
    { $setOnInsert: { key: 'GLOBAL', graphVersion: 1 } },
    { upsert: true },
  );

  for (const n of HOSPITAL_NODES_DATA) {
    const nodeDoc = await NavigationNodeModel.findOneAndUpdate(
      { nodeKey: n.nodeKey },
      {
        // Static demo geometry may be corrected without resetting runtime
        // block state, issues, tasks, users or audit history.
        $set: {
          floor: n.floor,
          name: n.name,
          code: n.code,
          type: n.type,
          x: n.x,
          y: n.y,
          qrCodeId: n.qrCodeId,
          isAccessible: n.isAccessible,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    await HospitalLocationModel.findOneAndUpdate(
      { code: n.code },
      {
        $set: {
          name: n.name,
          floor: n.floor,
          type: n.type,
          department: n.department,
          description: n.description,
          hours: n.hours,
          qrCodeId: n.qrCodeId,
          isAccessible: n.isAccessible,
          nodeId: nodeDoc._id,
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );

    if (n.qrCodeId) {
      await QrCheckpointModel.findOneAndUpdate(
        { checkpointId: n.qrCodeId.toUpperCase() },
        {
          $set: {
            hospitalId: 'DEMO-HOSPITAL-01',
            floor: n.floor,
            nodeKey: n.nodeKey,
            locationName: n.name,
            label: n.name,
          },
          // Never overwrite an Admin's activate/deactivate decision on reseed.
          $setOnInsert: { isActive: true },
        },
        { upsert: true, setDefaultsOnInsert: true },
      );
    }
  }

  for (const e of HOSPITAL_EDGES_DATA) {
    await NavigationEdgeModel.findOneAndUpdate(
      { edgeKey: e.edgeKey },
      {
        $set: {
          fromNodeKey: e.fromNodeKey,
          toNodeKey: e.toNodeKey,
          floor: e.floor,
          toFloor: e.toFloor,
          distanceMeters: e.distanceMeters,
          isStepFree: e.isStepFree,
          isTransition: e.isTransition,
        },
        $setOnInsert: {
          isBlocked: false,
          activeIssueIds: [],
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }
}
