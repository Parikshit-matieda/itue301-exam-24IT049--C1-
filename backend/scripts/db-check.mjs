import mongoose from 'mongoose';
import fs from 'node:fs';

const envFile = 'C:/AWDDF/backend/.env';
const env = Object.fromEntries(
  fs
    .readFileSync(envFile, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index), line.slice(index + 1)];
    })
);

console.log('URI from backend/.env :', env.MONGODB_URI);
const conn = await mongoose.createConnection(env.MONGODB_URI).asPromise();
console.log('connected db name     :', conn.name);

const collections = await conn.db.listCollections().toArray();
console.log('collections           :', collections.map((c) => c.name).join(', ') || '(none)');

for (const { name } of collections) {
  const count = await conn.db.collection(name).countDocuments();
  console.log(`  ${name}: ${count} documents`);
  if (name === 'users') {
    const [user] = await conn.db.collection('users').find({}).limit(2).toArray();
    if (user) console.log('  sample user keys   :', Object.keys(user).join(', '));
  }
}

await conn.close();
