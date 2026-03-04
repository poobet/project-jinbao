import tseslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import eslintConfigPrettier from 'eslint-config-prettier';

/** @type {import("eslint").Linter.Config[]} */
export default [
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/coverage/**', '**/generated/**'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        project: [
          './tsconfig.json',
          './apps/api-gateway/tsconfig.json',
          './apps/auth-service/tsconfig.eslint.json',
          './apps/inventory-service/tsconfig.eslint.json',
          './apps/web/tsconfig.json',
          './packages/types/tsconfig.json',
          './packages/ui/tsconfig.json',
        ],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
    },
    rules: {
      ...tseslint.configs['recommended'].rules,
      ...tseslint.configs['recommended-requiring-type-checking']?.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/explicit-function-return-type': 'warn',
      '@typescript-eslint/consistent-type-imports': 'error',
      // Project throws StandardizedError (plain objects) by design — caught via duck-typing filters
      '@typescript-eslint/only-throw-error': 'off',
      'no-console': 'error',
    },
  },
  {
    // Domain layer: MUST be 100% framework-free
    files: ['**/src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            '@nestjs/*',
            '@prisma/*',
            'prisma',
            'amqplib',
            'amqp-connection-manager',
            'nestjs-pino',
            'pino',
            'pino-http',
            'rxjs',
          ],
        },
      ],
    },
  },
  {
    // NestJS source files: classes injected via constructor require VALUE imports (not `import type`)
    // because TypeScript's emitDecoratorMetadata emits runtime type metadata only for value imports.
    // Changing these to `import type` would silently break NestJS DI at runtime.
    files: [
      '**/src/**/*.controller.ts',
      '**/src/**/*.service.ts',
      '**/src/**/*.module.ts',
      '**/src/**/*.guard.ts',
      '**/src/**/*.interceptor.ts',
      '**/src/**/*.middleware.ts',
      '**/src/**/*.filter.ts',
      '**/src/**/*.strategy.ts',
      '**/src/**/*.resolver.ts',
    ],
    rules: {
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
  {
    files: ['**/*.spec.ts', '**/*.test.ts'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      // Jest mock assertions: expect(mockRepo.findById) — safe and standard pattern
      '@typescript-eslint/unbound-method': 'off',
      // expect.objectContaining() / expect.any() / jest.fn() return `any` by design in Jest types
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
  eslintConfigPrettier,
];
