import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { cookieSafetyIssues, scanCookieSafety } from './cookie-safety.mjs';

test('cookie guard covers APIs, embedded PowerShell, and temp cookie exports',()=>{
  for (const token of [['Protected','Data'].join(''),['os','crypt'].join('_')]) {
    assert.equal(cookieSafetyIssues('const script = "'+token+'"').length,1);
    assert.equal(cookieSafetyIssues('class X {\n #key = '+token+'.Unprotect(blob);\n}').length,1);
    assert.deepEqual(cookieSafetyIssues('// retired: '+token),[]);
  }
  const filename='session-'+'cookies'+'.json';
  for (const text of ['os.tmpdir()', '%TEMP%', '$env:TEMP', 'tempfile.gettempdir()', 'process.env.TEMP', '[IO.Path]::GetTempPath()', 'tempfile.NamedTemporaryFile()', 'tempfile.mkstemp()']) {
    assert.ok(cookieSafetyIssues(`write(${text}, "${filename}")`).length,text);
  }
  assert.deepEqual(cookieSafetyIssues('fetch("http://127.0.0.1:9229/json/version")'),[]);
  assert.deepEqual(cookieSafetyIssues('// %TEMP% retired export\nconsole.error("retired");'),[]);
});

test('all executable bugbounty scripts pass the cookie regression guard',()=>{
  assert.deepEqual(scanCookieSafety(path.resolve(import.meta.dirname,'..')),[]);
});
