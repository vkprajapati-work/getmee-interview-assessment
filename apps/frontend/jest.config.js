/** @type {import('jest').Config} */
export default {
  testEnvironment: 'jsdom',
  passWithNoTests: true,
  roots: ['<rootDir>/src'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(css)$': 'identity-obj-proxy',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          module: 'CommonJS',
          moduleResolution: 'node',
          jsx: 'react-jsx',
          verbatimModuleSyntax: false,
        },
        diagnostics: { ignoreCodes: [151002] },
      },
    ],
  },
};
