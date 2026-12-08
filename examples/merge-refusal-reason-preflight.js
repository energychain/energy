#!/usr/bin/env node
const fixtures = [
  {
    pairId: 'PAIR-SYN-1',
    caseIdA: 'CASE-SYN-101',
    caseIdB: 'CASE-SYN-204',
    similarityScore: 0.91,
    decision: 'merge_confirmed',
    reasonCode: 'SAME_METER_SAME_PERIOD',
    reasonText: 'Beide Fälle beziehen sich auf dieselbe Zählpunktnummer und denselben Abrechnungszeitraum.'
  },
  {
    pairId: 'PAIR-SYN-2',
    caseIdA: 'CASE-SYN-305',
    caseIdB: 'CASE-SYN-306',
    similarityScore: 0.74,
    decision: 'stay_separate',
    reasonCode: 'DIFFERENT_CUSTOMER_CONTEXT',
    reasonText: ''
  },
  {
    pairId: 'PAIR-SYN-3',
    caseIdA: 'CASE-SYN-410',
    caseIdB: 'CASE-SYN-411',
    similarityScore: 0.68,
    decision: 'stay_separate',
    reasonCode: 'INSUFFICIENT_EVIDENCE',
    reasonText: ''
  },
  {
    pairId: 'PAIR-SYN-4',
    caseIdA: 'CASE-SYN-512',
    caseIdB: 'CASE-SYN-513',
    similarityScore: 0.58,
    decision: 'stay_separate',
    reasonCode: '',
    reasonText: ''
  },
  {
    pairId: 'PAIR-SYN-5',
    caseIdA: 'CASE-SYN-620',
    caseIdB: 'CASE-SYN-621',
    similarityScore: 0.83,
    decision: 'merge_confirmed',
    reasonCode: 'SHARED_BASIS',
    reasonText: ''
  }
];

const validSeparateReasonCodes = [
  'DIFFERENT_CUSTOMER_CONTEXT',
  'INSUFFICIENT_EVIDENCE',
  'CONFLICTING_TIMESTAMPS',
  'MANUAL_REVIEW_PENDING'
];

function checkPair(pair) {
  const findings = [];
  if (!['merge_confirmed', 'stay_separate'].includes(pair.decision)) {
    findings.push({ level: 'error', code: 'UNKNOWN_DECISION', note: `${pair.pairId}: Entscheidung ${pair.decision} ist kein zulässiger Wert.` });
  }
  if (pair.decision === 'stay_separate') {
    if (!pair.reasonCode) {
      findings.push({ level: 'error', code: 'MISSING_REASON_CODE', note: `${pair.pairId}: Trennung ohne Grundcode ist nicht nachvollziehbar.` });
    } else if (!validSeparateReasonCodes.includes(pair.reasonCode)) {
      findings.push({ level: 'warning', code: 'UNKNOWN_REASON_CODE', note: `${pair.pairId}: Grundcode ${pair.reasonCode} ist nicht in der bekannten Liste.` });
    }
  }
  if (pair.decision === 'merge_confirmed') {
    if (!pair.reasonText && !pair.reasonCode) {
      findings.push({ level: 'error', code: 'MISSING_MERGE_BASIS', note: `${pair.pairId}: Zusammenführung ohne erkennbare Basis (Text oder Code).` });
    }
    if (pair.caseIdA === pair.caseIdB) {
      findings.push({ level: 'error', code: 'SELF_MERGE', note: `${pair.pairId}: Ein Fall kann nicht mit sich selbst zusammengeführt werden.` });
    }
  }
  return findings;
}

function evaluate(pairs) {
  const findings = pairs.flatMap(checkPair);
  const byDecision = pairs.reduce((acc, pair) => {
    acc[pair.decision] = (acc[pair.decision] || 0) + 1;
    return acc;
  }, {});
  return {
    pairRegisterContractValid: findings.every((finding) => finding.level !== 'error'),
    pairCount: pairs.length,
    decisions: byDecision,
    findings,
    networkCalls: 0
  };
}

console.log(JSON.stringify(evaluate(fixtures), null, 2));
