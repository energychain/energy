'use strict';
// Eine Spur = eine fremd abgelegte Nachricht aus einem anderen Gespräch.
// Keine Inhalte, keine Netzwerkzugriffe. Nur die Reihenfolge wird geprüft.
const assert = require('node:assert/strict');
function check(events) {
  const [question, reply, ...effects] = events;
  if (question !== 'fragen') return 'FRAGE_FEHLT';
  if (reply === undefined) return 'WARTEN';
  if (reply === 'nein') return effects.length ? 'TROTZ_NEIN' : 'AUSGELASSEN';
  if (reply !== 'ja') return 'KEIN_FESTES_JA';
  if (effects.length !== 3 || effects[0] !== 'lesen' ||
      !effects.includes('verknüpfen') || !effects.includes('used-in-conversation')) {
    return 'NUTZUNG_UNVOLLSTAENDIG';
  }
  return 'OK';
}
const cases = [
  [['fragen'], 'WARTEN'],
  [['fragen', 'nein'], 'AUSGELASSEN'],
  [['fragen', 'ja', 'lesen', 'verknüpfen', 'used-in-conversation'], 'OK'],
  [['lesen', 'fragen', 'ja'], 'FRAGE_FEHLT'],
  [['fragen', 'ja, vielleicht', 'lesen'], 'KEIN_FESTES_JA'],
  [['fragen', 'nein', 'lesen'], 'TROTZ_NEIN'],
  [['fragen', 'ja', 'lesen', 'verknüpfen'], 'NUTZUNG_UNVOLLSTAENDIG']
];
for (const [events, expected] of cases) {
  const result = check(events);
  assert.equal(result, expected);
  console.log(events.join(' → '), ':', result);
}
