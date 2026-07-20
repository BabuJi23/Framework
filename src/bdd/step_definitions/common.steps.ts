import { Given, When, Then } from '@cucumber/cucumber';
import { ICustomWorld } from '../support/world';
import { env } from '../../config/env.config';
import { LocatorType } from '../../locators/LocatorRepository';

Given('I navigate to {string}', async function (this: ICustomWorld, path: string) {
  const url = path.startsWith('http') ? path : `${env.baseUrl}${path}`;
  await this.page.goto(url, { waitUntil: 'networkidle2' });
});

When('I fill textbox {string} with {string}', async function (this: ICustomWorld, label: string, value: string) {
  await this.actions.fillTextbox(label, value);
});

When('I click button {string}', async function (this: ICustomWorld, label: string) {
  await this.actions.clickButton(label);
});

When('I click link {string}', async function (this: ICustomWorld, label: string) {
  await this.actions.clickLink(label);
});

When('I select {string} from dropdown {string}', async function (this: ICustomWorld, value: string, label: string) {
  await this.actions.selectDropdown(label, value);
});

When('I check checkbox {string}', async function (this: ICustomWorld, label: string) {
  await this.actions.checkCheckbox(label);
});

When('I select radio {string}', async function (this: ICustomWorld, label: string) {
  await this.actions.selectRadio(label);
});

// Generic fallback for element types not covered by the named steps above,
// e.g.: When I click "link" "Forgot password?"
When('I click {word} {string}', async function (this: ICustomWorld, type: LocatorType, label: string) {
  if (type === 'button') return this.actions.clickButton(label);
  if (type === 'link') return this.actions.clickLink(label);
  throw new Error(`No click handler wired for locator type "${type}"`);
});

Then('I should see {string}', async function (this: ICustomWorld, label: string) {
  await this.actions.assertVisible('label', label);
});

Then('the text of {word} {string} should be {string}', async function (
  this: ICustomWorld,
  type: LocatorType,
  label: string,
  expected: string
) {
  const actual = await this.actions.getText(type, label);
  if (actual !== expected) {
    throw new Error(`Expected "${type}:${label}" text to be "${expected}" but got "${actual}"`);
  }
});
