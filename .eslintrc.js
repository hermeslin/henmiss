module.exports = {
  "parser": "@babel/eslint-parser",
  "env": {
    "es6": true,
    "node": true
  },
  "extends": [
    "airbnb-base",
    "plugin:jest/all"
  ],
  "plugins": [
    "jest",
  ],
  "globals": {
    "Atomics": "readonly",
    "fetch": "readonly",
    "SharedArrayBuffer": "readonly"
  },
  "parserOptions": {
    "ecmaVersion": 2018,
    "sourceType": "module"
  },
  "rules": {
    "jest/require-hook": "off",
    "jest/prefer-expect-assertions": "off",
    "jest/no-hooks": "off",
    "no-plusplus": [
      "error",
      {
        "allowForLoopAfterthoughts": true
      }
    ],
    "quotes": [
      "error",
      "single",
      {
        "allowTemplateLiterals": true
      }
    ],
    "import/no-named-as-default": 0,
    "no-console": "off",
    "indent": [
      "error",
      2,
      {
        "SwitchCase": 1
      }
    ],
  }
}