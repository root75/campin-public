#!/usr/bin/env python3
"""Fabrique les deux projets TurboWarp de LogProg 05 « Le moteur du jeu » (3e).

    python3 moteur-du-jeu/projets/fabriquer.py             → moteur-du-jeu/moteur-depart.sb3 (publié)
    python3 moteur-du-jeu/projets/fabriquer.py --corrige   → aussi moteur-du-jeu/projets/moteur-corrige.sb3,
                                                             ignoré par git : ce dépôt est public, le corrigé n'y est jamais

Rien d'autre que la bibliothèque standard ; mêmes sources = mêmes fichiers (dates de l'archive fixées).
Le niveau exemple et le héros sont ceux du Labo 08 (labo-08/squelette/), les nombres aussi.

- moteur-depart.sb3 : le héros, le niveau exemple, le cadre du jeu SANS aucune mécanique :
  au drapeau vert, aller au départ, puis répéter indéfiniment « une image du jeu » ; le bloc
  « une image du jeu » (exécuté sans rafraîchir l'écran) est vide : c'est là que l'élève construit.
- moteur-corrige.sb3 : le même, avec les six missions du cours (pour le professeur, jamais publié).
"""

import json, struct, zlib, zipfile, hashlib, os

ICI = os.path.dirname(os.path.abspath(__file__))
LABO = os.path.join(ICI, '..', '..', 'labo-08', 'squelette')

CASE = 10
COULEURS = {'1': (0, 0, 0), '2': (0, 255, 0), '3': (255, 0, 0)}
CIEL = (255, 255, 255)

SOL, ARRIVEE, LAVE = '#000000', '#00ff00', '#ff0000'
DEPART_X, DEPART_Y = -220, 150
SAUT, MARCHE, CHUTE_MAX, BAS = 13, 4, -9, -165


# ---------- l'arrière-plan exemple, en PNG ----------
def lire_grille():
    lignes = [l.rstrip('\n') for l in open(os.path.join(LABO, 'niveau-exemple.txt'), encoding='utf-8')
              if not l.startswith('#') and l.strip()]
    assert len(lignes) == 36 and all(len(l) == 48 for l in lignes), 'la grille doit faire 48 × 36'
    return lignes


def png(largeur, hauteur, pixel):
    brut = b''.join(b'\x00' + b''.join(bytes(pixel(x, y)) for x in range(largeur)) for y in range(hauteur))
    def bloc(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + bloc(b'IHDR', struct.pack('>IIBBBBB', largeur, hauteur, 8, 2, 0, 0, 0))
            + bloc(b'IDAT', zlib.compress(brut, 9)) + bloc(b'IEND', b''))


