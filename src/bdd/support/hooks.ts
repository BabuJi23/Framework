import { Before, After, BeforeAll, AfterAll, Status, ITestCaseHookParameter } from '@cucumber/cucumber';
import { BrowserManager } from '../../core/BrowserManager';
import { ElementActions } from '../../core/ElementActions';
import { ReportManager } from '../../core/ReportManager';
import { ICustomWorld } from './world';

// Recognized tags map directly to the reports/<testType>/ folder name.
// Tag a feature/scenario with @smoke, @regression, @sanity, etc.
// Anything untagged falls back to "custom".
const KNOWN_TYPES = ['smoke', 'regression', 'sanity', 'e2e'];

function resolveTestType(tags: { name: string }[]): string {
  for (const tag of tags) {
    const clean = tag.name.replace('@', '').toLowerCase();
    if (KNOWN_TYPES.includes(clean)) return clean;
  }
  return 'custom';
}

BeforeAll(async function () {
  await BrowserManager.launch();
});

AfterAll(async function () {
  await BrowserManager.close();
});

Before(async function (this: ICustomWorld, scenario: ITestCaseHookParameter) {
  this.page = await BrowserManager.newPage();

  const tags = scenario.pickle.tags.map((t) => ({ name: t.name }));
  const testType = resolveTestType(tags);

  this.report = new ReportManager(scenario.pickle.name, testType);
  this.actions = new ElementActions(this.page, this.report);
});

After(async function (this: ICustomWorld, scenario: ITestCaseHookParameter) {
  const failed = scenario.result?.status === Status.FAILED;

  if (failed) {
    await this.report.logStep(
      {
        action: 'scenarioFailure',
        label: scenario.pickle.name,
        locatorType: 'label',
        xpath: '-',
        status: 'FAIL',
        durationMs: scenario.result?.duration?.seconds
          ? scenario.result.duration.seconds * 1000
          : 0,
        message: scenario.result?.message ?? 'Scenario failed'
      },
      this.page,
      true // force a final screenshot even though this synthetic step isn't a locator action
    );
  }

  this.report.finalize(failed ? scenario.result?.message : undefined);

  if (this.page) {
    await this.page.close();
  }
});
