#!/usr/bin/env python3
"""Fabrique le squelette TurboWarp du Labo 08 « Construis ton niveau » (3e).

    python3 labo-08/squelette/fabriquer.py      → labo-08/squelette-niveau.sb3

Rien d'autre que la bibliothèque standard. Le fichier produit est toujours le même
pour les mêmes sources (dates de l'archive fixées).

Ce que contient le projet :
- l'arrière-plan « Niveau exemple », dessiné depuis niveau-exemple.txt (48 × 36 cases de 10 px = 480 × 360) ;
- le lutin « Héros » (un costume de 16 × 20 px que l'élève redessine) et son moteur :
  gravité, saut, marche, retour au départ, arrivée. Le sol est reconnu à sa COULEUR,
  pour que n'importe quelle image importée en arrière-plan devienne un niveau jouable.

Couleurs (celles de la palette de Google Sheets, sans nuance) :
  noir #000000 = sol · vert #00ff00 = arrivée · rouge #ff0000 = lave.
"""
import json, struct, zlib, zipfile, hashlib, os

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, '..', 'squelette-niveau.sb3')

CASE = 10
COULEURS = {'1': (0, 0, 0), '2': (0, 255, 0), '3': (255, 0, 0)}
CIEL = (255, 255, 255)

SOL, ARRIVEE, LAVE = '#000000', '#00ff00', '#ff0000'
DEPART_X, DEPART_Y = -220, 150
SAUT, MARCHE, CHUTE_MAX, BAS = 13, 4, -9, -165


