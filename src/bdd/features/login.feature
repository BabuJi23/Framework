@smoke
Feature: Login
  As a registered user
  I want to log into the application
  So that I can access my dashboard

  Background:
    Given I navigate to "/login"

  Scenario: Login with valid credentials
    When I fill textbox "Email" with "user@example.com"
    And I fill textbox "Password" with "Passw0rd!"
    And I click button "Login"
    Then I should see "Welcome back"

  @regression
  Scenario: Login fails with invalid password
    When I fill textbox "Email" with "user@example.com"
    And I fill textbox "Password" with "wrong-password"
    And I click button "Login"
    Then I should see "Invalid credentials"
