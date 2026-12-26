/** 使い方: `just github`（足りない設定を出すだけ）、`just github --apply`（実際に変える） */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { project } from '../spec/tools/project.ts';
import {
  carryOut,
  missingSteps,
  RULESET,
  roadmapReadme,
  rulesetBody,
  type State,
  type Step,
} from './settings.ts';

const { owner, name, requiredChecks, roadmap } = project;
const repository = `${owner}/${name}`;

function gh(args: readonly string[], input?: unknown): string {
  return execFileSync('gh', args, {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
    ...(input === undefined ? {} : { input: JSON.stringify(input) }),
  });
}
const send = (method: string, path: string, body: unknown) =>
  gh(['api', '-X', method, path, '--input', '-'], body);

function readRepository(): { has_pages: boolean } {
  try {
    return JSON.parse(gh(['api', `repos/${repository}`]));
  } catch (error) {
    throw new Error(`${repository} を読めない: ${reasonOf(error)}`);
  }
}

function readState(): State {
  type Rule = {
    type: string;
    parameters?: { required_status_checks?: { context: string }[] };
  };
  const { has_pages } = readRepository();
  const labels: { name: string }[] = JSON.parse(
    gh(['label', 'list', '-R', repository, '--limit', '1000', '--json', 'name']),
  );
  const { projects }: { projects: { title: string }[] } = JSON.parse(
    gh(['project', 'list', '--owner', owner, '--limit', '1000', '--format', 'json']),
  );
  const rulesets: { id: number; name: string }[] = JSON.parse(
    gh(['api', `repos/${repository}/rulesets`]),
  );
  const id = rulesets.find((r) => r.name === RULESET)?.id;
  const { rules }: { rules: Rule[] } = id
    ? JSON.parse(gh(['api', `repos/${repository}/rulesets/${id}`]))
    : { rules: [] };
  const checks = rules.flatMap((r) =>
    (r.parameters?.required_status_checks ?? []).map((c) => c.context),
  );
  return {
    labels: labels.map((l) => l.name),
    hasPages: has_pages,
    projects: projects.map((p) => p.title),
    ...(id ? { ruleset: { id, checks } } : {}),
  };
}

const AREAS_MUTATION = `mutation($input: UpdateProjectV2FieldInput!) {
  updateProjectV2Field(input: $input) { clientMutationId }
}`;

function copyRoadmap(title: string): void {
  const { source, areas } = roadmap;
  const { number, url }: { number: number; url: string } = JSON.parse(
    gh([
      'project',
      'copy',
      String(source.number),
      '--source-owner',
      source.owner,
      '--target-owner',
      owner,
      '--title',
      title,
      '--format',
      'json',
    ]),
  );
  console.log(`  ${url}`);
  const id = String(number);
  gh(['project', 'link', id, '--owner', owner, '--repo', repository]);
  gh([
    'project',
    'edit',
    id,
    '--owner',
    owner,
    '--description',
    `${name} の Issue 管理とロードマップ`,
    '--readme',
    roadmapReadme(project),
    '--visibility',
    'PUBLIC',
  ]);
  const { fields }: { fields: { id: string; name: string }[] } = JSON.parse(
    gh(['project', 'field-list', id, '--owner', owner, '--format', 'json']),
  );
  const field = fields.find((f) => f.name === '対象');
  if (!field) throw new Error('複製した Project に「対象」の欄がない');
  const singleSelectOptions = areas.map((area) => ({ name: area, color: 'GRAY', description: '' }));
  send('POST', 'graphql', {
    query: AREAS_MUTATION,
    variables: { input: { fieldId: field.id, singleSelectOptions } },
  });
}

function run(step: Step): void {
  switch (step.kind) {
    case 'label': {
      const { name: label, color, description } = step.label;
      gh([
        'label',
        'create',
        label,
        '-R',
        repository,
        '--color',
        color,
        '--description',
        description,
      ]);
      return;
    }
    case 'pages':
      send('POST', `repos/${repository}/pages`, { build_type: 'workflow' });
      return;
    case 'roadmap':
      copyRoadmap(step.title);
      return;
    case 'ruleset': {
      const path = `repos/${repository}/rulesets`;
      if (step.id) send('PUT', `${path}/${step.id}`, rulesetBody(requiredChecks));
      else send('POST', path, rulesetBody(requiredChecks));
    }
  }
}

/** gh が出した理由だけを見せる。 */
const reasonOf = (error: unknown) =>
  (error as { stderr?: string }).stderr?.trim() || (error as Error).message;

function main(): void {
  if (existsSync(resolve(import.meta.dirname, '../template'))) {
    throw new Error('先に、名前の置き換え（node template/init.ts）を行う');
  }
  const steps = missingSteps(readState(), project);
  const isApply = process.argv.includes('--apply');
  const isDone = carryOut(steps, project, isApply ? run : undefined, console.log, reasonOf);
  if (!isDone) process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error(reasonOf(error));
  process.exitCode = 1;
}
