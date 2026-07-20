export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/src/tests/**/*.spec.ts'],
  testTimeout: 60000,
  setupFilesAfterEnv: ['<rootDir>/src/tests/jest.setup.ts'],
  verbose: true
};
