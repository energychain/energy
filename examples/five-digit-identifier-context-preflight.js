#!/usr/bin/env node
/**
 * Public-safe Beispiel: fünfstellige Zahlen anhand ihres Textkontexts
 * vorsortieren. Kein Netzwerkzugriff, kein Ortsregister und keine Aussage,
 * dass eine Zahl tatsächlich eine vergebene Postleitzahl ist.
 */

const samples = [
  {
    sampleId: "CTX-SYN-01",
    text: "Prüfidentifikator 55001 in der Marktkommunikation",
    expected: "domain-identifier"
  },
  {
    sampleId: "CTX-SYN-02",
    text: "Vorgang 69115 bleibt offen",
    expected: "generic-identifier"
  },
  {
    sampleId: "CTX-SYN-03",
    text: "PLZ: 69115",
    expected: "postal-context-candidate"
  },
  {
    sampleId: "CTX-SYN-04",
    text: "Anlagen in 69115 Heidelberg",
    expected: "postal-context-candidate"
  },
  {
    sampleId: "CTX-SYN-05",
    text: "69115",
    fieldRole: "location-value",
    expected: "postal-context-candidate"
  },
  {
    sampleId: "CTX-SYN-06",
    text: "Bitte 13002 prüfen",
    expected: "ambiguous-five-digit-value"
  }
];

const domainIdentifierLabels = [
  "prüfidentifikator",
  "vorgang",
  "referenz",
  "prozess-id",
  "fall-id"
];
const postalLabels = ["plz", "postleitzahl"];
const knownPlaceTokens = ["heidelberg", "sinsheim", "berlin"];

function firstFiveDigitValue(text) {
  const match = String(text || "").match(/\b\d{5}\b/u);
  return match ? match[0] : null;
}

function classifyFiveDigitContext(sample) {
  const text = String(sample.text || "").trim();
  const lower = text.toLocaleLowerCase("de-DE");
  const value = firstFiveDigitValue(text);

  if (!value) return { value: null, classification: "no-five-digit-value", reasons: [] };

  const hasPostalLabel = postalLabels.some((label) =>
    new RegExp(`\\b${label}\\s*[:.-]?\\s*${value}\\b`, "iu").test(text)
  );
  const hasPlaceToken = knownPlaceTokens.some((place) => lower.includes(place));
  const isLocationValue = sample.fieldRole === "location-value" && text === value;
  const domainLabel = domainIdentifierLabels.find((label) => lower.includes(label));

  if (hasPostalLabel || hasPlaceToken || isLocationValue) {
    return {
      value,
      classification: "postal-context-candidate",
      reasons: [
        hasPostalLabel ? "postal-label" : null,
        hasPlaceToken ? "place-token" : null,
        isLocationValue ? "explicit-location-field" : null
      ].filter(Boolean)
    };
  }

  if (domainLabel) {
    return {
      value,
      classification: domainLabel === "prüfidentifikator"
        ? "domain-identifier"
        : "generic-identifier",
      reasons: [`identifier-label:${domainLabel}`]
    };
  }

  return {
    value,
    classification: "ambiguous-five-digit-value",
    reasons: ["digits-alone-are-insufficient"]
  };
}

const results = samples.map((sample) => ({
  sampleId: sample.sampleId,
  expected: sample.expected,
  ...classifyFiveDigitContext(sample)
}));

const findings = results
  .filter((result) => result.classification !== result.expected)
  .map((result) => `${result.sampleId}: expected_${result.expected}_got_${result.classification}`);

const counts = results.reduce((summary, result) => {
  summary[result.classification] = (summary[result.classification] || 0) + 1;
  return summary;
}, {});

console.log(JSON.stringify({
  mode: "five-digit-identifier-context-local-preflight",
  sourceClass: "synthetic-local-fixture",
  networkCalls: 0,
  contextContractValid: findings.length === 0,
  sampleCount: results.length,
  counts,
  findings,
  results,
  boundary: "Der lokale Kontexttest erkennt nur sprachliche Hinweise. Er bestätigt weder eine vergebene Postleitzahl noch einen Ort, eine Adresse, eine Marktrolle oder einen fachlich gültigen Identifikator."
}, null, 2));
