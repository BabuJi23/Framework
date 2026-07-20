# Puppeteer Automation Framework (TypeScript)

Action-based, label-driven UI automation with self-contained HTML reports
per execution.

## How the locator pattern works

1. `src/locators/LocatorRepository.ts` holds one **xpath template per
   element type** (textbox, button, dropdown, checkbox, radio, link, label).
   Templates contain a `{label}` placeholder, e.g.:

   ```
   //span[normalize-space(text())='{label}']/following-sibling::input
   ```

2. `src/core/ElementActions.ts` exposes label-driven methods:

   ```ts
   await actions.fillTextbox('Email', 'user@example.com');
   await actions.clickButton('Login');
   await actions.selectDropdown('Country', 'India');
   await actions.checkCheckbox('Remember me');
   ```

   Each call substitutes the label into the right template, waits for
   the element, performs the action, and logs a timed PASS/FAIL step
   automatically — with a screenshot captured on failure.

3. Page objects (`src/pages/*.ts`) stay thin — they only call
   `ElementActions` with label text. **No raw selectors live in page
   objects or tests.** Adding a new field to a page = one new line,
   never a new locator.

### Adding a new element type
Edit `LocatorRepository.ts` once:
```ts
LocatorRepository.register('datepicker', "//label[text()='{label}']/following::input[@type='date'][1]");
```
Now every test/page can use it via `actions.customAction(...)` or by
adding a matching method to `ElementActions`.

## Reporting

Every test creates its own `ReportManager`:

```ts
const report = new ReportManager('Login_valid_credentials', 'smoke');
```

This creates:
```
reports/
  smoke/
    Login_valid_credentials_20260720_143210/
      report.html         <- open this in a browser
      result.json         <- machine-readable version
      screenshots/
        step_3_FAIL.png
```

- Folder = `<TestType>/<TestName>_<timestamp>/`, so every run is isolated
  and nothing gets overwritten.
- `report.html` shows a summary (pass/fail counts) plus a full step
  table: action, locator type, label, xpath used, value, duration,
  status, and a screenshot thumbnail (click to enlarge) for any
  failure.
- Call `report.finalize(errorMessage?)` in `afterAll` (and again in a
  `catch` block if you want the failure captured immediately) to write
  the HTML/JSON.

## BDD (Cucumber) layer

The framework supports two ways of writing tests, sharing the exact same
`ElementActions` / `LocatorRepository` / `ReportManager` core:

1. **Jest spec files** (`src/tests/**/*.spec.ts`) — plain TS tests.
2. **Cucumber feature files** (`src/bdd/features/**/*.feature`) — Gherkin.

### How it's wired

- `src/bdd/support/world.ts` — a custom Cucumber `World` that carries
  `page`, `actions`, and `report` for each scenario.
- `src/bdd/support/hooks.ts` — `BeforeAll`/`AfterAll` manage the shared
  browser; `Before`/`After` create a fresh Puppeteer page and a fresh
  `ReportManager` **per scenario**, and finalize the report (writing
  `report.html`) when the scenario ends — pass or fail.
- **Tags drive the report folder.** Tag a scenario/feature with
  `@smoke`, `@regression`, `@sanity`, or `@e2e` and that becomes the
  `testType` folder under `reports/`. Untagged scenarios go to
  `reports/custom/`.
- `src/bdd/step_definitions/common.steps.ts` — a generic, reusable step
  library that maps Gherkin directly onto `ElementActions` methods, so
  most scenarios need **zero new step definitions**:

  ```gherkin
  When I fill textbox "Email" with "user@example.com"
  And I click button "Login"
  Then I should see "Welcome back"
  ```

  Because these steps take the **label as a Gherkin string param**, the
  same `{label}` → xpath-template substitution from `LocatorRepository`
  applies automatically — no per-field step definitions to write.

### Example feature

```gherkin
@smoke
Feature: Login

  Background:
    Given I navigate to "/login"

  Scenario: Login with valid credentials
    When I fill textbox "Email" with "user@example.com"
    And I fill textbox "Password" with "Passw0rd!"
    And I click button "Login"
    Then I should see "Welcome back"
```

### Adding a new step (only when the generic library doesn't cover it)

Add it once to `common.steps.ts` (or a feature-specific step file under
`src/bdd/step_definitions/`) and call the matching `ElementActions`
method — never write a raw selector inside a step definition.

### Running BDD tests

```bash
npm run bdd              # all features
npm run bdd:smoke        # only @smoke tagged scenarios
npm run bdd:regression   # only @regression tagged scenarios
BASE_URL=https://your-app.com npm run bdd
```

Cucumber config lives in `cucumber.js` at the project root (paths,
step/support file globs, formatter).

## Project layout

```
src/
  config/         env.config.ts        - base URL, headless toggle
  core/
    BrowserManager.ts   - browser/page lifecycle
    ElementActions.ts   - label-driven action methods (the core API)
    ReportManager.ts    - per-execution folder + HTML report generation
  locators/
    LocatorRepository.ts - xpath templates keyed by element type
  pages/
    LoginPage.ts        - example page object
  tests/                              (Jest style)
    smoke/login.spec.ts - example test
    jest.setup.ts
  bdd/                                (Cucumber style)
    features/login.feature
    step_definitions/common.steps.ts
    support/world.ts
    support/hooks.ts
  types/index.ts
cucumber.js       - Cucumber.js config/profile
jest.config.ts     - Jest config
```

## Running

```bash
npm install
npx puppeteer browsers install chrome   # first time only

# Jest style
BASE_URL=https://your-app.com npm run test:smoke
BASE_URL=https://your-app.com npm run test:regression
BASE_URL=https://your-app.com npm test

# Cucumber/BDD style
BASE_URL=https://your-app.com npm run bdd
BASE_URL=https://your-app.com npm run bdd:smoke
```

Organize new test types simply by folder (Jest) or by tag (Cucumber) —
the `testType` string passed into `ReportManager` controls the reports
folder, so keep it consistent with the test's folder/tag
(`smoke`, `regression`, `sanity`, `e2e`, or a custom name of your own).

## Notes / things to adapt to your app

- The default templates assume `<span>`/`<label>` sits **before** the
  input as a sibling or ancestor-following element. If your app's DOM
  wraps inputs differently (e.g. label wraps the input, or uses
  `for`/`id` pairing), adjust the templates in `LocatorRepository.ts`
  — you only need to change them in one place.
- `findVisible` uses Puppeteer's native `::-p-xpath()` selector syntax
  (Puppeteer 22+). If you're on an older version, swap to
  `page.$x(xpath)` instead.
- Retry-on-flake isn't built in yet; if your app has async-rendered
  fields, either raise `defaultTimeoutMs` in `ElementActions` or add a
  small retry wrapper around `findVisible`.
