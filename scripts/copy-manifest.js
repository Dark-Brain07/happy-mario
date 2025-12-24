import { copyFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';

const source = 'app/.well-known/farcaster.json';
const dest = 'dist/.well-known/farcaster.json';

mkdirSync(dirname(dest), { recursive: true });
copyFileSync(source, dest);

console.log('✅ Manifest copied to dist/.well-known/');
