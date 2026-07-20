import { Page } from 'puppeteer';
import { LocatorRepository, LocatorType } from '../locators/LocatorRepository';
import { ReportManager } from './ReportManager';

/**
 * ElementActions
 * ---------------
 * The single entry point tests/pages use to interact with the UI.
 * Every method takes a LABEL (visible text), not a raw selector.
 * Internally it:
 *   1. Builds the xpath from LocatorRepository using (type, label)
 *   2. Waits for the element
 *   3. Performs the action
 *   4. Times it and logs a step (PASS/FAIL) to the ReportManager,
 *      capturing a screenshot automatically on failure.
 *
 * This means adding a new field to a page NEVER requires writing a
 * new selector — you just call actions.fillTextbox('New Field', 'value').
 */
export class ElementActions {
  constructor(private page: Page, private report: ReportManager, private defaultTimeoutMs = 8000) {}

  private async withStep<T>(
    action: string,
    type: LocatorType,
    label: string,
    value: string | undefined,
    fn: (xpath: string) => Promise<T>
  ): Promise<T> {
    const xpath = LocatorRepository.build(type, label);
    const start = Date.now();
    try {
      const result = await fn(xpath);
      await this.report.logStep(
        {
          action,
          label,
          locatorType: type,
          xpath,
          value,
          status: 'PASS',
          durationMs: Date.now() - start
        },
        this.page
      );
      return result;
    } catch (err: any) {
      await this.report.logStep(
        {
          action,
          label,
          locatorType: type,
          xpath,
          value,
          status: 'FAIL',
          durationMs: Date.now() - start,
          message: err?.message ?? String(err)
        },
        this.page
      );
      throw err;
    }
  }

  private async findVisible(xpath: string) {
    await this.page.waitForSelector(`::-p-xpath(${xpath})`, {
      visible: true,
      timeout: this.defaultTimeoutMs
    });
    const [el] = await this.page.$$(`::-p-xpath(${xpath})`);
    if (!el) throw new Error(`Element not found for xpath: ${xpath}`);
    return el;
  }

  // ---------- Actions ----------

  async fillTextbox(label: string, value: string): Promise<void> {
    await this.withStep('fillTextbox', 'textbox', label, value, async (xpath) => {
      const el = await this.findVisible(xpath);
      await el.click({ clickCount: 3 }); // select existing text
      await el.type(value, { delay: 15 });
    });
  }

  async clickButton(label: string): Promise<void> {
    await this.withStep('clickButton', 'button', label, undefined, async (xpath) => {
      const el = await this.findVisible(xpath);
      await el.click();
    });
  }

  async clickLink(label: string): Promise<void> {
    await this.withStep('clickLink', 'link', label, undefined, async (xpath) => {
      const el = await this.findVisible(xpath);
      await el.click();
    });
  }

  async selectDropdown(label: string, optionValue: string): Promise<void> {
    await this.withStep('selectDropdown', 'dropdown', label, optionValue, async (xpath) => {
      const el = await this.findVisible(xpath);
      await el.select(optionValue);
    });
  }

  async checkCheckbox(label: string): Promise<void> {
    await this.withStep('checkCheckbox', 'checkbox', label, undefined, async (xpath) => {
      const el = await this.findVisible(xpath);
      const isChecked = await el.evaluate((n) => (n as HTMLInputElement).checked);
      if (!isChecked) await el.click();
    });
  }

  async selectRadio(label: string): Promise<void> {
    await this.withStep('selectRadio', 'radio', label, undefined, async (xpath) => {
      const el = await this.findVisible(xpath);
      await el.click();
    });
  }

  async getText(type: LocatorType, label: string): Promise<string> {
    return this.withStep('getText', type, label, undefined, async (xpath) => {
      const el = await this.findVisible(xpath);
      return (await el.evaluate((n) => n.textContent?.trim() ?? '')) as string;
    });
  }

  async assertVisible(type: LocatorType, label: string): Promise<void> {
    await this.withStep('assertVisible', type, label, undefined, async (xpath) => {
      await this.findVisible(xpath);
    });
  }

  /** For anything not covered by the named helpers above */
  async customAction(
    actionName: string,
    type: LocatorType,
    label: string,
    fn: (el: import('puppeteer').ElementHandle) => Promise<void>
  ): Promise<void> {
    await this.withStep(actionName, type, label, undefined, async (xpath) => {
      const el = await this.findVisible(xpath);
      await fn(el);
    });
  }
}
