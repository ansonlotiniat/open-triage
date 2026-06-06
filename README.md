# Open Triage

Open Triage is an explainable emergency-department triage prototype. It ranks patient cases by clinical risk and includes limited equity boosts for access barriers such as language barriers, lack of primary care, pregnancy, immunocompromise, and prolonged waiting.

## Why It Matters

Emergency departments must act quickly, but opaque triage logic can hide inequities. This prototype makes prioritization inspectable: every case returns an acuity level, a recommended queue, a risk score, an equity boost, and explanations.

## Technical Highlights

- Weighted clinical risk model over oxygen saturation, blood pressure, heart rate, fever, age, pain, and symptom flags.
- Logistic score calibration to avoid brittle threshold-only decisions.
- Explainability strings for dominant risk drivers.
- Fairness safeguards that can raise priority without overriding severe emergencies.

## Run

```bash
npm test -- projects/open-triage
```

## Next Steps

- Calibrate against de-identified triage datasets.
- Add bias audits across language, insurance, age, and disability proxies.
- Build a clinician-facing review interface.

## Install

```bash
npm install
npm test
npm run typecheck
```

## Repository Notes

This repository is intentionally standalone. The small `src/core` folder contains shared math, graph, geo, and optimization helpers needed by this project so it can be cloned and reviewed independently.
