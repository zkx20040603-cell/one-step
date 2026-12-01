const assert = require('node:assert');
const boot = require('./planner-test.cjs');
let b=boot('?sim=error');assert(b.els['storage-error'].textContent.includes('읽지 못했습니다'));assert(b.els['new-task'].disabled);b.els.retry.onclick();assert(!b.els['new-task'].disabled);assert.equal(b.els.retry.hidden,true);
b=boot('?sim=slow');assert.equal(b.els['task-list'].attrs['aria-busy'],'true');b.timers[0]();assert.equal(b.els['task-list'].attrs['aria-busy'],'false');
b=boot();b.run('openEditor()');b.els.title.value='   ';b.els.due.value='2026-10-21';b.els['task-form'].submit({preventDefault(){}});assert.equal(b.els.title.attrs['aria-invalid'],'true');assert(b.els.title.focused);assert.equal(b.run('tasks.length'),0);
b.els.title.value='한국어 복습';b.els.category.value='공부';b.els['task-form'].submit({preventDefault(){}});assert.equal(b.run('tasks.length'),1);assert.equal(b.run('tasks[0].title'),'한국어 복습');
b=boot('?sim=save-error');assert.equal(b.run("commit([], 'saved')"),false);assert.equal(b.els.retry.hidden,false);b.els.retry.onclick();assert(b.run('storageReady'));assert.equal(b.run("commit([], 'saved')"),true);
b=boot('', '{bad json');assert(b.els['new-task'].disabled);assert(b.els['storage-error'].textContent.includes('덮어쓰지'));
console.log('PASS: 17 assertions: reproducible read failure + retry, loading, input accessibility, add, write failure + retry, corrupted storage protection.');
