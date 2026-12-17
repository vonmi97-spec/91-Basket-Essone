"""Tests de l'interface avec des données FFBB simulées (tests/mock_ffbb.js).

Lancement :  python3 tests/test_app.py
Échoue (code de sortie 1) au moindre problème : erreur JavaScript, écran vide, bouton manquant.
"""
import pathlib, sys, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / "app/src/main/assets/index.html").as_uri()
MOCK = (ROOT / "tests/mock_ffbb.js").read_text(encoding="utf-8")
FAILS = []


def check(cond, label):
    print(("  ok   " if cond else "  FAIL ") + label)
    if not cond:
        FAILS.append(label)


def run(scheme, viewport):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport=viewport, color_scheme=scheme)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.add_init_script(MOCK)
        pg.goto(PAGE)
        time.sleep(4.5)
        if pg.locator("[data-pv=ok]").count():
            pg.click("[data-pv=ok]")
        if pg.locator("#sheet.on").count():
            pg.click("#sheet", position={"x": 10, "y": 10})
        print(f"[{scheme} {viewport['width']}x{viewport['height']}]")
        check(pg.locator(".hero").count() == 1, "accueil : bandeau du week-end")
        check(pg.locator("#bnav [data-nav]").count() == 5, "barre du bas : 5 boutons")
        pg.click("[data-nav=matchs]"); time.sleep(.6)
        check(pg.locator(".match").count() > 0, "matchs : liste non vide")
        check(pg.locator("#seg button").count() >= 3, "matchs : sous-onglets")
        pg.click("#seg [data-sub=gyms]"); time.sleep(.3)
        check(pg.locator(".group").count() > 0, "matchs : vue gymnases")
        if pg.locator("#seg [data-sub=map]").count():
            pg.click("#seg [data-sub=map]"); time.sleep(.5)
            check(pg.locator("#gymmap,.mapfallback").count() > 0, "matchs : carte des gymnases")
        pg.click("[data-nav=comp]"); time.sleep(2.5)
        check(pg.locator(".cathd").count() > 0, "compétitions : résultats par catégorie")
        pg.click("#seg [data-sub=cls]"); time.sleep(.8)
        check(pg.locator("[data-poule]").count() > 0, "compétitions : poules")
        pg.click("[data-poule] >> nth=0"); time.sleep(1)
        check(pg.locator(".pl .match").count() > 0, "compétitions : calendrier d'une poule")
        pg.click("#seg [data-sub=up]"); time.sleep(.3); pg.click("[data-cat=U13]"); time.sleep(2)
        check(pg.locator("table.prob").count() > 0, "probabilités : tableau")
        pg.click("#seg [data-sub=sty]"); time.sleep(1.5)
        check(pg.locator(".srow").count() > 0, "styles : liste des équipes")
        # page équipe
        if pg.locator(".srow").count():
            pg.click(".srow >> nth=0"); time.sleep(1.2)
            check(pg.locator("#sheetBox .tpage,#sheetBox .stags").count() > 0, "page équipe ouverte")
            pg.click("#sheet", position={"x": 10, "y": 10})
        pg.click("[data-nav=favs]"); time.sleep(.4)
        check(pg.locator("[data-favadd]").count() == 1, "favoris : bouton d'ajout")
        pg.click("[data-nav=more]"); time.sleep(.4)
        check(pg.locator(".mrow").count() >= 4, "plus : menu")
        pg.click("[data-nav=home]"); time.sleep(.4)
        # fiche match
        pg.click("[data-nav=matchs]"); time.sleep(.4); pg.click("#seg [data-sub=list]"); time.sleep(.3)
        pg.click("#main .match >> nth=0"); time.sleep(.5)
        check(pg.locator("#sheet.on").count() == 1, "fiche match ouverte")
        check(pg.locator("#sheetBox [data-share]").count() == 1, "fiche match : bouton Partager")
        check(pg.locator("#sheetBox [data-cal]").count() == 1, "fiche match : bouton Agenda")
        check(not errs, "aucune erreur JavaScript" + (f" ({errs[:2]})" if errs else ""))
        b.close()


for scheme, vp in [("dark", {"width": 390, "height": 844}), ("light", {"width": 390, "height": 844}), ("dark", {"width": 844, "height": 390})]:
    run(scheme, vp)

print("\n" + ("TOUS LES TESTS PASSENT" if not FAILS else f"{len(FAILS)} ÉCHEC(S) : " + " ; ".join(FAILS)))
sys.exit(1 if FAILS else 0)
