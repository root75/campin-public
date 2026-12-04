// LogProg 05 « Le moteur du jeu » : le projet de départ est à jour avec son fabricant,
// le projet de départ ne contient aucune mécanique, et le corrigé contient celles des six missions.
// Le corrigé a été joué dans le vrai TurboWarp (turbowarp.org, 04/12/2026) : chute, pose, saut, tête cognée,
// lave, « Gagné ! ». Ce test ne rejoue pas le jeu : il garde les fichiers et leur contenu.
const { execFileSync } = require('child_process');
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const ici = path.join(__dirname, '..', 'moteur-du-jeu');
const os = require('os');
const fichiers = ['moteur-depart.sb3'];
const corrigeTmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'moteur-')), 'moteur-corrige.sb3');
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(path.join(ici, f))).digest('hex');
const erreurs = [];

const avant = fichiers.map(md5);
execFileSync('python3', [path.join(ici, 'projets', 'fabriquer.py'), '--corrige', corrigeTmp], { stdio: 'pipe' });
fichiers.forEach((f, i) => {
  if (md5(f) !== avant[i]) erreurs.push(`${f} n’était pas à jour : relancer python3 moteur-du-jeu/projets/fabriquer.py et commiter`);
});

const projet = f => JSON.parse(execFileSync('python3', ['-c',
  'import sys,zipfile;print(zipfile.ZipFile(sys.argv[1]).read("project.json").decode())', path.isAbsolute(f) ? f : path.join(ici, f)]).toString());
const blocs = f => Object.values(projet(f).targets.find(t => t.name === 'Héros').blocks);

const depart = blocs('moteur-depart.sb3');
const def = depart.find(b => b.opcode === 'procedures_definition');
if (!def) erreurs.push('départ : pas de « définir une image du jeu »');
else if (def.next) erreurs.push('départ : « définir une image du jeu » doit être vide');
if (!depart.some(b => b.opcode === 'control_forever')) erreurs.push('départ : la boucle « répéter indéfiniment » manque');
for (const op of ['sensing_touchingcolor', 'data_changevariableby', 'control_if'])
  if (depart.some(b => b.opcode === op)) erreurs.push(`départ : ${op} ne doit pas y être (c’est le travail de l’élève)`);

const corrige = blocs(corrigeTmp);
if (fs.existsSync(path.join(ici, 'moteur-corrige.sb3'))) erreurs.push('moteur-corrige.sb3 ne doit pas être publié (dépôt public)');
const attendus = {
  'operator_and': 'mission 4 (non droite ET non gauche)', 'operator_or': 'missions 3 et 6', 'operator_not': 'missions 2, 4, 5',
  'control_if_else': 'tête cognée, murs', 'control_repeat_until': 'sortir du sol, du mur', 'sensing_touchingcolor': 'sol, lave, arrivée',
  'motion_yposition': 'chute dans le vide', 'looks_sayforsecs': '« Gagné ! »', 'control_stop': 'stop tout',
};
for (const [op, ou] of Object.entries(attendus))
  if (!corrige.some(b => b.opcode === op)) erreurs.push(`corrigé : ${op} manque (${ou})`);
const couleurs = new Set(corrige.filter(b => b.opcode === 'sensing_touchingcolor').map(b => b.inputs.COLOR[1][1]));
for (const c of ['#000000', '#ff0000', '#00ff00']) if (!couleurs.has(c)) erreurs.push(`corrigé : la couleur ${c} n’est pas testée`);

if (erreurs.length) { console.error('moteur-du-jeu :\n- ' + erreurs.join('\n- ')); process.exit(1); }
console.log(`moteur-du-jeu : OK (départ à jour et vide, corrigé : ${corrige.length} blocs, six missions)`);
