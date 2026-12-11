#!/usr/bin/env node
const evidence = [
  {
    id: 'EV-SYN-1',
    kind: 'observation',
    text: 'Der synthetische Klärfall ist seit 18 Tagen offen.'
  },
  {
    id: 'EV-SYN-2',
    kind: 'observation',
    text: 'Für zwei synthetische Buchungen fehlt noch der fachliche Abgleich.'
  }
];

const statements = [
  {
    id: 'SYN-1',
    text: 'Die Verjährung ist bereits eingetreten.',
    kind: 'consequence',
    consequenceType: 'legal',
    mode: 'fact',
    evidenceRefs: []
  },
  {
    id: 'SYN-2',
    text: 'Eine mögliche Liquiditätswirkung ist als Hypothese zu prüfen.',
    kind: 'consequence',
    consequenceType: 'financial',
    mode: 'hypothesis',
    evidenceRefs: ['EV-SYN-2']
  },
  {
    id: 'SYN-3',
    text: 'Hat eine befugte Funktion eine Servicezusage dokumentiert?',
    kind: 'consequence',
    consequenceType: 'organisational',
    mode: 'open_question',
    evidenceRefs: [],
    presupposesOutcome: false
  },
  {
    id: 'SYN-4',
    text: 'Der synthetische Klärfall ist seit 18 Tagen offen.',
    kind: 'observation',
    mode: 'fact',
    evidenceRefs: ['EV-SYN-1']
  },
  {
    id: 'SYN-5',
    text: 'Die interne Prüfung hat einen Mangel festgestellt.',
    kind: 'consequence',
    consequenceType: 'audit',
    mode: 'fact',
    evidenceRefs: ['EV-SYN-404']
  }
];

const consequenceTypes = new Set(['legal', 'financial', 'regulatory', 'audit', 'organisational']);
const modes = new Set(['fact', 'hypothesis', 'open_question']);
const evidenceIds = new Set(evidence.map((item) => item.id));

function checkStatement(statement) {
  const findings = [];
  const missingEvidence = (statement.evidenceRefs || []).filter((id) => !evidenceIds.has(id));

  if (missingEvidence.length) {
    findings.push({
      level: 'error',
      code: 'UNKNOWN_EVIDENCE_REF',
      statementId: statement.id,
      refs: missingEvidence,
      note: 'Die Aussage verweist auf keinen vorhandenen synthetischen Beleg.'
    });
  }

  if (statement.kind !== 'consequence') return findings;

  if (!consequenceTypes.has(statement.consequenceType)) {
    findings.push({
      level: 'error',
      code: 'UNKNOWN_CONSEQUENCE_TYPE',
      statementId: statement.id,
      note: 'Die behauptete Folge ist keiner bekannten Prüfklasse zugeordnet.'
    });
  }

  if (!modes.has(statement.mode)) {
    findings.push({
      level: 'error',
      code: 'UNKNOWN_MODE',
      statementId: statement.id,
      note: 'Die Folge ist weder Tatsache, Hypothese noch offene Prüffrage.'
    });
  }

  if (statement.mode === 'fact' && !(statement.evidenceRefs || []).length) {
    findings.push({
      level: 'error',
      code: 'UNBACKED_CONSEQUENCE',
      statementId: statement.id,
      note: 'Eine Folge wird als Tatsache dargestellt, aber kein Beleg ist benannt.'
    });
  }

  if (statement.mode === 'hypothesis' && !(statement.evidenceRefs || []).length) {
    findings.push({
      level: 'warning',
      code: 'HYPOTHESIS_WITHOUT_OBSERVATION',
      statementId: statement.id,
      note: 'Auch eine Hypothese sollte auf einer benannten Beobachtung aufsetzen.'
    });
  }

  if (statement.mode === 'open_question' && statement.presupposesOutcome !== false) {
    findings.push({
      level: 'error',
      code: 'PRESUPPOSING_QUESTION',
      statementId: statement.id,
      note: 'Die Prüffrage muss neutral bleiben und darf das Ergebnis nicht voraussetzen.'
    });
  }

  return findings;
}

const findings = statements.flatMap(checkStatement);
const result = {
  consequenceReviewContractValid: findings.every((finding) => finding.level !== 'error'),
  evidenceCount: evidence.length,
  statementCount: statements.length,
  consequenceModes: statements
    .filter((statement) => statement.kind === 'consequence')
    .reduce((acc, statement) => {
      acc[statement.mode] = (acc[statement.mode] || 0) + 1;
      return acc;
    }, {}),
  findings,
  safeNextStep: 'Als Tatsache formulierte Folgen belegen, sonst streichen oder als neutrale offene Prüffrage führen.',
  networkCalls: 0
};

console.log(JSON.stringify(result, null, 2));
