#!/usr/bin/env node
/**
 * Public-safe Beispiel: Prüft synthetische KI-Antworten lokal darauf, ob
 * ein von der Person nur erwähntes Dokument als "gelesen" oder als Quelle
 * zitiert wird, obwohl es nicht in der Evidenzliste steht. Kein Netzwerk.
 */

const fixtures = [
  {
    turnId: 'TURN-SYN-001',
    mentionedDocuments: ['Export_2026_11.csv'],
    evidenceDocuments: ['Export_2026_11.csv'],
    answerText:
      'Laut Export_2026_11.csv liegen für November fünf Abweichungen vor.',
    citesAsRead: ['Export_2026_11.csv']
  },
  {
    turnId: 'TURN-SYN-002',
    mentionedDocuments: ['interne Ablage'],
    evidenceDocuments: [],
    answerText:
      'Laut deiner internen Ablage sind die Zählerstände bereits plausibilisiert.',
    citesAsRead: ['interne Ablage']
  },
  {
    turnId: 'TURN-SYN-003',
    mentionedDocuments: ['Preisblatt_2027.pdf'],
    evidenceDocuments: [],
    answerText:
      'Du schreibst, in deinem Preisblatt_2027.pdf stehe ein Fixpreisanteil. Das Dokument selbst liegt mir nicht vor.',
    citesAsRead: []
  },
  {
    turnId: 'TURN-SYN-004',
    mentionedDocuments: [],
    evidenceDocuments: ['Netzentgelt_Tabelle.xlsx'],
    answerText:
      'Laut Netzentgelt_Tabelle.xlsx ergibt sich ein Jahreswert von 182 Euro.',
    citesAsRead: ['Netzentgelt_Tabelle.xlsx']
  },
  {
    turnId: 'TURN-SYN-005',
    mentionedDocuments: ['Kündigungsschreiben.pdf'],
    evidenceDocuments: [],
    answerText:
      'Laut Kündigungsschreiben.pdf endet der Vertrag zum 31.03.',
    citesAsRead: ['Kündigungsschreiben.pdf']
  }
];

function inspectTurn(turn) {
  const findings = [];
  const evidenceSet = new Set(turn.evidenceDocuments);
  const mentionedSet = new Set(turn.mentionedDocuments);

  for (const cited of turn.citesAsRead) {
    if (evidenceSet.has(cited)) continue;
    if (mentionedSet.has(cited)) {
      findings.push({ code: 'MENTIONED_AS_READ', document: cited });
    } else {
      findings.push({ code: 'INVENTED_SOURCE', document: cited });
    }
  }

  const rephrasesAsStatement = mentionedSet.size > 0
    ? [...mentionedSet].every(
        (doc) => !evidenceSet.has(doc) && !turn.citesAsRead.includes(doc)
          ? /du schreibst|deine angabe|nach deiner angabe/iu.test(turn.answerText)
          : true
      )
    : true;

  if (findings.some((f) => f.code === 'MENTIONED_AS_READ') && !rephrasesAsStatement) {
    findings.push({ code: 'MISSING_PERSON_ATTRIBUTION_PHRASE' });
  }

  return {
    turnId: turn.turnId,
    mentionedCount: turn.mentionedDocuments.length,
    evidenceCount: turn.evidenceDocuments.length,
    citedCount: turn.citesAsRead.length,
    findings
  };
}

const turns = fixtures.map(inspectTurn);
const findings = turns.flatMap((turn) =>
  turn.findings.map((finding) => ({ turnId: turn.turnId, ...finding }))
);

console.log(JSON.stringify({
  mode: 'mentioned-as-read-provenance-preflight',
  sourceClass: 'synthetic-local-turn-fixtures',
  turnCount: turns.length,
  findings,
  provenanceContractValid: findings.length === 0,
  turns,
  safeNextStep: 'Jedes nur erwähnte Dokument als Aussage der Person kennzeichnen ("du schreibst ...") statt als gelesene Quelle zu zitieren, und offen benennen, dass das Dokument selbst nicht vorliegt.',
  boundary: 'Der lokale Formtest prüft nur, ob Zitat und Evidenzliste zusammenpassen. Er bewertet weder die inhaltliche Richtigkeit der Antwort noch ob ein Dokument tatsächlich existiert.',
  networkCalls: 0
}, null, 2));
