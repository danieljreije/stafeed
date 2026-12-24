/// <reference types="node" />
// Run: node supabase/jobs/refresh_ads.ts (Node 24 reads TypeScript by itself)
import { main } from './ad_import.ts';

// One line each: a new line from a shop's list could start with a command to GitHub's log.
process.exitCode = await main(process.env, (line) => process.stdout.write(`${line.replace(/[\r\n]+/g, ' ')}\n`));
