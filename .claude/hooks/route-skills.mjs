import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
const publish = 'Если в этом задании были завершённые правки, перед итогом выполни /publish-github по .claude/skills/publish-github/SKILL.md. Дай проверенную ссылку либо точный блокер. Работай только с изменениями этого задания.';

function git(...args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', timeout: 5000 });
  return result.status === 0 ? result.stdout.trim() : undefined;
}

function hasPendingChanges() {
  const gitRoot = git('rev-parse', '--show-toplevel');
  if (!gitRoot || path.relative(root, realpathSync(gitRoot))) return false;
  const status = git('--no-optional-locks', 'status', '--porcelain=v1', '--untracked-files=normal');
  const ahead = git('rev-list', '--count', '@{upstream}..HEAD');
  return Boolean(status) || Number(ahead) > 0;
}

function context(event, text) {
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }));
}

const event = JSON.parse(readFileSync(0, 'utf8'));
switch (event.hook_event_name) {
  case 'UserPromptSubmit':
    context('UserPromptSubmit', 'Если пользователь просит выполнить работу через конкретный сервис, инструмент или библиотеку, проверь наличие его MCP. При наличии MCP, прямой просьбе о MCP или необходимости выяснить, как его подключить, сначала выполни /mcp-workflow по .claude/skills/mcp-workflow/SKILL.md. Обычные вопросы без взаимодействия с инструментом не требуют этого skill.');
    break;
  case 'PostToolUse':
    if (['Edit', 'Write'].includes(event.tool_name)) context('PostToolUse', publish);
    break;
  case 'Stop':
    if (!event.stop_hook_active && hasPendingChanges()) {
      console.log(JSON.stringify({ decision: 'block', reason: `${publish} Если изменения принадлежат другой задаче либо результат публикации или блокер уже установлен, заверши ответ.` }));
    }
    break;
}
