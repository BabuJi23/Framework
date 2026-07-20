import * as fs from 'fs';
import * as path from 'path';
import { Page } from 'puppeteer';
import { StepLog, StepStatus, TestResult } from '../types';

function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(
    d.getHours()
  )}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/**
 * One ReportManager instance = one test execution.
 * It owns a dedicated folder:
 *   reports/<TestType>/<TestName>_<timestamp>/
 *       screenshots/
 *       report.html
 *       result.json
 */
export class ReportManager {
  private readonly executionDir: string;
  private readonly screenshotsDir: string;
  private readonly result: TestResult;
  private stepCounter = 0;

  constructor(testName: string, testType: string, baseReportsDir = 'reports') {
    const folderName = `${this.sanitize(testName)}_${timestamp()}`;
    this.executionDir = path.join(baseReportsDir, this.sanitize(testType), folderName);
    this.screenshotsDir = path.join(this.executionDir, 'screenshots');
    fs.mkdirSync(this.screenshotsDir, { recursive: true });

    this.result = {
      testName,
      testType,
      startTime: new Date().toISOString(),
      status: 'PASS',
      steps: []
    };
  }

  private sanitize(value: string): string {
    return value.replace(/[^a-zA-Z0-9_-]/g, '_');
  }

  get folder(): string {
    return this.executionDir;
  }

  /**
   * Logs a single action step. Pass the puppeteer Page to auto-capture
   * a screenshot on FAIL (and optionally always, via `screenshotOnPass`).
   */
  async logStep(
    params: Omit<StepLog, 'timestamp' | 'durationMs' | 'screenshotPath'> & {
      durationMs: number;
    },
    page?: Page,
    screenshotOnPass = false
  ): Promise<void> {
    this.stepCounter++;
    let screenshotPath: string | undefined;

    if (page && (params.status === 'FAIL' || screenshotOnPass)) {
      const fileName = `step_${this.stepCounter}_${params.status}.png`;
      const fullPath = path.join(this.screenshotsDir, fileName);
      try {
        await page.screenshot({ path: fullPath as `${string}.png` });
        screenshotPath = path.join('screenshots', fileName);
      } catch {
        // screenshot failure shouldn't crash the test/report
      }
    }

    this.result.steps.push({
      ...params,
      timestamp: new Date().toISOString(),
      screenshotPath
    });

    if (params.status === 'FAIL') {
      this.result.status = 'FAIL';
    }
  }

  finalize(errorMessage?: string): void {
    this.result.endTime = new Date().toISOString();
    if (errorMessage) {
      this.result.status = 'FAIL';
      this.result.errorMessage = errorMessage;
    }

    fs.writeFileSync(
      path.join(this.executionDir, 'result.json'),
      JSON.stringify(this.result, null, 2)
    );

    fs.writeFileSync(path.join(this.executionDir, 'report.html'), this.renderHtml());
  }

  private renderHtml(): string {
    const { testName, testType, startTime, endTime, status, steps, errorMessage } = this.result;

    const passCount = steps.filter((s) => s.status === 'PASS').length;
    const failCount = steps.filter((s) => s.status === 'FAIL').length;
    const infoCount = steps.filter((s) => s.status === 'INFO').length;

    const statusColor: Record<StepStatus, string> = {
      PASS: '#1e9e5b',
      FAIL: '#d64545',
      INFO: '#5b7bd6'
    };

    const rows = steps
      .map((s, i) => {
        const shot = s.screenshotPath
          ? `<a href="${s.screenshotPath}" target="_blank"><img class="thumb" src="${s.screenshotPath}" /></a>`
          : '';
        return `
        <tr class="row-${s.status}">
          <td>${i + 1}</td>
          <td>${s.timestamp}</td>
          <td>${escapeHtml(s.action)}</td>
          <td>${escapeHtml(s.locatorType)}</td>
          <td>${escapeHtml(s.label)}</td>
          <td class="xpath">${escapeHtml(s.xpath)}</td>
          <td>${s.value ? escapeHtml(s.value) : ''}</td>
          <td>${s.durationMs} ms</td>
          <td><span class="badge" style="background:${statusColor[s.status]}">${s.status}</span></td>
          <td>${s.message ? escapeHtml(s.message) : ''}</td>
          <td>${shot}</td>
        </tr>`;
      })
      .join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Execution Report - ${escapeHtml(testName)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Segoe UI, Roboto, Arial, sans-serif; margin: 0; background: #f4f6f8; color: #1c2530; }
  header { background: #1c2530; color: #fff; padding: 20px 32px; }
  header h1 { margin: 0 0 4px; font-size: 20px; }
  header .meta { font-size: 13px; color: #b7c0cc; }
  .summary { display: flex; gap: 16px; padding: 20px 32px; flex-wrap: wrap; }
  .card { background: #fff; border-radius: 8px; padding: 16px 20px; min-width: 140px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
  .card .num { font-size: 26px; font-weight: 700; }
  .card .lbl { font-size: 12px; color: #667; text-transform: uppercase; letter-spacing: .04em; }
  .status-PASS .num { color: #1e9e5b; }
  .status-FAIL .num { color: #d64545; }
  main { padding: 0 32px 40px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
  th, td { padding: 10px 12px; font-size: 13px; text-align: left; border-bottom: 1px solid #eef1f4; vertical-align: top; }
  th { background: #eef1f4; text-transform: uppercase; font-size: 11px; letter-spacing: .04em; color: #556; }
  tr.row-FAIL { background: #fff5f5; }
  tr.row-INFO { background: #f5f8ff; }
  .xpath { font-family: Consolas, Monaco, monospace; font-size: 11px; color: #555; max-width: 260px; word-break: break-all; }
  .badge { color: #fff; font-size: 11px; padding: 3px 8px; border-radius: 4px; font-weight: 600; }
  .thumb { width: 60px; border-radius: 4px; border: 1px solid #ddd; }
  .error-banner { margin: 20px 32px 0; background: #fdecea; border: 1px solid #f5b8b1; color: #8a2c22; padding: 12px 16px; border-radius: 6px; font-size: 13px; }
</style>
</head>
<body>
<header>
  <h1>${escapeHtml(testName)} <span class="badge" style="background:${status === 'PASS' ? '#1e9e5b' : '#d64545'}">${status}</span></h1>
  <div class="meta">Test type: ${escapeHtml(testType)} &nbsp;|&nbsp; Start: ${startTime} &nbsp;|&nbsp; End: ${endTime ?? '-'}</div>
</header>

${errorMessage ? `<div class="error-banner"><strong>Error:</strong> ${escapeHtml(errorMessage)}</div>` : ''}

<div class="summary">
  <div class="card status-PASS"><div class="num">${passCount}</div><div class="lbl">Passed steps</div></div>
  <div class="card status-FAIL"><div class="num">${failCount}</div><div class="lbl">Failed steps</div></div>
  <div class="card"><div class="num">${infoCount}</div><div class="lbl">Info steps</div></div>
  <div class="card"><div class="num">${steps.length}</div><div class="lbl">Total steps</div></div>
</div>

<main>
  <table>
    <thead>
      <tr>
        <th>#</th><th>Time</th><th>Action</th><th>Locator Type</th><th>Label</th>
        <th>XPath Used</th><th>Value</th><th>Duration</th><th>Status</th><th>Message</th><th>Screenshot</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</main>
</body>
</html>`;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
