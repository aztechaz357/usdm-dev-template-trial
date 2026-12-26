import { describe, expect, it, vi } from 'vitest';
import {
  carryOut,
  LABELS,
  missingSteps,
  roadmapTitle,
  rulesetBody,
  type State,
} from '../../setup/settings.ts';
import { project as original, type Project } from '../tools/project.ts';

const project: Project = { ...original, owner: 'someone', name: 'sample', requiredChecks: ['all'] };
const done: State = {
  labels: LABELS.map((l) => l.name),
  hasPages: true,
  projects: [roadmapTitle(project)],
  ruleset: { id: 1, checks: ['all'] },
};
const empty: State = { labels: ['bug'], hasPages: false, projects: [] };

// @verifies SPEC-ARCH-004
describe('UT-SETTINGS GitHub の設定で足りないもの', () => {
  it('そろっていれば、何もしない', () => {
    expect(missingSteps(done, project)).toEqual([]);
  });

  it('何もなければ、すべてを作り、main の保護を最後にする', () => {
    expect(missingSteps(empty, project).map((s) => s.kind)).toEqual([
      ...LABELS.map(() => 'label'),
      'pages',
      'roadmap',
      'ruleset',
    ]);
  });

  it('CI の処理の名前が違うルールセットは、同じものを直す', () => {
    const state = { ...done, ruleset: { id: 7, checks: ['old'] } };
    expect(missingSteps(state, project)).toEqual([{ kind: 'ruleset', id: 7 }]);
  });

  it('main の保護で、PR と CI を必須にし、強制 push と削除を禁止する', () => {
    const { rules } = rulesetBody(['all']);
    expect(rules.map((r) => r.type)).toEqual([
      'deletion',
      'non_fast_forward',
      'pull_request',
      'required_status_checks',
    ]);
    expect(JSON.stringify(rules)).toContain('"context":"all"');
  });
});

// @verifies SPEC-ARCH-005
describe('UT-SETTINGSRUN GitHub の設定を行う', () => {
  const steps = missingSteps(empty, project);

  it('指定がなければ、行うことを文で出すだけにする', () => {
    const lines: string[] = [];
    expect(carryOut(steps, project, undefined, (line) => lines.push(line), String)).toBe(true);
    expect(lines).toContain('- ラベル「epic」を作る');
    expect(lines.at(-1)).toContain('まだ何も変えていない');
  });

  it('1 つ失敗しても、ほかは行い、失敗を知らせる', () => {
    const lines: string[] = [];
    const run = vi.fn((step: { kind: string }) => {
      if (step.kind === 'pages') throw new Error('権限がない');
    });
    expect(carryOut(steps, project, run, (line) => lines.push(line), String)).toBe(false);
    expect(run).toHaveBeenCalledTimes(steps.length);
    expect(lines).toContain('  失敗: Error: 権限がない');
  });
});
