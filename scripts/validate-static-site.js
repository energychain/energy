const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const required = [
  'index.html', 'recipes/index.html', 'recipes/klaerfall-json-queue.html',
  'recipes/provider-error-class-contract-preflight.html',
 'recipes/eog-variant-clarification-preflight.html', 'recipes/processing-trace-method-class-preflight.html', 'recipes/listed-subquestion-coverage-preflight.html', 'recipes/unbacked-consequence-preflight.html', 'recipes/cet-error-envelope-preflight.html', 'recipes/five-digit-identifier-context-preflight.html', 'recipes/eog-clarification-plan-preflight.html', 'recipes/cet-evidence-exposure-preflight.html', 'recipes/cet-recommendation-ledger.html', 'recipes/mako-deadline-data-quality-triage.html', 'recipes/ordered-deliverable-preflight.html', 'recipes/eog-scenario-comparison-protocol.html', 'recipes/investment-assumption-register.html', 'recipes/vdmi-role-proposal-preflight.html', 'recipes/versioned-data-quality-catalog.html', 'recipes/cet-openwebui-provider.html', 'recipes/cet-project-admin-overview.html', 'recipes/cet-llm-cluster-preflight.html', 'recipes/cet-project-graph-review.html', 'recipes/corrently-mcp-tools-inventory.html', 'recipes/mako-14a-lfw24-triage.html', 'recipes/willi-mako-case-file.html', 'recipes/cet-token-readonly-plan.html', 'recipes/cet-openapi-path-inventory.html', 'recipes/municipal-evidence-brief.html', 'recipes/cet-decision-frame-preflight.html', 'recipes/cet-capability-boundary-matrix.html', 'recipes/mcp-tool-manifest-dry-run.html', 'recipes/evidence-dossier-status.html', 'recipes/edifact-segment-checklist.html', 'recipes/edifact-segments-to-json.html',
  'recipes/willi-mako-question-script.html', 'recipes/willi-mako-intent-dry-run.html',
  'recipes/lens-synthetic-fixtures.html', 'recipes/merge-refusal-reason-preflight.html', 'recipes/cross-case-consent-preflight.html', 'recipes/mentioned-as-read-provenance-preflight.html', 'examples/index.html',
  'examples/klaerfall-queue.js', 'examples/provider-error-class-contract-preflight.js', 'examples/eog-variant-clarification-preflight.js', 'examples/processing-trace-method-class-preflight.js', 'examples/listed-subquestion-coverage-preflight.js', 'examples/unbacked-consequence-preflight.js', 'examples/cet-error-envelope-preflight.js', 'examples/five-digit-identifier-context-preflight.js', 'examples/eog-clarification-plan-preflight.js', 'examples/cet-evidence-exposure-preflight.js', 'examples/cet-recommendation-ledger.js', 'examples/mako-deadline-data-quality-triage.js', 'examples/ordered-deliverable-preflight.js', 'examples/eog-scenario-comparison-protocol.js', 'examples/investment-assumption-register.js', 'examples/vdmi-role-proposal-preflight.js', 'examples/versioned-data-quality-catalog.js', 'examples/cet-openai-provider-acceptance.js', 'examples/cet-project-admin-overview.js', 'examples/cet-llm-cluster-preflight.js', 'examples/cet-project-graph-review.js', 'examples/corrently-mcp-tools-inventory.js', 'examples/mako-14a-lfw24-triage.js', 'examples/willi-mako-case-file.js', 'examples/cet-token-readonly-plan.js', 'examples/cet-openapi-path-inventory.js', 'examples/municipal-evidence-brief.js', 'examples/cet-decision-frame-preflight.js', 'examples/cet-capability-boundary-matrix.js', 'examples/mcp-tool-manifest-dry-run.js', 'examples/evidence-dossier-status.js', 'examples/edifact-segment-checklist.js', 'examples/willi-mako-intent-dry-run.js',
  'examples/lens-fixture-check.js', 'examples/merge-refusal-reason-preflight.js', 'examples/cross-case-consent-preflight.js', 'examples/mentioned-as-read-provenance-preflight.js', 'mako-notes/index.html',
  'cet/index.html', 'lens/index.html', 'willi-mako/index.html', 'stack/index.html',
  'contact/index.html', 'sitemap.xml', 'robots.txt', 'llms.txt', 'feed.xml',
  'assets/css/energy-practice.css', 'assets/js/web-to-dialogue.js'
];
const missing = required.filter((file) => !fs.existsSync(path.join(root, file)));
if (missing.length) {
  console.error('Missing required files:', missing.join(', '));
  process.exit(1);
}
const modernHtmlFiles = required.filter((file) => file.endsWith('.html'));
const bad = [];
for (const rel of modernHtmlFiles) {
  const file = path.join(root, rel);
  const text = fs.readFileSync(file, 'utf8');
  if (!text.includes('https://stats.corrently.cloud/js/script.js')) bad.push(`${rel} missing plausible`);
  if (!text.includes('<link rel="canonical"')) bad.push(`${rel} missing canonical`);
  if (!text.includes('href="/assets/css/energy-practice.css"')) bad.push(`${rel} missing shared stylesheet`);
  if (!text.includes('src="/assets/js/web-to-dialogue.js"')) bad.push(`${rel} missing WebToDialogue bridge`);
}
const contact = fs.readFileSync(path.join(root, 'contact/index.html'), 'utf8');
if (contact.includes('mailto:')) bad.push('contact page must use the canonical WebToDialogue transition, not mailto');
if (!contact.includes('data-energyjs-dialogue-link')) bad.push('contact page missing contextual dialogue link');
const dialogueScript = fs.readFileSync(path.join(root, 'assets/js/web-to-dialogue.js'), 'utf8');
for (const marker of ['energy.js.org', 'energyjs_recipe_question', '#WebToDialogue', 'dialogue_start', 'source_path']) {
  if (!dialogueScript.includes(marker)) bad.push(`WebToDialogue bridge missing ${marker}`);
}
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
for (const rel of modernHtmlFiles) {
  const urlPath = rel === 'index.html' ? '/' : '/' + rel.replace(/index\.html$/, '');
  if (!sitemap.includes(`https://energy.js.org${urlPath}`)) bad.push(`sitemap missing ${urlPath}`);
}
if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log(`Validated ${modernHtmlFiles.length} modern html files and ${required.length} required assets.`);
