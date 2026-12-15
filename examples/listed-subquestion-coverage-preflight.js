#!/usr/bin/env node
/**
 * Public-safe Beispiel: ausdrücklich gelistete Teilfragen lokal gegen eigene
 * Antwortabschnitte prüfen. Kein Netzwerkzugriff, keine Kunden- oder Falldaten.
 */

const questions = [
  { id: 'Q-SYN-1', text: 'Welche Beobachtung ist belegt?' },
  { id: 'Q-SYN-2', text: 'Welche Erklärung bleibt eine Hypothese?' },
  { id: 'Q-SYN-3', text: 'Welche Information fehlt noch?' },
  { id: 'Q-SYN-4', text: 'Welcher sichere nächste Schritt ist möglich?' }
];

const answerSections = [
  {
    id: 'A-SYN-1',
    questionRefs: ['Q-SYN-1'],
    heading: '1. Belegte Beobachtung',
    answerText: 'Das synthetische Eingangsprotokoll nennt einen Zeitstempel und einen Status.'
  },
  {
    id: 'A-SYN-2',
    questionRefs: ['Q-SYN-2', 'Q-SYN-3'],
    heading: '2. Erklärung und offene Information',
    answerText: 'Eine Ursache bleibt Hypothese; eine separate Angabe zur fehlenden Information steht noch aus.'
  }
];

const questionIds = new Set(questions.map((question) => question.id));

function inspectCoverage(listedQuestions, sections) {
  const findings = [];
  const sectionRefs = new Map();

  for (const section of sections) {
    const refs = section.questionRefs || [];

    if (!section.answerText || !section.answerText.trim()) {
      findings.push({
        level: 'error',
        code: 'EMPTY_ANSWER_SECTION',
        sectionId: section.id
      });
    }

    if (refs.length !== 1) {
      findings.push({
        level: 'error',
        code: 'SECTION_NOT_ONE_TO_ONE',
        sectionId: section.id,
        questionRefs: refs
      });
    }

    for (const questionRef of refs) {
      if (!questionIds.has(questionRef)) {
        findings.push({
          level: 'error',
          code: 'UNKNOWN_QUESTION_REF',
          sectionId: section.id,
          questionRef
        });
        continue;
      }

      const mappedSections = sectionRefs.get(questionRef) || [];
      mappedSections.push(section.id);
      sectionRefs.set(questionRef, mappedSections);
    }
  }

  for (const question of listedQuestions) {
    const mappedSections = sectionRefs.get(question.id) || [];
    if (!mappedSections.length) {
      findings.push({
        level: 'error',
        code: 'MISSING_QUESTION_SECTION',
        questionId: question.id
      });
    }
    if (mappedSections.length > 1) {
      findings.push({
        level: 'error',
        code: 'DUPLICATE_QUESTION_COVERAGE',
        questionId: question.id,
        sectionIds: mappedSections
      });
    }
  }

  const independentlyCoveredQuestionIds = listedQuestions
    .filter((question) => {
      const mappedSections = sectionRefs.get(question.id) || [];
      if (mappedSections.length !== 1) return false;
      const section = sections.find((candidate) => candidate.id === mappedSections[0]);
      return section && section.questionRefs.length === 1 && section.answerText.trim().length > 0;
    })
    .map((question) => question.id);

  return {
    questionCount: listedQuestions.length,
    answerSectionCount: sections.length,
    independentlyCoveredQuestionIds,
    missingQuestionIds: listedQuestions
      .filter((question) => !sectionRefs.has(question.id))
      .map((question) => question.id),
    findings,
    subquestionCoverageContractValid: findings.every((finding) => finding.level !== 'error')
  };
}

const result = {
  mode: 'listed-subquestion-coverage-preflight',
  sourceClass: 'synthetic-local-fixture',
  ...inspectCoverage(questions, answerSections),
  safeNextStep: 'Für jede ausdrücklich gelistete Teilfrage einen eigenen, nicht leeren Antwortabschnitt ergänzen.',
  boundary: 'Der Preflight prüft Zuordnung und Formvollständigkeit, nicht fachliche Richtigkeit oder Quellenqualität.',
  networkCalls: 0
};

console.log(JSON.stringify(result, null, 2));
