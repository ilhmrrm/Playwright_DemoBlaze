import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import type {
  FullResult,
  Reporter,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

interface CompletedTest {
  test: TestCase;
  result: TestResult;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeFileName(value: string): string {
  return value
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 120) || 'test';
}

function statusLabel(status: TestResult['status']): string {
  if (status === 'timedOut') return 'Timed out';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

async function attachmentDataUrl(attachment: TestResult['attachments'][number]): Promise<string | undefined> {
  if (!attachment.contentType.startsWith('image/')) return undefined;

  const body = attachment.body ?? (attachment.path ? await readFile(attachment.path) : undefined);
  if (!body) return undefined;
  return `data:${attachment.contentType};base64,${body.toString('base64')}`;
}

class PdfPerTestCaseReporter implements Reporter {
  private readonly completedTests = new Map<string, CompletedTest>();
  private readonly outputDirectory = path.resolve('reports/pdf');

  onTestEnd(test: TestCase, result: TestResult): void {
    // Replacing the entry keeps the final retry result and produces one PDF per test case.
    this.completedTests.set(test.id, { test, result });
  }

  async onEnd(_result: FullResult): Promise<void> {
    if (this.completedTests.size === 0) return;

    await mkdir(this.outputDirectory, { recursive: true });
    const browser = await chromium.launch({ headless: true });

    try {
      for (const completedTest of this.completedTests.values()) {
        await this.writePdf(browser, completedTest);
      }
    } finally {
      await browser.close();
    }
  }

  printsToStdio(): boolean {
    return false;
  }

  private async writePdf(browser: Awaited<ReturnType<typeof chromium.launch>>, completedTest: CompletedTest): Promise<void> {
    const { test, result } = completedTest;
    const page = await browser.newPage();
    const [project, ...suitePath] = test.titlePath();
    const title = test.titlePath().at(-1) ?? test.title;
    const status = statusLabel(result.status);
    const statusClass = result.status === 'passed' ? 'passed' : result.status === 'skipped' ? 'skipped' : 'failed';
    const steps = result.steps.filter((step) => step.category === 'test.step');
    const screenshots = (await Promise.all(result.attachments.map(attachmentDataUrl))).filter(
      (dataUrl): dataUrl is string => Boolean(dataUrl),
    );
    const errors = result.errors.length > 0 ? result.errors : result.error ? [result.error] : [];
    const fileName = `${safeFileName([...suitePath, title].join('-'))}-${test.id.slice(-8)}.pdf`;
    const outputPath = path.join(this.outputDirectory, fileName);

    const stepRows = steps.length > 0
      ? steps.map((step, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(step.titlePath().at(-1) ?? step.category)}</td>
          <td>${step.duration} ms</td>
          <td>${step.error ? 'Failed' : 'Passed'}</td>
        </tr>`).join('')
      : '<tr><td colspan="4">No test.step entries recorded.</td></tr>';

    const errorSection = errors.length > 0
      ? `<section><h2>Error stack</h2><pre>${escapeHtml(errors.map((error) => error.stack ?? error.message ?? error.value ?? 'Unknown error').join('\n\n'))}</pre></section>`
      : '';

    const screenshotSection = screenshots.length > 0
      ? `<section><h2>Screenshot evidence</h2>${screenshots.map((src) => `<img class="screenshot" src="${src}" />`).join('')}${''}</section>`
      : '<section><h2>Screenshot evidence</h2><p>No image attachments were recorded.</p></section>';

    const document = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body { color: #202124; font-family: Arial, sans-serif; font-size: 11px; margin: 0; }
  h1 { font-size: 22px; margin: 0 0 8px; overflow-wrap: anywhere; }
  h2 { border-bottom: 1px solid #d7dbe0; font-size: 14px; margin: 22px 0 8px; padding-bottom: 4px; }
  .meta { color: #5f6368; margin-bottom: 14px; }
  .badge { border-radius: 12px; color: white; display: inline-block; font-weight: bold; padding: 4px 12px; }
  .passed { background: #188038; }
  .failed { background: #c5221f; }
  .skipped { background: #8a6116; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #d7dbe0; padding: 6px; text-align: left; vertical-align: top; }
  th { background: #f1f3f4; }
  pre { background: #f8f9fa; border: 1px solid #d7dbe0; overflow-wrap: anywhere; padding: 10px; white-space: pre-wrap; }
  .screenshot { border: 1px solid #d7dbe0; display: block; margin: 0 0 12px; max-height: 220mm; max-width: 100%; object-fit: contain; }
</style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <div class="meta"><strong>Suite path:</strong> ${escapeHtml([project, ...suitePath].join(' › '))}<br />
    <strong>Status:</strong> <span class="badge ${statusClass}">${escapeHtml(status)}</span>
    &nbsp; <strong>Duration:</strong> ${result.duration} ms
  </div>
  <section>
    <h2>Test steps</h2>
    <table>
      <thead><tr><th>#</th><th>Step</th><th>Duration</th><th>Result</th></tr></thead>
      <tbody>${stepRows}</tbody>
    </table>
  </section>
  ${errorSection}
  ${screenshotSection}
</body>
</html>`;

    await page.setContent(document, { waitUntil: 'load' });
    await page.pdf({ path: outputPath, format: 'A4', printBackground: true });
    await page.close();
  }
}

export default PdfPerTestCaseReporter;