# ---------- l'arrière-plan exemple, en PNG ----------
def lire_grille():
    lignes = [l.rstrip('\n') for l in open(os.path.join(ICI, 'niveau-exemple.txt'), encoding='utf-8')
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
VY = ('vitesse y', 'var-vy')


def num(v):
    return [1, [4, str(v)]]


def var_vy():
    return [3, [12, VY[0], VY[1]], [4, '0']]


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


def fixe_vy(v):
    return B.nouveau('data_setvariableto', {'VALUE': [1, [10, str(v)]]}, {'VARIABLE': [VY[0], VY[1]]})


def ajoute_vy(v):
    return B.nouveau('data_changevariableby', {'VALUE': [1, [4, str(v)]]}, {'VARIABLE': [VY[0], VY[1]]})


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


def retour_depart_blocs():
    return [B.nouveau('motion_gotoxy', {'X': num(DEPART_X), 'Y': num(DEPART_Y)}), fixe_vy(0)]


# Script 1 : au drapeau vert, on part du coin en haut à gauche et on fait tourner le moteur.
drapeau = B.nouveau('event_whenflagclicked', top=True, x=40, y=40)
devant = B.nouveau('looks_gotofrontback', fields={'FRONT_BACK': ['front', None]})
depart = retour_depart_blocs()
image = appel('une image du jeu')
arrivee_si = condition(touche_couleur(ARRIVEE), B.pile([
    B.nouveau('looks_sayforsecs', {'MESSAGE': [1, [10, 'Gagné !']], 'SECS': num(2)}),
    B.nouveau('control_stop', fields={'STOP_OPTION': ['all', None]},
              mutation={'tagName': 'mutation', 'children': [], 'hasnext': 'false'})]))
corps_boucle = B.pile([image, arrivee_si])
boucle = B.nouveau('control_forever', {'SUBSTACK': [2, corps_boucle]})
B.accroche(corps_boucle, boucle)
B.pile([drapeau, devant] + depart + [boucle])

# Script 2 : une image du jeu, calculée d'un coup (« sans rafraîchir l'écran »).
# 1. La gravité : la vitesse verticale baisse, plafonnée en chute.
gravite = [ajoute_vy(-1),
           condition(inferieur(var_vy(), num(CHUTE_MAX)), fixe_vy(CHUTE_MAX)),
           change_y(var_vy())]

# 2. Le sol : si le héros est entré dans le noir, on le ressort.
#    En descendant : on le remonte, il est posé, il peut sauter. En montant : il s'est cogné la tête.
remonte = jusqua(non(touche_couleur(SOL)), change_y(num(1)))
saut = condition(ou(touche_pressee('up arrow'), touche_pressee('space')), fixe_vy(SAUT))
pose = B.pile([remonte, fixe_vy(0), saut])
redescend = jusqua(non(touche_couleur(SOL)), change_y(num(-1)))
cogne = B.pile([redescend, fixe_vy(0)])
sol = condition(touche_couleur(SOL), condition(inferieur(var_vy(), num(0)), pose, cogne))


# 3. La marche : un pas, et on le reprend si on est entré dans un mur.
def marche(touche, pas):
    corps = B.pile([change_x(pas), condition(touche_couleur(SOL), change_x(-pas))])
    return condition(touche_pressee(touche), corps)


droite, gauche = marche('right arrow', MARCHE), marche('left arrow', -MARCHE)

# 4. Le retour au départ : dans la lave, ou tombé en bas de l'écran.
ypos = B.nouveau('motion_yposition')
tombe = ou(touche_couleur(LAVE), inferieur([3, ypos, [4, '0']], num(BAS)))
retour = condition(tombe, B.pile(retour_depart_blocs()))

definition('une image du jeu', gravite + [sol, droite, gauche, retour], 40, 330)

COMMENTAIRE = ("Le moteur du jeu. Tu n'as rien à changer ici.\n"
               "Noir = sol · vert = arrivée · rouge = lave (retour au départ).\n"
               "Flèches : marcher · flèche haut ou espace : sauter.\n"
               "Ton travail : l'arrière-plan (ton niveau) et le costume du héros.")


# ---------- le projet ----------
def asset(contenu, ext):
    md5 = hashlib.md5(contenu).hexdigest()
    return md5, '%s.%s' % (md5, ext)


def projet():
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
    heros = {
        'isStage': False, 'name': 'Héros', 'variables': {VY[1]: [VY[0], 0]}, 'lists': {}, 'broadcasts': {},
        'blocks': B.b,
        'comments': {'c1': {'blockId': None, 'x': 420, 'y': 40, 'width': 330, 'height': 150,
                            'minimized': False, 'text': COMMENTAIRE}},
        'currentCostume': 0, 'costumes': [
            {'name': 'Héros', 'dataFormat': 'svg', 'assetId': heros_id, 'md5ext': heros_nom,
             'rotationCenterX': 8, 'rotationCenterY': 10}],
        'sounds': [], 'volume': 100, 'layerOrder': 1, 'visible': True, 'x': DEPART_X, 'y': DEPART_Y,
        'size': 100, 'direction': 90, 'draggable': False, 'rotationStyle': "don't rotate"}
    p = {'targets': [scene, heros], 'monitors': [], 'extensions': [],
         'meta': {'semver': '3.0.0', 'vm': '0.2.0', 'agent': 'campin-public labo-08/squelette/fabriquer.py'}}
    fichiers = {fond_nom: fond, heros_nom: HEROS_SVG.encode()}
    return p, fichiers


def ecrire():
    p, fichiers = projet()
    with zipfile.ZipFile(SORTIE, 'w', zipfile.ZIP_DEFLATED) as z:
        def met(nom, contenu):
            info = zipfile.ZipInfo(nom, date_time=(2026, 12, 7, 8, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, contenu)
        met('project.json', json.dumps(p, ensure_ascii=False, separators=(',', ':')).encode('utf-8'))
        for nom in sorted(fichiers):
            met(nom, fichiers[nom])
    with open(os.path.join(ICI, 'niveau-exemple.png'), 'wb') as f:
        f.write(arriere_plan())
    print('écrit :', os.path.normpath(SORTIE), '(%d blocs)' % len(B.b))


if __name__ == '__main__':
    ecrire()