def arriere_plan():
    g = lire_grille()
    return png(480, 360, lambda x, y: COULEURS.get(g[y // CASE][x // CASE], CIEL))


HEROS_SVG = '''<svg xmlns="http://www.w3.org/2000/svg" width="16" height="20" viewBox="0 0 16 20">
<rect x="0" y="0" width="16" height="20" rx="3" fill="#3b6fd8"/>
<rect x="3" y="5" width="4" height="4" fill="#ffffff"/><rect x="9" y="5" width="4" height="4" fill="#ffffff"/>
<rect x="5" y="6" width="2" height="2" fill="#1a2b55"/><rect x="11" y="6" width="2" height="2" fill="#1a2b55"/>
<rect x="4" y="13" width="8" height="2" fill="#ffd23f"/>
</svg>'''

# ---------- les blocs ----------
class Blocs:
    def __init__(self):
        self.b, self.n = {}, 0

    def nouveau(self, opcode, inputs=None, fields=None, shadow=False, top=False, x=0, y=0, mutation=None):
        self.n += 1
        i = 'b%03d' % self.n
        d = {'opcode': opcode, 'next': None, 'parent': None, 'inputs': inputs or {},
             'fields': fields or {}, 'shadow': shadow, 'topLevel': top}
        if top:
            d['x'], d['y'] = x, y
        if mutation:
            d['mutation'] = mutation
        self.b[i] = d
        return i

    def pile(self, ids, parent=None):
        """Enchaîne une suite de blocs ; renvoie l'id du premier."""
        for a, b in zip(ids, ids[1:]):
            self.b[a]['next'] = b
            self.b[b]['parent'] = a
        if ids and parent:
            self.b[ids[0]]['parent'] = parent
        return ids[0] if ids else None

    def accroche(self, enfant, parent):
        if enfant:
            self.b[enfant]['parent'] = parent


B = Blocs()


def num(v):
    return [1, [4, str(v)]]



def touche_couleur(c):
    i = B.nouveau('sensing_touchingcolor', {'COLOR': [1, [9, c]]})
    return i


def touche_pressee(nom):
    menu = B.nouveau('sensing_keyoptions', fields={'KEY_OPTION': [nom, None]}, shadow=True)
    i = B.nouveau('sensing_keypressed', {'KEY_OPTION': [1, menu]})
    B.accroche(menu, i)
    return i


def condition(bloc_condition, corps, sinon=None):
    op = 'control_if_else' if sinon is not None else 'control_if'
    inputs = {'CONDITION': [2, bloc_condition], 'SUBSTACK': [2, corps]}
    if sinon is not None:
        inputs['SUBSTACK2'] = [2, sinon]
    i = B.nouveau(op, inputs)
    for e in (bloc_condition, corps, sinon):
        B.accroche(e, i)
    return i


def ou(a, b):
    i = B.nouveau('operator_or', {'OPERAND1': [2, a], 'OPERAND2': [2, b]})
    B.accroche(a, i); B.accroche(b, i)
    return i


def non(a):
    i = B.nouveau('operator_not', {'OPERAND': [2, a]})
    B.accroche(a, i)
    return i


def inferieur(gauche, droite):
    i = B.nouveau('operator_lt', {'OPERAND1': gauche, 'OPERAND2': droite})
    for v in (gauche, droite):
        if v[0] == 3 and isinstance(v[1], str):
            B.accroche(v[1], i)
    return i


def jusqua(bloc_condition, corps):
    i = B.nouveau('control_repeat_until', {'CONDITION': [2, bloc_condition], 'SUBSTACK': [2, corps]})
    B.accroche(bloc_condition, i); B.accroche(corps, i)
    return i




def change_y(entree):
    return B.nouveau('motion_changeyby', {'DY': entree})


def change_x(v):
    return B.nouveau('motion_changexby', {'DX': num(v)})


def appel(proccode):
    return B.nouveau('procedures_call', mutation={'tagName': 'mutation', 'children': [], 'proccode': proccode,
                                                   'argumentids': '[]', 'warp': 'true'})


def definition(proccode, corps_ids, x, y):
    proto = B.nouveau('procedures_prototype', shadow=True, mutation={
        'tagName': 'mutation', 'children': [], 'proccode': proccode, 'argumentids': '[]',
        'argumentnames': '[]', 'argumentdefaults': '[]', 'warp': 'true'})
    d = B.nouveau('procedures_definition', {'custom_block': [1, proto]}, top=True, x=x, y=y)
    B.accroche(proto, d)
    B.pile([d] + corps_ids)
    return d



VX = ('vitesse X', 'var-vx')
VY = ('vitesse Y', 'var-vy')


def var(v):
    return [3, [12, v[0], v[1]], [4, '0']]


def fixe(v, val):
    return B.nouveau('data_setvariableto', {'VALUE': [1, [10, str(val)]]}, {'VARIABLE': [v[0], v[1]]})


def ajoute(v, val):
    return B.nouveau('data_changevariableby', {'VALUE': [1, [4, str(val)]]}, {'VARIABLE': [v[0], v[1]]})


def et(a, b):
    i = B.nouveau('operator_and', {'OPERAND1': [2, a], 'OPERAND2': [2, b]})
    B.accroche(a, i); B.accroche(b, i)
    return i


def superieur(gauche, droite):
    i = B.nouveau('operator_gt', {'OPERAND1': gauche, 'OPERAND2': droite})
    for v in (gauche, droite):
        if v[0] == 3 and isinstance(v[1], str):
            B.accroche(v[1], i)
    return i


def change_x_par(entree):
    return B.nouveau('motion_changexby', {'DX': entree})


def cadre(corrige):
    """Le cadre commun : drapeau ▸ devant ▸ départ ▸ (initialisations) ▸ répéter indéfiniment [une image du jeu]."""
    drapeau = B.nouveau('event_whenflagclicked', top=True, x=40, y=40)
    devant = B.nouveau('looks_gotofrontback', fields={'FRONT_BACK': ['front', None]})
    depart = B.nouveau('motion_gotoxy', {'X': num(DEPART_X), 'Y': num(DEPART_Y)})
    init = [fixe(VY, 0), fixe(VX, 0)] if corrige else []
    image = appel('une image du jeu')
    boucle = B.nouveau('control_forever', {'SUBSTACK': [2, image]})
    B.accroche(image, boucle)
    B.pile([drapeau, devant, depart] + init + [boucle])


def mecaniques():
    """Les six missions, dans l'ordre du cours."""
    # Mission 1 — Tomber
    m1 = [ajoute(VY, -1),
          condition(inferieur(var(VY), num(CHUTE_MAX)), fixe(VY, CHUTE_MAX)),
          change_y(var(VY))]
    # Mission 2 et 3 — Se poser, sauter, la tête cognée
    remonte = jusqua(non(touche_couleur(SOL)), change_y(num(1)))
    saut = condition(ou(touche_pressee('up arrow'), touche_pressee('space')), fixe(VY, SAUT))
    pose = B.pile([remonte, fixe(VY, 0), saut])
    redescend = jusqua(non(touche_couleur(SOL)), change_y(num(-1)))
    cogne = B.pile([redescend, fixe(VY, 0)])
    m23 = [condition(touche_couleur(SOL), condition(inferieur(var(VY), num(0)), pose, cogne))]
    # Mission 4 — Marcher
    m4 = [condition(touche_pressee('right arrow'), fixe(VX, MARCHE)),
          condition(touche_pressee('left arrow'), fixe(VX, -MARCHE)),
          condition(et(non(touche_pressee('right arrow')), non(touche_pressee('left arrow'))), fixe(VX, 0)),
          change_x_par(var(VX))]
    # Mission 5 — Les murs
    recule = condition(superieur(var(VX), num(0)), change_x(-1), change_x(1))
    m5 = [condition(touche_couleur(SOL), jusqua(non(touche_couleur(SOL)), recule))]
    # Mission 6 — Gagner, perdre
    ypos = B.nouveau('motion_yposition')
    tombe = ou(touche_couleur(LAVE), inferieur([3, ypos, [4, '0']], num(BAS)))
    retour = condition(tombe, B.pile([B.nouveau('motion_gotoxy', {'X': num(DEPART_X), 'Y': num(DEPART_Y)}),
                                      fixe(VY, 0)]))
    gagne = condition(touche_couleur(ARRIVEE), B.pile([
        B.nouveau('looks_sayforsecs', {'MESSAGE': [1, [10, 'Gagné !']], 'SECS': num(2)}),
        B.nouveau('control_stop', fields={'STOP_OPTION': ['all', None]},
                  mutation={'tagName': 'mutation', 'children': [], 'hasnext': 'false'})]))
    return m1 + m23 + m4 + m5 + [retour, gagne]


COMMENTAIRE_DEPART = ("Le cadre du jeu : au drapeau vert, le héros va au départ,\n"
                      "puis « une image du jeu » se répète sans fin.\n"
                      "Tu construis le moteur DANS « définir une image du jeu », mission après mission.\n"
                      "Noir = sol · vert = arrivée · rouge = lave.")
COMMENTAIRE_CORRIGE = "Corrigé de LogProg 05 — pour le professeur. Ne pas distribuer."


def asset(contenu, ext):
    md5 = hashlib.md5(contenu).hexdigest()
    return md5, '%s.%s' % (md5, ext)


def projet(corrige):
    global B
    B = Blocs()
    cadre(corrige)
    definition('une image du jeu', mecaniques() if corrige else [], 40, 330)
    fond = arriere_plan()
    fond_id, fond_nom = asset(fond, 'png')
    heros_id, heros_nom = asset(HEROS_SVG.encode(), 'svg')
    scene = {
        'isStage': True, 'name': 'Stage', 'variables': {}, 'lists': {}, 'broadcasts': {}, 'blocks': {},
        'comments': {}, 'currentCostume': 0, 'costumes': [
            {'name': 'Niveau exemple', 'bitmapResolution': 1, 'dataFormat': 'png', 'assetId': fond_id,
             'md5ext': fond_nom, 'rotationCenterX': 240, 'rotationCenterY': 180}],
        'sounds': [], 'volume': 100, 'layerOrder': 0, 'tempo': 60, 'videoTransparency': 50,
        'videoState': 'on', 'textToSpeechLanguage': None}
    variables = {VY[1]: [VY[0], 0], VX[1]: [VX[0], 0]} if corrige else {}
    heros = {
        'isStage': False, 'name': 'Héros', 'variables': variables, 'lists': {}, 'broadcasts': {},
        'blocks': B.b,
        'comments': {'c1': {'blockId': None, 'x': 420, 'y': 40, 'width': 360, 'height': 140, 'minimized': False,
                            'text': COMMENTAIRE_CORRIGE if corrige else COMMENTAIRE_DEPART}},
        'currentCostume': 0, 'costumes': [
            {'name': 'Héros', 'dataFormat': 'svg', 'assetId': heros_id, 'md5ext': heros_nom,
             'rotationCenterX': 8, 'rotationCenterY': 10}],
        'sounds': [], 'volume': 100, 'layerOrder': 1, 'visible': True, 'x': DEPART_X, 'y': DEPART_Y,
        'size': 100, 'direction': 90, 'draggable': False, 'rotationStyle': "don't rotate"}
    p = {'targets': [scene, heros], 'monitors': [], 'extensions': [],
         'meta': {'semver': '3.0.0', 'vm': '0.2.0', 'agent': 'campin-public moteur-du-jeu/projets/fabriquer.py'}}
    return p, {fond_nom: fond, heros_nom: HEROS_SVG.encode()}


def ecrire(sortie, corrige):
    p, fichiers = projet(corrige)
    sortie = os.path.normpath(sortie)
    with zipfile.ZipFile(sortie, 'w', zipfile.ZIP_DEFLATED) as z:
        def met(n, contenu):
            info = zipfile.ZipInfo(n, date_time=(2027, 1, 4, 8, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, contenu)
        met('project.json', json.dumps(p, ensure_ascii=False, separators=(',', ':')).encode('utf-8'))
        for n in sorted(fichiers):
            met(n, fichiers[n])
    print('écrit :', sortie, '(%d blocs)' % len(B.b))


if __name__ == '__main__':
    import sys
    ecrire(os.path.join(ICI, '..', 'moteur-depart.sb3'), False)
    if '--corrige' in sys.argv:
        i = sys.argv.index('--corrige')
        cible = sys.argv[i + 1] if len(sys.argv) > i + 1 else os.path.join(ICI, 'moteur-corrige.sb3')
        ecrire(cible, True)
