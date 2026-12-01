@echo off
cd /d d:\KingFisherWings-frontend
npx vitest run src/features/reports/templates/official/hblDraftFormat59Generate.test.ts src/features/reports/templates/official/brandingChrome.test.ts --reporter=verbose > reports\qa\fresa-multi-format\hbl-format59-872\_vitest59.out.txt 2>&1
echo EXIT:%ERRORLEVEL%>> reports\qa\fresa-multi-format\hbl-format59-872\_vitest59.out.txt
