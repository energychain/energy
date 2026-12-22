#!/usr/bin/env node
/**
 * Public-safe Beispiel: synthetische Szenariovarianten in priorisierte
 * Klärfragen übersetzen. Kein Netzwerkzugriff, keine Kunden-, Preis-,
 * Vertrags- oder realen Investitionsdaten.
 */

const baseline = {
  scenarioId: 'EOG-SYN-BASE',
  modelVersion: 'model-synthetic-v3',
  assumptions: {
    startYear: 2028,
    costIndex: 100,
    effectLagYears: 2
  },
  result: {
    indicator: 'synthetic-robustness-score',
    value: 68,
    unit: 'points'
  }
};

const variants = [
  {
    variantId: 'EOG-SYN-CONSERVATIVE',
    basedOn: 'EOG-SYN-BASE',
    modelVersion: 'model-synthetic-v3',
    purpose: 'conservative-assumption',
    assumptions: {
      startYear: 2028,
      costIndex: 112,
      effectLagYears: 2
    },
    result: {
      indicator: 'synthetic-robustness-score',
      value: 60,
      unit: 'points'
    },
    clarificationQuestions: {
      costIndex: 'Welche public-safe Grundlage begründet den höheren synthetischen Kostenindex?'
    }
  },
  {
    variantId: 'EOG-SYN-STRESS',
    basedOn: 'EOG-SYN-BASE',
    modelVersion: 'model-synthetic-v3',
    purpose: 'single-assumption-stress-test',
    assumptions: {
      startYear: 2030,
      costIndex: 100,
      effectLagYears: 2
    },
    result: {
      indicator: 'synthetic-robustness-score',
      value: 49,
      unit: 'points'
    },
    clarificationQuestions: {}
  }
];

function inspectVariant(base, variant) {
  const findings = [];
  const changedAssumptions = Object.keys(variant.assumptions).filter(
    (key) => variant.assumptions[key] !== base.assumptions[key]
  );

  if (variant.basedOn !== base.scenarioId) findings.push('BASELINE_REFERENCE_MISMATCH');
  if (variant.modelVersion !== base.modelVersion) findings.push('MODEL_VERSION_MISMATCH');
  if (!variant.purpose) findings.push('MISSING_VARIANT_PURPOSE');
  if (
    variant.result.indicator !== base.result.indicator ||
    variant.result.unit !== base.result.unit
  ) {
    findings.push('RESULT_CONTRACT_MISMATCH');
  }
  if (changedAssumptions.length === 0) findings.push('NO_ASSUMPTION_DELTA');

  const resultDelta = variant.result.value - base.result.value;
  const clarificationItems = changedAssumptions.map((assumptionKey) => ({
    assumptionKey,
    baselineValue: base.assumptions[assumptionKey],
    variantValue: variant.assumptions[assumptionKey],
    resultDelta,
    unit: variant.result.unit,
    question: variant.clarificationQuestions?.[assumptionKey] || null,
    priority: Math.abs(resultDelta) >= 10 ? 'high' : 'medium'
  }));

  const missingQuestionKeys = clarificationItems
    .filter((item) => !item.question)
    .map((item) => item.assumptionKey);
  if (missingQuestionKeys.length) findings.push('MISSING_CLARIFICATION_QUESTION');

  return {
    variantId: variant.variantId,
    purpose: variant.purpose,
    changedAssumptions,
    resultDelta: { value: resultDelta, unit: variant.result.unit },
    clarificationItems,
    missingQuestionKeys,
    findings,
    clarificationContractValid: findings.length === 0
  };
}

const comparisons = variants.map((variant) => inspectVariant(baseline, variant));
const prioritizedClarifications = comparisons
  .flatMap((comparison) => comparison.clarificationItems.map((item) => ({
    variantId: comparison.variantId,
    ...item
  })))
  .sort((a, b) => Math.abs(b.resultDelta) - Math.abs(a.resultDelta));

const result = {
  mode: 'eog-variant-clarification-preflight',
  sourceClass: 'synthetic-local-fixture',
  baseline: {
    scenarioId: baseline.scenarioId,
    modelVersion: baseline.modelVersion,
    indicator: baseline.result.indicator
  },
  comparisons,
  prioritizedClarifications,
  findings: comparisons.flatMap((comparison) =>
    comparison.findings.map((code) => ({ code, variantId: comparison.variantId }))
  ),
  safeNextStep: 'Fehlende Klärfrage ergänzen und danach fachlich prüfen, ob die geänderte Annahme tatsächlich entscheidungsrelevant ist.',
  boundary: 'Der Preflight ordnet synthetische Unterschiede und Klärfragen. Er bewertet keine Wirtschaftlichkeit, Regulierung, Tragfähigkeit oder Investitionsentscheidung.',
  networkCalls: 0
};

console.log(JSON.stringify(result, null, 2));
