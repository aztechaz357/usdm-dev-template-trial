/** `project.json` の内容と、そこから決まる URL。名前や URL は、ほかの道具に直接書かない。 */
import json from '../../project.json' with { type: 'json' };

export type Project = {
  readonly owner: string;
  readonly name: string;
  /** サイトの表紙に出す、1 行の説明 */
  readonly summary: string;
  /** `// @trace` の印を探すファイル */
  readonly code: readonly string[];
  /** Playwright の設定があるフォルダ。まだなければ空にする */
  readonly playwright: readonly string[];
  /** main に入れる前に通す、CI の処理の名前 */
  readonly requiredChecks: readonly string[];
  readonly roadmap: {
    /** 複製する Project */
    readonly source: { readonly owner: string; readonly number: number };
    /** 「対象」の欄の選択肢 */
    readonly areas: readonly string[];
  };
};

export const project: Project = json;
export const REPOSITORY = `https://github.com/${project.owner}/${project.name}`;
