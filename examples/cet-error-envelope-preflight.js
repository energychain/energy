#!/usr/bin/env node
/**
 * Public-safe Beispiel: sichtbare API-Fehler als synthetischen Vertrag prüfen.
 * Kein Netzwerkzugriff, keine echten Requests und keine Inhalte in Logdatensätzen.
 */

const allowedPhases = new Set(["intake", "validation", "processing", "response"]);
const allowedClasses = new Set(["invalid_input", "missing_context", "temporary_failure", "boundary_refusal"]);
const forbiddenLogKeys = new Set(["prompt", "requestBody", "responseBody", "messageContent", "attachment"]);

const fixtures = [
  {
    fixtureId: "ERR-SYN-001",
    error: {
      correlationId: "req-syn-a17f",
      phase: "validation",
      errorClass: "missing_context",
      status: 422,
      occurredAt: "2026-12-04T08:30:00Z",
      safeNextStep: "Fehlende Marktrolle ergänzen und erneut prüfen.",
      message: "Die Marktrolle fehlt. Fehlende Marktrolle ergänzen und erneut prüfen. (Referenz req-syn-a17f)"
    },
    logRecord: {
      correlationId: "req-syn-a17f",
      route: "/v1/chat/completions",
      status: 422,
      errorClass: "missing_context",
      occurredAt: "2026-12-04T08:30:00Z"
    }
  },
  {
    fixtureId: "ERR-SYN-002",
    error: {
      correlationId: "req-syn-b204",
      phase: "processing",
      errorClass: "temporary_failure",
      status: 503,
      occurredAt: "2026-12-04T08:31:00Z",
      safeNextStep: "Später mit derselben Referenz erneut versuchen.",
      message: "Die Verarbeitung ist vorübergehend nicht verfügbar. Später mit derselben Referenz erneut versuchen. (Referenz req-syn-b204)"
    },
    logRecord: {
      correlationId: "req-syn-b204",
      route: "/v1/responses",
      status: 503,
      errorClass: "temporary_failure",
      occurredAt: "2026-12-04T08:31:00Z"
    }
  },
  {
    fixtureId: "ERR-SYN-003",
    error: {
      correlationId: "req-syn-c915",
      phase: "response",
      errorClass: "boundary_refusal",
      status: 403,
      occurredAt: "2026-12-04T08:32:00Z",
      safeNextStep: "Die Anfrage ohne produktive Aktion als Reviewfrage formulieren.",
      message: "Die angeforderte Aktion liegt außerhalb der erlaubten Grenze. Die Anfrage ohne produktive Aktion als Reviewfrage formulieren. (Referenz req-syn-c915)"
    },
    logRecord: {
      correlationId: "req-syn-c915",
      route: "/v1/chat/completions",
      status: 403,
      errorClass: "boundary_refusal",
      occurredAt: "2026-12-04T08:32:00Z"
    }
  }
];

function isIsoTimestamp(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) && value.includes("T");
}

function validateFixture(fixture) {
  const findings = [];
  const { error, logRecord } = fixture;

  if (!/^req-syn-[a-z0-9]+$/u.test(error.correlationId || "")) findings.push("invalid_reference");
  if (!allowedPhases.has(error.phase)) findings.push("unknown_phase");
  if (!allowedClasses.has(error.errorClass)) findings.push("unknown_error_class");
  if (!Number.isInteger(error.status) || error.status < 400 || error.status > 599) findings.push("invalid_status");
  if (!isIsoTimestamp(error.occurredAt)) findings.push("invalid_time");
  if (!String(error.safeNextStep || "").trim()) findings.push("missing_safe_next_step");
  if (!String(error.message || "").includes(error.safeNextStep)) findings.push("message_missing_next_step");
  if (!String(error.message || "").includes(`Referenz ${error.correlationId}`)) findings.push("message_missing_reference");

  for (const key of ["correlationId", "status", "errorClass", "occurredAt"]) {
    if (logRecord[key] !== error[key]) findings.push(`log_mismatch:${key}`);
  }
  const exposedKeys = Object.keys(logRecord).filter((key) => forbiddenLogKeys.has(key));
  if (exposedKeys.length) findings.push(`log_contains_content:${exposedKeys.join(",")}`);

  return {
    fixtureId: fixture.fixtureId,
    valid: findings.length === 0,
    reference: error.correlationId,
    phase: error.phase,
    errorClass: error.errorClass,
    status: error.status,
    safeNextStep: error.safeNextStep,
    logKeys: Object.keys(logRecord),
    findings
  };
}

const results = fixtures.map(validateFixture);
const findings = results.flatMap((result) =>
  result.findings.map((finding) => `${result.fixtureId}: ${finding}`)
);

console.log(JSON.stringify({
  mode: "cet-error-envelope-local-preflight",
  sourceClass: "synthetic-local-fixture",
  networkCalls: 0,
  envelopeContractValid: findings.length === 0,
  fixtureCount: results.length,
  findings,
  results,
  boundary: "Der lokale Formtest prüft sichtbare Fehlerfelder und inhaltsarme Logmetadaten. Er beweist weder Verfügbarkeit, Datenschutz, Berechtigung, Fehlerursache noch die erfolgreiche Ausführung des nächsten Schritts."
}, null, 2));
