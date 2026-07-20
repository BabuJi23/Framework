/**
 * LocatorRepository
 * -------------------
 * Every entry here is a REUSABLE xpath TEMPLATE, not a hardcoded locator.
 * The `{label}` token gets replaced at runtime with whatever label text
 * the test passes in (e.g. "Email", "Password", "Submit").
 *
 * Add a new element type once here, and every page in the framework
 * can immediately use it via ElementActions.
 *
 * Keep templates centered on visible label text / accessible text so
 * they survive UI markup changes better than raw id/class selectors.
 */

export type LocatorType =
  | 'textbox'
  | 'button'
  | 'link'
  | 'dropdown'
  | 'checkbox'
  | 'radio'
  | 'label'
  | 'genericByText';

const TEMPLATES: Record<LocatorType, string> = {
  // Input immediately following a <span>/<label> containing the given text
  textbox:
    "//span[normalize-space(text())='{label}']/following-sibling::input | " +
    "//label[normalize-space(text())='{label}']/following-sibling::input | " +
    "//label[normalize-space(text())='{label}']/following::input[1]",

  // Button matched by visible text or aria-label
  button:
    "//button[normalize-space(text())='{label}'] | " +
    "//button[@aria-label='{label}'] | " +
    "//input[@type='submit' and @value='{label}']",

  // Anchor / link matched by visible text
  link: "//a[normalize-space(text())='{label}']",

  // Select dropdown following a label
  dropdown:
    "//label[normalize-space(text())='{label}']/following-sibling::select | " +
    "//label[normalize-space(text())='{label}']/following::select[1]",

  // Checkbox following a label
  checkbox:
    "//label[normalize-space(text())='{label}']/following-sibling::input[@type='checkbox'] | " +
    "//label[normalize-space(text())='{label}']/following::input[@type='checkbox'][1]",

  radio:
    "//label[normalize-space(text())='{label}']/following-sibling::input[@type='radio'] | " +
    "//label[normalize-space(text())='{label}']/following::input[@type='radio'][1]",

  // Any element by exact visible text (for assertions, headers, toasts, etc.)
  label: "//*[normalize-space(text())='{label}']",

  // Fallback: any clickable-looking element containing text (partial match)
  genericByText: "//*[contains(normalize-space(text()), '{label}')]"
};

export class LocatorRepository {
  /**
   * Builds a concrete XPath by substituting {label} into the template
   * for the given element type.
   */
  static build(type: LocatorType, label: string): string {
    const template = TEMPLATES[type];
    if (!template) {
      throw new Error(`No locator template registered for type "${type}"`);
    }
    // Escape single quotes in label to avoid breaking the xpath string literal
    const safeLabel = label.replace(/'/g, "\\'");
    return template.replace(/{label}/g, safeLabel);
  }

  /** Allows a test/page to register or override a template at runtime */
  static register(type: LocatorType, xpathTemplate: string): void {
    TEMPLATES[type] = xpathTemplate;
  }
}
