import test from 'node:test';
import assert from 'node:assert/strict';
import {notesFromBook,suggestions} from '../../platform/scripts/notebook-looksee.mjs';

test('only saved student entries are offered for review',()=>{
 const book={pages:[{title:'Rover',draft:'unfinished',entries:[{title:'Test',at:10,text:'It rolled two meters.'}]}],archive:[{text:'Automatic build log'}]};
 assert.deepEqual(notesFromBook(book),[{project:'Rover',title:'Test',at:10,text:'It rolled two meters.'}]);
 assert.deepEqual(notesFromBook({pages:[{title:'Older sketch'}]}),[]);
 assert.throws(()=>notesFromBook({}));
});

test('prefer matching projects, then the prompt, then recent entries',()=>{
 const rows=['Plan','Test','Test','Test','unknown'].map((title,at)=>({project:at===3?'Bridge':'Rover',title,at,text:'my note'}));
 assert.deepEqual(suggestions(rows,'Rover','What did you measure?').map(r=>r.at),[2,1,0,3]);
 assert.equal(suggestions(rows,'','Which materials did you use?')[0].title,'Plan');
});
