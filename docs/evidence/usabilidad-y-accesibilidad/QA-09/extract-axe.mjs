import { readFile, writeFile } from 'node:fs/promises';

const [reportPath, outputPath = 'docs/evidence/usabilidad-y-accesibilidad/QA-09/axe-results.json'] = process.argv.slice(2);
if (!reportPath) throw new Error('Pass the Playwright JSON report as the first argument.');

const report = JSON.parse(await readFile(reportPath, 'utf8'));
const scans = [];
async function collect(suite) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      for (const [attempt, result] of test.results.entries()) {
        for (const attachment of result.attachments ?? []) {
          if (!attachment.name.startsWith('axe: ')) continue;
          const body = attachment.body
            ? Buffer.from(attachment.body, 'base64').toString('utf8')
            : await readFile(attachment.path, 'utf8');
          scans.push({ screen: attachment.name.slice(5), attempt: attempt + 1, axe: JSON.parse(body) });
        }
      }
    }
  }
  for (const child of suite.suites ?? []) await collect(child);
}
for (const suite of report.suites) await collect(suite);
if (scans.length === 0) throw new Error('No axe reports found. Run with QA09_ATTACH_AXE=1.');
await writeFile(outputPath, JSON.stringify({ scans }, null, 2) + '\n');
console.log(`Extracted ${scans.length} axe reports to ${outputPath}`);
