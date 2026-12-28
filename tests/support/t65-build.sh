#!/bin/sh
# Build with OAuth external so the test-only preload can substitute the provider.
# The application and Next configuration are restored even if the build fails.
set -eu
backup=$(mktemp)
cp next.config.ts "$backup"
restore() { cp "$backup" next.config.ts; rm -f "$backup"; }
trap restore EXIT HUP INT TERM
node -e "const fs=require('fs'); const p='next.config.ts'; const s=fs.readFileSync(p,'utf8'); const needle='const config: NextConfig = {'; if (!s.includes(needle)) throw Error('Unexpected Next config'); fs.writeFileSync(p,s.replace(needle,needle + \" serverExternalPackages: ['google-auth-library'],\"));"
npm run build
