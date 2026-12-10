const TEST_DIR = /(^|\/)(test|tests|__tests__|spec|specs|e2e)\//;
const TEST_NAME =
  /[._-](test|spec)s?\.[^/.]+$|(^|\/)test_[^/]+\.py$|(Test|Tests|Spec)\.(java|kt|kts|cs|scala|swift|groovy)$/;
const MOCK_PATH =
  /(^|\/)(__mocks__|mocks?|fixtures?|stubs?|fakes?|seeds?|stories|storybook|examples?|demos?|samples?)\/|[._-](stories|mocks?|fakes?|stubs?|fixtures?)\.[^/.]+$|(^|\/)(mocks?|fakes?|stubs?)[._-][^/]*$|(^|\/)seed[^/]*$/i;

export function extOf(path) {
  const base = path.slice(path.lastIndexOf('/') + 1);
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
}

export function isTestFile(path) {
  return TEST_DIR.test(path) || TEST_NAME.test(path);
}

export function isMockPath(path) {
  return MOCK_PATH.test(path);
}

export function toPosix(path) {
  return path.replace(/\\/g, '/');
}
