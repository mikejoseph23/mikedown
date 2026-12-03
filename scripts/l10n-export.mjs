#!/usr/bin/env node
/**
 * Collect the localizable strings into the two English bundles:
 *
 *   l10n/bundle.l10n.json                 the extension: `vscode.l10n.t(...)` in src/, and
 *                                         `l10n.t(...)` in the webview shell (src/webview/)
 *   packages/core/l10n/bundle.l10n.json   the editor: `l10n.t(...)` in packages/core/src/
 *
 * Same file format as `@vscode/l10n-dev export`: the key is the English text,
 * plus `/comment` when the call has one; the value is the text, or
 * `{ message, comment }`. Keys are sorted, so the files diff cleanly.
 *
 *   node scripts/l10n-export.mjs           write both bundles
 *   node scripts/l10n-export.mjs --check   exit 1 if a bundle is out of date (writes nothing)
 *   node scripts/l10n-export.mjs --lint    only report calls the extractor cannot read
 *
 * A call is an error when its message is not a string literal (use
 * `l10n.mark` and `l10n.lookup` for those) or when `l10n.t` runs while a
 * module loads (the bundle is not set yet, so the English text would stick).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const BUNDLES = [
  { name: 'extension', dirs: ['src'], out: 'l10n/bundle.l10n.json' },
  { name: 'core', dirs: ['packages/core/src'], out: 'packages/core/l10n/bundle.l10n.json' },
];

/** `l10n.t`, `vscode.l10n.t`, `l10n.mark`: the call's function name, or null. */
function l10nCall(node) {
  const callee = node.expression;
  if (!ts.isPropertyAccessExpression(callee)) {return null;}
  const fn = callee.name.text;
  if (fn !== 't' && fn !== 'mark') {return null;}
  const owner = callee.expression;
  if (ts.isIdentifier(owner) && owner.text === 'l10n') {return fn;}
  if (
    ts.isPropertyAccessExpression(owner) &&
    owner.name.text === 'l10n' &&
    ts.isIdentifier(owner.expression) &&
    owner.expression.text === 'vscode'
  ) {
    return fn;
  }
  return null;
}

/** The text of a string literal, or of literals joined with `+`; null otherwise. */
function literalText(node) {
  if (!node) {return null;}
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {return node.text;}
  if (ts.isParenthesizedExpression(node)) {return literalText(node.expression);}
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = literalText(node.left);
    const right = literalText(node.right);
    return left === null || right === null ? null : left + right;
  }
  return null;
}

function property(objectLiteral, name) {
  for (const prop of objectLiteral.properties) {
    if (ts.isPropertyAssignment(prop) && prop.name && prop.name.getText() === name) {return prop.initializer;}
  }
  return undefined;
}

/** Code under one of these runs later, not while the module loads. */
function defersExecution(node) {
  if (ts.isFunctionLike(node)) {return true;}
  // An instance field runs in the constructor; a static one runs at load.
  if (ts.isPropertyDeclaration(node)) {
    return !(node.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.StaticKeyword);
  }
  return false;
}

/** @returns {{ entries: Map<string, {message: string, comment?: string[]}>, errors: string[] }} */
export function extractFromSource(fileName, text, entries = new Map(), errors = []) {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const where = (node) => {
    const { line, character } = source.getLineAndCharacterOfPosition(node.getStart());
    return `${fileName}:${line + 1}:${character + 1}`;
  };

  const visit = (node, deferred) => {
    if (ts.isCallExpression(node)) {
      const fn = l10nCall(node);
      if (fn) {
        if (fn === 't' && !deferred) {
          errors.push(`${where(node)}: l10n.t runs while the module loads; call it later, or use l10n.mark here and l10n.lookup at use`);
        }
        const first = node.arguments[0];
        let message = literalText(first);
        let comment;
        if (message === null && first && ts.isObjectLiteralExpression(first) && fn === 't') {
          message = literalText(property(first, 'message'));
          const commentNode = property(first, 'comment');
          if (commentNode && ts.isArrayLiteralExpression(commentNode)) {
            comment = commentNode.elements.map(literalText);
          } else if (commentNode) {
            comment = [literalText(commentNode)];
          }
          if (comment && comment.some((c) => c === null)) {
            errors.push(`${where(node)}: the comment must be a string literal or an array of them`);
            comment = undefined;
          }
        }
        if (message === null) {
          errors.push(`${where(node)}: the message of l10n.${fn} must be a string literal`);
        } else if (message !== '') {
          const key = comment ? `${message}/${comment.join('')}` : message;
          if (!entries.has(key)) {entries.set(key, comment ? { message, comment } : { message });}
        }
      }
    }
    const inner = deferred || defersExecution(node);
    ts.forEachChild(node, (child) => visit(child, inner));
  };
  visit(source, false);
  return { entries, errors };
}

function sourceFiles(dir) {
  const found = [];
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules') {walk(full);}
      } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
        found.push(full);
      }
    }
  };
  walk(dir);
  return found.sort();
}

/** The bundle file's text for one bundle, and the calls that could not be read. */
export function buildBundle(bundle) {
  const entries = new Map();
  const errors = [];
  for (const dir of bundle.dirs) {
    for (const file of sourceFiles(path.join(repo, dir))) {
      extractFromSource(path.relative(repo, file), fs.readFileSync(file, 'utf8'), entries, errors);
    }
  }
  const sorted = {};
  for (const key of [...entries.keys()].sort()) {
    const entry = entries.get(key);
    sorted[key] = entry.comment ? { message: entry.message, comment: entry.comment } : entry.message;
  }
  return { text: JSON.stringify(sorted, null, 2) + '\n', count: entries.size, errors };
}

function main() {
  const mode = process.argv.includes('--check') ? 'check' : process.argv.includes('--lint') ? 'lint' : 'write';
  let failed = false;
  for (const bundle of BUNDLES) {
    const { text, count, errors } = buildBundle(bundle);
    for (const error of errors) {console.error(error);}
    if (errors.length > 0) {failed = true;}
    if (mode === 'lint') {
      console.log(`${bundle.name}: ${count} strings, ${errors.length} unreadable calls`);
      continue;
    }
    const outPath = path.join(repo, bundle.out);
    const current = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : null;
    if (mode === 'check') {
      if (current !== text) {
        console.error(`${bundle.out} is out of date: run "npm run l10n:export"`);
        failed = true;
      }
      continue;
    }
    if (errors.length > 0) {continue;}
    if (current !== text) {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, text);
    }
    console.log(`${bundle.out}: ${count} strings${current === text ? ' (unchanged)' : ''}`);
  }
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
