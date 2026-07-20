import { Page } from 'puppeteer';
import { BrowserManager } from '../../core/BrowserManager';
import { ElementActions } from '../../core/ElementActions';
import { ReportManager } from '../../core/ReportManager';
import { LoginPage } from '../../pages/LoginPage';
import { env } from '../../config/env.config';

describe('Login - Smoke', () => {
  let page: Page;
  let report: ReportManager;
  let actions: ElementActions;

  beforeAll(async () => {
    page = await BrowserManager.newPage();
    // testType = "smoke" -> reports/smoke/Login_valid_credentials_<timestamp>/
    report = new ReportManager('Login_valid_credentials', 'smoke');
    actions = new ElementActions(page, report);
  });

  afterAll(async () => {
    report.finalize();
    await BrowserManager.close();
  });

  it('logs in with valid credentials', async () => {
    try {
      await page.goto(`${env.baseUrl}/login`, { waitUntil: 'networkidle2' });

      const loginPage = new LoginPage(actions);
      await loginPage.login('user@example.com', 'Passw0rd!');

      await actions.assertVisible('label', 'Welcome back');
    } catch (err: any) {
      report.finalize(err.message);
      throw err;
    }
  });
});
