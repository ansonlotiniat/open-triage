import { describe, expect, it } from "vitest";
import { assessPatient, rankPatients, type PatientCase } from "../src/index";

describe("open-triage", () => {
  it("escalates severe cases into resuscitation", () => {
    const decision = assessPatient({
      id: "p1",
      age: 71,
      heartRate: 132,
      systolicBp: 82,
      oxygenSaturation: 88,
      temperatureC: 39,
      painLevel: 9,
      waitMinutes: 8,
      symptoms: ["breathing_distress"]
    });

    expect(decision.acuity).toBeLessThanOrEqual(2);
    expect(decision.recommendedQueue).not.toBe("fast-track");
    expect(decision.explanation).toContain("low oxygen saturation is the dominant risk driver");
  });

  it("preserves fairness boosts without overpowering clinical emergencies", () => {
    const cases: PatientCase[] = [
      {
        id: "stable-access-barrier",
        age: 22,
        heartRate: 82,
        systolicBp: 122,
        oxygenSaturation: 99,
        temperatureC: 36.9,
        painLevel: 2,
        waitMinutes: 240,
        symptoms: [],
        languageBarrier: true,
        hasPrimaryCare: false
      },
      {
        id: "chest-pain",
        age: 58,
        heartRate: 116,
        systolicBp: 111,
        oxygenSaturation: 95,
        temperatureC: 37.4,
        painLevel: 8,
        waitMinutes: 12,
        symptoms: ["chest_pain"]
      }
    ];

    const ranked = rankPatients(cases);
    expect(ranked[0]?.id).toBe("chest-pain");
    expect(ranked[1]?.equityBoost).toBeGreaterThan(0);
  });
});
