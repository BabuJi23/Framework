import { ElementActions } from '../core/ElementActions';

/**
 * Page objects stay thin: they just call ElementActions with the
 * LABEL text as it appears on screen. No selectors live here.
 */
export class LoginPage {
  constructor(private actions: ElementActions) {}

  async login(email: string, password: string) {
    await this.actions.fillTextbox('Email', email);
    await this.actions.fillTextbox('Password', password);
    await this.actions.clickButton('Login');
  }
}
