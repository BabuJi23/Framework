import { setWorldConstructor, World, IWorldOptions } from '@cucumber/cucumber';
import { Page } from 'puppeteer';
import { ElementActions } from '../../core/ElementActions';
import { ReportManager } from '../../core/ReportManager';

/**
 * Every scenario gets a fresh World instance. The hooks (see hooks.ts)
 * populate page/actions/report before each scenario runs, so step
 * definitions just do `this.actions.fillTextbox(...)`.
 */
export interface ICustomWorld extends World {
  page: Page;
  actions: ElementActions;
  report: ReportManager;
}

export class CustomWorld extends World implements ICustomWorld {
  page!: Page;
  actions!: ElementActions;
  report!: ReportManager;

  constructor(options: IWorldOptions) {
    super(options);
  }
}

setWorldConstructor(CustomWorld);
