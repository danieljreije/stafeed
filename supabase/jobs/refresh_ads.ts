/// <reference types="node" />
// Run: node supabase/jobs/refresh_ads.ts (Node 24 reads TypeScript by itself)
import { main } from './ad_import.ts';

process.exitCode = await main(process.env, (line) => process.stdout.write(`${line}\n`));
