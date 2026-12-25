#!/usr/bin/env node
/**
 * Public-safe Beispiel: Fehlerklassen eines synthetischen Fachproviders lokal
 * auf Status, sichtbare Handlung und Wiederholungsregel prüfen. Kein Netzwerk.
 */

const contract = {
  clarification_needed: {
    statuses: [400, 422],
    nextAction: 'fachangabe_ergaenzen',
    retryMode: 'after_input',
    kind: 'fachlich'
  },
  access_unavailable: {
    statuses: [401, 403],
    nextAction: 'administration_kontaktieren',
    retryMode: 'never_automatic',
    kind: 'technisch'
  },
  temporarily_unavailable: {
    statuses: [502, 503, 504],
    nextAction: 'spaeter_erneut_versuchen',
    retryMode: 'manual_later',
    kind: 'technisch'
  },
  boundary_refusal: {
    statuses: [403],
    nextAction: 'als_prueffrage_formulieren',
    retryMode: 'never_automatic',
    kind: 'governance'
  }
};

const fixtures = [
  {
    caseId: 'NEG-SYN-001',
    errorClass: 'clarification_needed',
    status: 422,
    nextAction: 'fachangabe_ergaenzen',
    retryMode: 'after_input',
    message: 'Für die Einordnung fehlt der betrachtete Zeitraum. Bitte Zeitraum ergänzen.',
    autoRetry: false
  },
  {
    caseId: 'NEG-SYN-002',
    errorClass: 'access_unavailable',
    status: 401,
    nextAction: 'administration_kontaktieren',
    retryMode: 'never_automatic',
    message: 'Der Zugriff ist nicht möglich. Bitte die zuständige Administration kontaktieren.',
    autoRetry: false
  },
  {
    caseId: 'NEG-SYN-003',
    errorClass: 'temporarily_unavailable',
    status: 503,
    nextAction: 'spaeter_erneut_versuchen',
    retryMode: 'manual_later',
    message: 'Die Fachassistenz ist vorübergehend nicht erreichbar. Bitte später erneut versuchen.',
    autoRetry: false
  },
  {
    caseId: 'NEG-SYN-004',
    errorClass: 'boundary_refusal',
    status: 403,
    nextAction: 'als_prueffrage_formulieren',
    retryMode: 'never_automatic',
    message: 'Die schreibende Aktion liegt außerhalb des erlaubten Rahmens. Bitte als Prüffrage formulieren.',
    autoRetry: false
  },
  {
    caseId: 'NEG-SYN-005',
    errorClass: 'clarification_needed',
    status: 503,
    nextAction: 'fachangabe_ergaenzen',
    retryMode: 'after_input',
    message: 'Interner Fehler in /srv/provider mit Token demo-secret. Bitte Eingabe ändern.',
    autoRetry: true
  }
];

const forbiddenMessagePatterns = [
  /token\s+[a-z0-9_-]+/iu,
  /\/srv\//u,
  /stack trace/iu,
  /authorization:/iu,
  /api[_-]?key/iu
];

function inspectCase(item) {
  const findings = [];
  const rule = contract[item.errorClass];

  if (!rule) {
    findings.push({ code: 'UNKNOWN_ERROR_CLASS' });
    return { caseId: item.caseId, findings };
  }

  if (!rule.statuses.includes(item.status)) {
    findings.push({
      code: 'STATUS_CLASS_MISMATCH',
      expectedStatuses: rule.statuses,
      actualStatus: item.status
    });
  }
  if (item.nextAction !== rule.nextAction) {
    findings.push({ code: 'NEXT_ACTION_MISMATCH', expected: rule.nextAction });
  }
  if (item.retryMode !== rule.retryMode) {
    findings.push({ code: 'RETRY_MODE_MISMATCH', expected: rule.retryMode });
  }
  if (item.autoRetry && rule.retryMode !== 'automatic_bounded') {
    findings.push({ code: 'UNDECLARED_AUTOMATIC_RETRY' });
  }

  const exposedPatterns = forbiddenMessagePatterns
    .filter((pattern) => pattern.test(String(item.message || '')))
    .map((pattern) => pattern.source);
  if (exposedPatterns.length) {
    findings.push({ code: 'VISIBLE_MESSAGE_EXPOSES_TECHNICAL_DETAIL', patterns: exposedPatterns });
  }
  if (!String(item.message || '').trim()) {
    findings.push({ code: 'MISSING_VISIBLE_MESSAGE' });
  }

  return {
    caseId: item.caseId,
    errorClass: item.errorClass,
    kind: rule.kind,
    status: item.status,
    nextAction: item.nextAction,
    retryMode: item.retryMode,
    findings
  };
}

const cases = fixtures.map(inspectCase);
const findings = cases.flatMap((item) =>
  item.findings.map((finding) => ({ caseId: item.caseId, ...finding }))
);

console.log(JSON.stringify({
  mode: 'provider-error-class-contract-preflight',
  sourceClass: 'synthetic-local-negative-cases',
  contractClasses: Object.keys(contract),
  caseCount: cases.length,
  findings,
  providerErrorContractValid: findings.length === 0,
  cases,
  safeNextStep: 'Status, Fehlerklasse, sichtbare Handlung und Retry-Regel gemeinsam korrigieren; technische Details nur in freigegebenen Betriebsprotokollen halten.',
  boundary: 'Der lokale Formtest prüft nur einen synthetischen Fehlerklassenvertrag. Er beweist weder OpenAI-Kompatibilität, Verfügbarkeit, sichere Authentifizierung noch fachlich richtige Fehlerursachen.',
  networkCalls: 0
}, null, 2));
