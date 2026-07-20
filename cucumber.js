module.exports = {
  default: {
    requireModule: ['ts-node/register'],
    require: ['src/bdd/support/**/*.ts', 'src/bdd/step_definitions/**/*.ts'],
    paths: ['src/bdd/features/**/*.feature'],
    format: ['progress-bar', 'summary'],
    publishQuiet: true
  }
};
