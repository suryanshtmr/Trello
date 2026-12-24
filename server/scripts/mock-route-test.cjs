const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { User } = require('../dist/models/User');
const { Board } = require('../dist/models/Board');
const { List } = require('../dist/models/List');
const { Card } = require('../dist/models/Card');

const store = new Map([[Board, []], [List, []], [Card, []], [User, []]]);
const eq = (a,b) => String(a) === String(b);
const match = (doc, filter = {}) => Object.entries(filter).every(([k,v]) => v && typeof v==='object' && '$in' in v ? v.$in.some(x=>eq(doc[k],x)) : eq(doc[k],v));
function query(model,filter,one=false) {
    let matches = store.get(model).filter(d=>match(d,filter));
    return {
        sort(keys) {matches.sort((a,b)=>{for(const [k,d] of Object.entries(keys)){if(a[k]<b[k])return -d;if(a[k]>b[k])return d;}return 0;});return this;},
        select() {return this;},
        then(resolve,reject) {return Promise.resolve(one ? matches[0]??null : matches).then(resolve,reject);}
    };
}
for (const model of store.keys()) {
    model.find = (filter) => query(model,filter);
    model.findOne = (filter) => query(model,filter,true);
    model.findById = (id) => query(model,{_id:id},true);
    model.exists = async (filter) => (await model.findOne(filter))? {_id:(await model.findOne(filter))._id}:null;
    model.create = async (data) => {
        const doc = new model(data);
        doc.createdAt = new Date();
        doc.updatedAt = new Date();
        if (model===User) doc.password=await require('bcryptjs').hash(doc.password,4);
        await doc.validate();
        store.get(model).push(doc);
        return doc;
    };
    model.findOneAndUpdate=async (filter,update) => {
        const doc=await model.findOne(filter);
        if(!doc)return null;
        doc.set(update);await doc.validate();return doc;
    };
    model.findByIdAndUpdate=async (id,update) => model.findOneAndUpdate({_id:id},update);
    model.deleteMany=async (filter) => {store.set(model,store.get(model).filter(d=>!match(d,filter)));};
    model.deleteOne=async (filter) => {const i=store.get(model).findIndex(d=>match(d,filter));if(i>=0)store.get(model).splice(i,1);};
}
require('../dist/config/db').connectDB=async()=>{};
process.env.MONGO_URI='mongodb://unused.invalid/mock';
process.env.JWT_SECRET='test-only-mock-secret-do-not-use-in-production';
process.env.PORT='5127';
require('../dist/server');
(async ()=>{
    for(let i=0;i<50;i++) {
        try {const r=await fetch('http://localhost:5127/api/health'); if(r.ok)break;} catch{}
        await new Promise(r=>setTimeout(r,100));
    }
    const child=spawn(process.execPath,['scripts/smoke-test.mjs'],{stdio:'inherit',env:{...process.env,TEST_API_URL:'http://localhost:5127/api'}});
    child.on('exit',(code)=>{
        try {
            assert.equal(code,0);
            assert.equal(store.get(Board).length,0);assert.equal(store.get(List).length,0);assert.equal(store.get(Card).length,0);
            console.log('PASS: no remaining board, list or card records in the isolated mock store');
            process.exit(0);
        } catch(e){console.error(e);process.exit(1);}
    });
})().catch(e=>{console.error(e);process.exit(1)});
