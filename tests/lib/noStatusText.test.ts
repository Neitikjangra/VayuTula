import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import tsParser from '@typescript-eslint/parser';
import { ESLint, type Linter } from 'eslint';
import { describe, expect, it } from 'vitest';

const SRC = path.resolve(__dirname, '../../src');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

describe('HTTP status handling (Node 26 / HTTP/2: statusText is empty)', () => {
  it('no source file reads response.statusText', () => {
    const offenders = sourceFiles(SRC).filter((file) =>
      /\.statusText\b/.test(readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });

  it('the lint rule rejects statusText and accepts ok/status', async () => {
    // The project's own rule, run alone: the full type-aware config took 21 s and slowed the
    // whole suite (found when other tests timed out under load).
    const configUrl = pathToFileURL(path.resolve(__dirname, '../../eslint.config.mjs')).href;
    const { default: config } = (await import(/* @vite-ignore */ configUrl)) as {
      default: { rules?: Record<string, unknown> }[];
    };
    const rule = config.find((c) => c.rules?.['no-restricted-properties'])?.rules?.[
      'no-restricted-properties'
    ];
    expect(rule).toBeDefined();
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: [
        {
          files: ['**/*.ts'],
          languageOptions: { parser: tsParser },
          rules: { 'no-restricted-properties': rule as Linter.RuleEntry },
        },
      ],
    });
    const filePath = path.join(SRC, 'data', 'statusTextProbe.ts');
    const bad = 'export const f = (r: Response): string => r.statusText;\n';
    const good = 'export const f = (r: Response): boolean => r.ok && r.status === 200;\n';
    const [badResult] = await eslint.lintText(bad, { filePath });
    const [goodResult] = await eslint.lintText(good, { filePath });
    const ruleIds = badResult?.messages.map((m) => m.ruleId);
    expect(ruleIds).toContain('no-restricted-properties');
    expect(goodResult?.messages).toEqual([]);
    // Loading the project's ESLint config (Next.js plugins) takes a few seconds on a busy machine.
  }, 30_000);
});
