export type StepStatus = 'PASS' | 'FAIL' | 'INFO';

export interface StepLog {
  timestamp: string;
  action: string;        // e.g. "fillTextbox"
  label: string;          // e.g. "Email"
  locatorType: string;    // e.g. "textbox"
  xpath: string;
  value?: string;
  status: StepStatus;
  durationMs: number;
  message?: string;
  screenshotPath?: string; // relative path inside the execution folder
}

export interface TestResult {
  testName: string;
  testType: string;       // smoke | regression | sanity | custom
  startTime: string;
  endTime?: string;
  status: 'PASS' | 'FAIL';
  steps: StepLog[];
  errorMessage?: string;
}
