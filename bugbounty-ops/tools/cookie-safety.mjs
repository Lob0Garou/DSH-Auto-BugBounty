import fs from 'node:fs';
import path from 'node:path';

const extensions = new Set(['.mjs','.js','.cjs','.ts','.tsx','.py','.ps1','.psm1','.cmd','.bat','.sh','.bash','.vbs']);
const forbidden = [['Protected','Data'].join(''), ['os','crypt'].join('_')];

/** Conservative source guard, including embedded shell strings. This is not a
 * general data-flow analyzer; it intentionally flags co-occurrence for review.
 * Retired probes retain documentary comments but no executable capability.
 */
export function cookieSafetyIssues(source) {
  const code=source.replace(/\/\*[\s\S]*?\*\//g,'').split(/\r?\n/)
    .filter(line=>!/^\s*(?:\/\/|#(?:\s|!)|REM\b|::)/i.test(line)).join('\n');
  const issues=forbidden.filter(token=>code.toLowerCase().includes(token.toLowerCase())).map(token=>'forbidden API: '+token);
  const usesTemp=/(?:%TEMP%|\$env:TEMP\b|\b(?:tmpdir|gettempdir|gettemppath|gettempfilename|NamedTemporaryFile|TemporaryFile|TemporaryDirectory|mkdtemp|mkstemp|mktemp)\s*\(|(?:getenv|environ)[^\n]*(?:TEMP|TMP)|(?:process\.env|os\.environ)[^\n]*(?:TEMP|TMP)|\/tmp\/)/i.test(code);
  const cookieJson=/[-_]cookies\.json\b/i.test(code);
  if (usesTemp && cookieJson) issues.push('possible plaintext cookie JSON in temporary storage');
  return issues;
}

export function scanCookieSafety(root) {
  const issues=[];
  function visit(dir) {
    for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
      const file=path.join(dir,entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) { if (!['node_modules','.git'].includes(entry.name)) visit(file); }
      else if (entry.isFile() && extensions.has(path.extname(entry.name).toLowerCase())) {
        for (const message of cookieSafetyIssues(fs.readFileSync(file,'utf8'))) issues.push({file:path.relative(root,file),message});
      }
    }
  }
  visit(root); return issues;
}
