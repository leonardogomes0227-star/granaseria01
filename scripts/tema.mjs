// Troca o visual do app entre o clássico e o de Natal. Uso: node scripts/tema.mjs natal | classico
// Copia os ícones/logo de public/temas/<nome>/ para public/ e liga ou desliga o tema em src/temaSazonal.ts.
import { copyFileSync, readdirSync, writeFileSync } from 'node:fs';
const nome = process.argv[2];
if (!['natal', 'classico'].includes(nome)) { console.error('Use: node scripts/tema.mjs natal | classico'); process.exit(1); }
for (const f of readdirSync(`public/temas/${nome}`)) copyFileSync(`public/temas/${nome}/${f}`, `public/${f}`);
writeFileSync('src/temaSazonal.ts', `/* Tema sazonal. Troque com: node scripts/tema.mjs natal | classico (não edite à mão). */\nexport const NATAL = ${nome === 'natal'};\n`);
console.log(`Tema ${nome} aplicado.`);
