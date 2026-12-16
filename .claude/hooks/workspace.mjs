import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
const protectedDirs = ['src/assets/legal', 'content/legal', 'src/assets/client', 'public/client', 'content/client'];
const formatExtensions = /\.(astro|[cm]?[jt]s|[jt]sx|css|scss|html|jsonc?|ya?ml|mdx?)$/i;

function denyProtected(relativePath) {
  const normalized = relativePath.toLowerCase().replaceAll('\\', '/');
  const protectedName = /^(?:\.env|credentials|secrets)|^\.git$|\.lock(?:b|\.json|\.yaml)?$|^npm-shrinkwrap\.json$|^(?:package-lock\.json|pnpm-lock\.ya?ml|pipfile\.lock|composer\.lock|gemfile\.lock|packages\.lock\.json|go\.sum|gradle\.lockfile|\.yarnlock)$|\.(?:key|pem|p12|pfx)$/;
  if (normalized.split('/').some((part) => protectedName.test(part)) ||
      protectedDirs.some((directory) => normalized === directory || normalized.startsWith(`${directory}/`))) {
    const rule = readFileSync(path.join(root, 'AGENTS.md'), 'utf8')
      .split(/\r?\n/).find((line) => line.startsWith('- Защищённые пути:'));
    throw new Error(`Запись запрещена: ${JSON.stringify(relativePath)}. AGENTS.md: ${rule ?? 'проверь Non-negotiables'}`);
  }
}

function targetPath(file, cwd) {
  if (typeof file !== 'string' || !file || typeof cwd !== 'string' || !path.isAbsolute(cwd)) {
    throw new Error('Хук ожидает непустой file_path и абсолютный cwd.');
  }
  if (file.split(/[\\/]/).includes('..')) {
    throw new Error('Для записи укажи путь без сегментов `..`.');
  }
  if (process.platform === 'win32') {
    const windowsPath = file.replace(/^[a-z]:[\\/]/i, '');
    if (windowsPath.includes(':') || /^[\\/]{2}/.test(windowsPath) ||
        windowsPath.split(/[\\/]/).some((part) => part !== '.' && part !== '..' && /[. ]$/.test(part))) {
      throw new Error('Используй обычный путь файла без Windows-псевдонимов и потоков.');
    }
  }

  const absolutePath = path.resolve(cwd, file);
  const relativePath = path.relative(root, absolutePath);
  if (!relativePath || path.isAbsolute(relativePath) || relativePath === '..' || relativePath.startsWith(`..${path.sep}`)) {
    throw new Error('AGENTS.md: запись разрешена только внутри workspace.');
  }
  denyProtected(relativePath);

  let current = root;
  for (const segment of relativePath.split(path.sep)) {
    current = path.join(current, segment);
    const entry = lstatSync(current, { throwIfNoEntry: false });
    if (!entry) break;
    if (entry.isSymbolicLink() || (entry.isFile() && entry.nlink > 1)) {
      throw new Error('Для записи укажи обычный файл без символических и жёстких ссылок.');
    }
    denyProtected(path.relative(root, realpathSync(current)));
  }
  return absolutePath;
}

function toolInput() {
  const { cwd, tool_input: input } = JSON.parse(readFileSync(0, 'utf8'));
  return { cwd, input };
}

function run(program, args, cwd, capture = false) {
  const result = spawnSync(program, args, {
    cwd,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : ['ignore', 'inherit', 'inherit']
  });
  if (result.error || result.status !== 0) {
    throw new Error(`${program}: ${result.error?.message ?? `код ${result.status ?? result.signal}`}`);
  }
  return result.stdout;
}

function format(file) {
  if (!formatExtensions.test(file)) return;
  const prettier = path.join(root, 'node_modules/prettier/bin/prettier.cjs');
  if (!lstatSync(prettier, { throwIfNoEntry: false })) {
    throw new Error('Локальный Prettier отсутствует. Подключи его при согласованной настройке зависимостей.');
  }
  run(process.execPath, [prettier, '--write', '--', file], root);
}

function checkStaged(cwd) {
  const gitRoot = realpathSync(run('git', ['rev-parse', '--show-toplevel'], cwd, true).trim());
  if (path.relative(root, gitRoot)) throw new Error('Запусти проверку коммита в Git-репозитории workspace.');
  const staged = run('git', ['diff', '--cached', '--name-only', '--no-renames', '-z'], root, true);
  for (const file of staged.split('\0').filter(Boolean)) denyProtected(file);
  run('gitleaks', ['git', '--staged', '--redact=100', '--no-banner', '.'], root);
}

try {
  const [mode, value] = process.argv.slice(2);
  if (mode === 'scope') {
    console.log(`Запись разрешена: ${path.relative(root, targetPath(value, root))}`);
  } else if (mode === 'commit') {
    if (value === '--claude') {
      const { cwd, input } = toolInput();
      if (typeof input?.command !== 'string') throw new Error('Хук Bash ожидает tool_input.command.');
      if (/(?:^|[;&|\n])\s*git\s+commit(?=\s|$)/.test(input.command)) checkStaged(cwd);
    } else {
      checkStaged(root);
    }
  } else if (mode === 'boundary' || mode === 'format') {
    const { cwd, input } = toolInput();
    const file = targetPath(input?.file_path, cwd);
    if (mode === 'format') format(file);
  } else {
    throw new Error('Ожидается режим boundary, format, commit или scope.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
