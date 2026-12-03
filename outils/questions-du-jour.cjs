#!/usr/bin/env node
/* « Une question d'avant » (portail/activite.js, idée de Claude retenue par Vincent le 03/12/2026) : une question d'un
   cours déjà fait par la classe, un jour sur trois, sans point. Les questions sont celles des quiz « je révise » :
   rien n'est recopié à la main, cette commande les rassemble dans portail/questions.json.

   node outils/questions-du-jour.cjs              écrit portail/questions.json
   node outils/questions-du-jour.cjs --controle   dit si le fichier est à jour (code 1 sinon) ; tests/activite.cjs l'appelle

   La liste des cours vient de mots-croises/grilles.json (id, titre, niveau, page de révision) : un cours y entre par
   outils/nouveau-cours.cjs ou à la main. Page « je révise » écrite à la main ▸ son « const QUIZ = [ … ]; » ;
   « Je révise » commun (revisions/je-revise/?cours=…) ▸ le quiz de <dossier>/pas-a-pas/revision.json. Un cours sans quiz
   (Labo 07, dont le quiz est sur papier) est laissé de côté. Relancer la commande après avoir changé un quiz. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const racine = path.join(__dirname, '..');
const lis = f => fs.readFileSync(path.join(racine, f), 'utf8');
const SORTIE = 'portail/questions.json';

/** Le tableau QUIZ d'une page écrite à la main, évalué à part (aucun accès à la page ni au disque). */
function quizDeLaPage(html){
  const i = html.indexOf('const QUIZ = [');
  if(i < 0) return [];
  const fin = html.indexOf('\n];', i);
  if(fin < 0) throw new Error('QUIZ sans fin');
  return vm.runInNewContext(html.slice(i + 'const QUIZ = '.length, fin + 2) + ';', Object.create(null), { timeout: 1000 });
}
/** Ce que le portail garde d'une question : l'énoncé, le code éventuel, les choix (le premier est le bon), le
 *  « pourquoi non » de chaque piège, l'explication. Une question incomplète est écartée. */
function propre(q){
  if(!q || typeof q.q !== 'string' || !q.q.trim() || !Array.isArray(q.c) || q.c.length < 2 || !q.c.every(x => typeof x === 'string' && x.trim())) return null;
  const r = { q: q.q.trim(), c: q.c.map(x => x.trim()) };
  if(typeof q.code === 'string' && q.code.trim()) r.code = q.code.replace(/\s+$/, '');
  if(Array.isArray(q.p) && q.p.length === q.c.length && q.p.some(x => typeof x === 'string' && x.trim())) r.p = q.p.map(x => typeof x === 'string' && x.trim() ? x.trim() : null);
  if(typeof q.e === 'string' && q.e.trim()) r.e = q.e.trim();
  return r;
}
function construire(){
  const grilles = JSON.parse(lis('mots-croises/grilles.json')).grilles || {};
  const catalogue = JSON.parse(lis('pas-a-pas/cours.json')).cours || [];
  const cours = {};
  for(const [id, g] of Object.entries(grilles)){
    const revision = typeof g.revision === 'string' ? g.revision : '';
    if(!revision) continue;
    let quiz = [];
    const commun = revision.match(/^revisions\/je-revise\/\?cours=([a-z0-9-]+)/);
    if(commun){
      const c = catalogue.find(x => x.id === commun[1]);
      const f = c && path.join(c.chemin.replace(/\/?$/, '/'), 'revision.json');
      if(f && fs.existsSync(path.join(racine, f))) quiz = JSON.parse(lis(f)).quiz || [];
    } else {
      let f = revision.replace(/[?#].*$/, '');
      if(!f || f.endsWith('/')) f += 'index.html';
      if(fs.existsSync(path.join(racine, f))) quiz = quizDeLaPage(lis(f));
    }
    const questions = (Array.isArray(quiz) ? quiz : []).map(propre).filter(Boolean);
    if(questions.length) cours[id] = { titre: String(g.titre || id), niveau: String(g.niveau || ''), revision, questions };
  }
  return { note: "Écrit par outils/questions-du-jour.cjs depuis les quiz « je révise » : ne pas modifier à la main, relancer la commande. Le premier choix est le bon.", cours };
}
const texte = JSON.stringify(construire(), null, 1) + '\n';
if(process.argv.includes('--controle')){
  const actuel = fs.existsSync(path.join(racine, SORTIE)) ? lis(SORTIE) : '';
  if(actuel !== texte){ console.error(SORTIE + ' n’est pas à jour : node outils/questions-du-jour.cjs'); process.exit(1); }
  console.log(SORTIE + ' : à jour.');
} else {
  fs.writeFileSync(path.join(racine, SORTIE), texte);
  const c = JSON.parse(texte).cours;
  console.log(SORTIE + ' : ' + Object.keys(c).length + ' cours, ' + Object.values(c).reduce((n, x) => n + x.questions.length, 0) + ' questions.');
}
