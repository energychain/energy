#!/usr/bin/env node
/**
 * Public-safe Beispiel: einen synthetischen Verarbeitungsnachweis lokal auf
 * Reihenfolge und Methodenklassen prüfen. Keine Prompts, Falldaten oder APIs.
 */

const steps = [
  {
    stepId: 'STEP-SYN-1',
    sequence: 1,
    methodClass: 'regelbasiert',
    component: 'synthetic-intake-check',
    outcome: 'structure-accepted'
  },
  {
    stepId: 'STEP-SYN-2',
    sequence: 2,
    methodClass: 'generativ',
    component: 'synthetic-draft',
    phase: 'draft',
    model: '',
    outcome: 'draft-created'
  },
  {
    stepId: 'STEP-SYN-4',
    sequence: 4,
    methodClass: 'menschlich',
    component: 'synthetic-review',
    outcome: 'returned-for-completion'
  }
];

const allowedMethodClasses = new Set([
  'regelbasiert',
  'statistisch',
  'generativ',
  'menschlich'
]);

function inspectProcessingTrace(processingSteps) {
  const findings = [];
  const seenStepIds = new Set();
  const orderedSteps = [...processingSteps].sort((a, b) => a.sequence - b.sequence);

  for (const step of orderedSteps) {
    if (!step.stepId || seenStepIds.has(step.stepId)) {
      findings.push({
        level: 'error',
        code: step.stepId ? 'DUPLICATE_STEP_ID' : 'MISSING_STEP_ID',
        stepId: step.stepId || null
      });
    }
    if (step.stepId) seenStepIds.add(step.stepId);

    if (!Number.isInteger(step.sequence) || step.sequence < 1) {
      findings.push({ level: 'error', code: 'INVALID_SEQUENCE', stepId: step.stepId });
    }

    if (!allowedMethodClasses.has(step.methodClass)) {
      findings.push({
        level: 'error',
        code: 'UNKNOWN_METHOD_CLASS',
        stepId: step.stepId,
        methodClass: step.methodClass
      });
    }

    if (!step.component || !step.outcome) {
      findings.push({
        level: 'error',
        code: 'INCOMPLETE_VISIBLE_STEP',
        stepId: step.stepId
      });
    }

    if (step.methodClass === 'generativ' && (!step.phase || !step.model)) {
      findings.push({
        level: 'error',
        code: 'MISSING_MODEL_CALL_METADATA',
        stepId: step.stepId,
        missing: ['phase', 'model'].filter((field) => !step[field])
      });
    }
  }

  orderedSteps.forEach((step, index) => {
    const expectedSequence = index + 1;
    if (step.sequence !== expectedSequence) {
      findings.push({
        level: 'error',
        code: 'NON_CONTIGUOUS_SEQUENCE',
        stepId: step.stepId,
        expectedSequence,
        actualSequence: step.sequence
      });
    }
  });

  return {
    stepCount: orderedSteps.length,
    orderedStepIds: orderedSteps.map((step) => step.stepId),
    methodClasses: [...new Set(orderedSteps.map((step) => step.methodClass))],
    findings,
    processingTraceContractValid: findings.every((finding) => finding.level !== 'error')
  };
}

const result = {
  mode: 'processing-trace-method-class-preflight',
  sourceClass: 'synthetic-local-fixture',
  visibleFields: ['stepId', 'sequence', 'methodClass', 'component', 'phase', 'model', 'outcome'],
  ...inspectProcessingTrace(steps),
  safeNextStep: 'Fehlende Reihenfolgeposition ergänzen und bei generativen Schritten Phase sowie Modellkennung sichtbar dokumentieren.',
  boundary: 'Der Preflight prüft nur die Form des Verarbeitungsnachweises, nicht Ergebnisqualität, Prompt-Inhalt oder fachliche Richtigkeit.',
  networkCalls: 0
};

console.log(JSON.stringify(result, null, 2));
