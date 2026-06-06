import { clamp, normalize, sigmoid, weightedScore, type Criterion } from "./core/index";

export type SymptomFlag =
  | "chest_pain"
  | "stroke_signs"
  | "severe_bleeding"
  | "breathing_distress"
  | "pregnancy"
  | "immunocompromised"
  | "mental_health_crisis";

export interface PatientCase {
  id: string;
  age: number;
  heartRate: number;
  systolicBp: number;
  oxygenSaturation: number;
  temperatureC: number;
  painLevel: number;
  waitMinutes: number;
  symptoms: SymptomFlag[];
  languageBarrier?: boolean;
  hasPrimaryCare?: boolean;
}

export interface TriageDecision {
  id: string;
  acuity: 1 | 2 | 3 | 4 | 5;
  priorityScore: number;
  riskScore: number;
  equityBoost: number;
  recommendedQueue: "resuscitation" | "emergent" | "urgent" | "standard" | "fast-track";
  explanation: string[];
}

const HIGH_RISK_FLAGS = new Set<SymptomFlag>([
  "chest_pain",
  "stroke_signs",
  "severe_bleeding",
  "breathing_distress",
  "mental_health_crisis"
]);

export function assessPatient(patient: PatientCase): TriageDecision {
  const explanations: string[] = [];
  const riskInputs = {
    oxygen: normalize(94 - patient.oxygenSaturation, 0, 12),
    heartRate: normalize(Math.abs(patient.heartRate - 85), 10, 75),
    bloodPressure: normalize(100 - patient.systolicBp, 0, 45),
    fever: normalize(patient.temperatureC - 37.8, 0, 3.8),
    age: normalize(patient.age, 55, 95),
    pain: patient.painLevel / 10,
    symptomSeverity: patient.symptoms.filter((flag) => HIGH_RISK_FLAGS.has(flag)).length / 3
  };

  const criteria: Criterion<typeof riskInputs>[] = [
    { name: "oxygen", weight: 0.24, score: (input) => input.oxygen },
    { name: "symptomSeverity", weight: 0.2, score: (input) => input.symptomSeverity },
    { name: "bloodPressure", weight: 0.14, score: (input) => input.bloodPressure },
    { name: "heartRate", weight: 0.12, score: (input) => input.heartRate },
    { name: "fever", weight: 0.1, score: (input) => input.fever },
    { name: "age", weight: 0.1, score: (input) => input.age },
    { name: "pain", weight: 0.1, score: (input) => input.pain }
  ];

  const riskScore = clamp(sigmoid((weightedScore(riskInputs, criteria) - 0.42) * 6), 0, 1);
  let equityBoost = 0;
  if (patient.languageBarrier) equityBoost += 0.05;
  if (patient.hasPrimaryCare === false) equityBoost += 0.04;
  if (patient.waitMinutes > 120) equityBoost += normalize(patient.waitMinutes, 120, 360) * 0.08;
  if (patient.symptoms.includes("pregnancy")) equityBoost += 0.04;
  if (patient.symptoms.includes("immunocompromised")) equityBoost += 0.04;

  const priorityScore = clamp(riskScore + equityBoost, 0, 1);
  const acuity = scoreToAcuity(priorityScore, patient.symptoms);
  const recommendedQueue = acuityToQueue(acuity);

  if (patient.oxygenSaturation < 92) explanations.push("low oxygen saturation is the dominant risk driver");
  if (patient.symptoms.some((flag) => HIGH_RISK_FLAGS.has(flag))) {
    explanations.push("high-risk symptom flags require clinician review");
  }
  if (equityBoost > 0) explanations.push("equity safeguards raised priority for access barriers or prolonged wait");
  if (patient.waitMinutes > 120) explanations.push("wait time crossed a safety threshold");

  return {
    id: patient.id,
    acuity,
    priorityScore: round(priorityScore),
    riskScore: round(riskScore),
    equityBoost: round(equityBoost),
    recommendedQueue,
    explanation: explanations
  };
}

export function rankPatients(patients: readonly PatientCase[]): TriageDecision[] {
  return patients
    .map(assessPatient)
    .sort((a, b) => a.acuity - b.acuity || b.priorityScore - a.priorityScore);
}

function scoreToAcuity(score: number, symptoms: readonly SymptomFlag[]): 1 | 2 | 3 | 4 | 5 {
  if (symptoms.includes("stroke_signs") || symptoms.includes("severe_bleeding") || score >= 0.86) return 1;
  if (score >= 0.68 || symptoms.includes("chest_pain") || symptoms.includes("breathing_distress")) return 2;
  if (score >= 0.45) return 3;
  if (score >= 0.25) return 4;
  return 5;
}

function acuityToQueue(acuity: 1 | 2 | 3 | 4 | 5): TriageDecision["recommendedQueue"] {
  if (acuity === 1) return "resuscitation";
  if (acuity === 2) return "emergent";
  if (acuity === 3) return "urgent";
  if (acuity === 4) return "standard";
  return "fast-track";
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
