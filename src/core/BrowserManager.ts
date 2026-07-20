import puppeteer, { Browser, Page } from 'puppeteer';

export class BrowserManager {
  private static browser: Browser | null = null;

  static async launch(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: process.env.HEADLESS !== 'false',
        defaultViewport: { width: 1366, height: 768 },
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
    }
    return this.browser;
  }

  static async newPage(): Promise<Page> {
    const browser = await this.launch();
    const page = await browser.newPage();
    return page;
  }

  static async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
