/** GitHub の設定の、あるべき形と、足りないもの。GitHub とのやり取りはしない。 */
import type { Project } from '../spec/tools/project.ts';

export const RULESET = 'main の保護';

export const LABELS = [
  { name: '優先度: 高', color: 'D93F0B', description: '★★★ 優先して取り組む' },
  { name: '優先度: 中', color: 'FBCA04', description: '★★☆ 高優先度に続いて取り組む' },
  { name: '優先度: 低', color: 'C2E0C6', description: '★☆☆ 高・中の後に取り組む' },
  { name: 'epic', color: '5319E7', description: '親 Issue（子 Issue をまとめる単位）' },
] as const;

export type Label = (typeof LABELS)[number];

/** GitHub の今の状態。 */
export type State = {
  readonly labels: readonly string[];
  readonly hasPages: boolean;
  /** 持ち主の Project の題 */
  readonly projects: readonly string[];
  readonly ruleset?: { readonly id: number; readonly checks: readonly string[] };
};

export type Step =
  | { readonly kind: 'label'; readonly label: Label }
  | { readonly kind: 'pages' }
  | { readonly kind: 'roadmap'; readonly title: string }
  | { readonly kind: 'ruleset'; readonly id?: number };

export const roadmapTitle = ({ name }: Project) => `${name} 開発ロードマップ`;

const isSame = (a: readonly string[], b: readonly string[]) =>
  JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// @trace SPEC-ARCH-004
/** 足りないものだけを、行う順に並べる。 */
export function missingSteps(state: State, project: Project): Step[] {
  const title = roadmapTitle(project);
  const { ruleset } = state;
  return [
    ...LABELS.filter(({ name }) => !state.labels.includes(name)).map(
      (label): Step => ({ kind: 'label', label }),
    ),
    ...(state.hasPages ? [] : [{ kind: 'pages' } as const]),
    ...(state.projects.includes(title) ? [] : [{ kind: 'roadmap', title } as const]),
    ...(!ruleset
      ? [{ kind: 'ruleset' } as const]
      : isSame(ruleset.checks, project.requiredChecks)
        ? []
        : [{ kind: 'ruleset', id: ruleset.id } as const]),
  ];
}

export function describeStep(step: Step, { requiredChecks, roadmap }: Project): string {
  switch (step.kind) {
    case 'label':
      return `ラベル「${step.label.name}」を作る`;
    case 'pages':
      return 'GitHub Pages を有効にする（GitHub Actions から公開する）';
    case 'roadmap':
      return `公開の Project「${step.title}」を、${roadmap.source.owner} の Project ${roadmap.source.number} から複製する`;
    case 'ruleset':
      return `ルールセット「${RULESET}」を${step.id ? '直す' : '作る'}（PR と CI（${requiredChecks.join('、')}）を必須にし、強制 push と削除を禁止する）`;
  }
}

// @trace SPEC-ARCH-005
/** 1 つずつ予告して行う。`run` を渡さなければ、予告だけにする。すべてできたかを返す。 */
export function carryOut(
  steps: readonly Step[],
  project: Project,
  run: ((step: Step) => void) | undefined,
  say: (line: string) => void,
  reasonOf: (error: unknown) => string,
): boolean {
  const repository = `${project.owner}/${project.name}`;
  if (steps.length === 0) {
    say(`${repository} の設定はそろっている`);
    return true;
  }
  say(`${repository} ${run ? 'で行うこと' : 'に足りないもの'}:`);
  let isDone = true;
  for (const step of steps) {
    say(`- ${describeStep(step, project)}`);
    try {
      run?.(step);
    } catch (error) {
      // 1 つ失敗しても、ほかは進める。もう一度動かすと、足りないものだけを行う
      say(`  失敗: ${reasonOf(error)}`);
      isDone = false;
    }
  }
  if (!run) say('まだ何も変えていない。行うときは just github --apply');
  return isDone;
}

/** GitHub Actions が出した結果だけを、CI の成功とみなす */
const GITHUB_ACTIONS = 15368;

export const rulesetBody = (checks: readonly string[]) => ({
  name: RULESET,
  target: 'branch',
  enforcement: 'active',
  conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
  rules: [
    { type: 'deletion' },
    { type: 'non_fast_forward' },
    {
      type: 'pull_request',
      parameters: {
        // 自分の PR は自分で承認できない
        required_approving_review_count: 0,
        dismiss_stale_reviews_on_push: false,
        require_code_owner_review: false,
        require_last_push_approval: false,
        required_review_thread_resolution: false,
      },
    },
    {
      type: 'required_status_checks',
      parameters: {
        strict_required_status_checks_policy: false,
        required_status_checks: checks.map((context) => ({
          context,
          integration_id: GITHUB_ACTIONS,
        })),
      },
    },
  ],
});

export const roadmapReadme = ({ owner, name }: Project) => `# ${name} 開発ロードマップ

[${name}](https://github.com/${owner}/${name}) の Issue を管理する Project です。

## 運用ルール

- **1 Issue = 1 つの変更 = 1 つの PR**。大きなまとまりは親 Issue（\`epic\` ラベル）にし、サブ Issue に分ける
- Status: Todo → In Progress → In Review（PR を出して、マージの承認待ち）→ Done（マージ済み）
- **順番** の数字が小さいものから進める。数字のない Issue は、まだ順番を決めていない
- 失敗するテストを先に書く。仕様の変更を伴う Issue は、先に \`spec/usdm/*.yaml\` を更新する
`;
