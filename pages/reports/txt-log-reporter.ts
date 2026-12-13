import { appendFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

const ANSI_ESCAPE_SEQUENCE = /[\u001B\u009B][[\]()#;?]*(?:(?:(?:(?:[a-zA-Z\d]*(?:;[-a-zA-Z\d/#&.:=?%@~_]+)*)?\u0007)|(?:(?:\d{1,4}(?:[;:]\d{0,4})*)?[\dA-PR-TZcf-nq-uy=><~])))/g;

function stripAnsi(value: string): string {
  return value.replace(ANSI_ESCAPE_SEQUENCE, '');
}

function errorText(result: TestResult): string {
  const errors = result.errors.length > 0 ? result.errors : result.error ? [result.error] : [];
  return errors
    .map((error) => error.stack ?? error.message ?? error.value ?? 'Unknown error')
    .join('\n\n');
}

class TxtLogReporter implements Reporter {
  private readonly logPath = path.resolve('log.txt');
  private readonly finalResults = new Map<string, { test: TestCase; result: TestResult }>();

  onBegin(_config: FullConfig, _suite: Suite): void {
    writeFileSync(this.logPath, `Playwright test run started: ${new Date().toISOString()}\n\n`, 'utf8');
    this.finalResults.clear();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    this.finalResults.set(test.id, { test, result });

    const title = test.titlePath().join(' › ');
    const error = errorText(result);
    const lines = [
      'TEST',
      `Title: ${title}`,
      `Status: ${result.status}`,
      `Duration: ${result.duration} ms`,
    ];

    if (error) {
      lines.push('Error:', error);
    }

    appendFileSync(this.logPath, `${stripAnsi(lines.join('\n'))}\n\n`, 'utf8');
  }

  onEnd(result: FullResult): void {
    const results = [...this.finalResults.values()].map(({ result: testResult }) => testResult);
    const passed = results.filter((testResult) => testResult.status === 'passed').length;
    const failed = results.filter((testResult) => testResult.status === 'failed').length;
    const timedOut = results.filter((testResult) => testResult.status === 'timedOut').length;
    const skipped = results.filter((testResult) => testResult.status === 'skipped').length;
    const totalDuration = results.reduce((total, testResult) => total + testResult.duration, 0);

    const summary = [
      'SUMMARY',
      `Run status: ${result.status}`,
      `Total tests: ${results.length}`,
      `Passed: ${passed}`,
      `Failed: ${failed}`,
      `Timed out: ${timedOut}`,
      `Skipped: ${skipped}`,
      `Total test duration: ${totalDuration} ms`,
    ].join('\n');

    appendFileSync(this.logPath, `${stripAnsi(summary)}\n`, 'utf8');
  }

  printsToStdio(): boolean {
    return false;
  }
}

export default TxtLogReporter;
