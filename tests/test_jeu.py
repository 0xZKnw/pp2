import os
import subprocess
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

RACINE = Path(__file__).resolve().parents[1]


def fichier_local(page, adresse, racine):
    # Résout le chemin local et refuse toute sortie du projet.
    url = urlsplit(adresse)
    if url.scheme in ("https", "http", "data", "blob") or adresse.startswith("#"):
        return None
    chemin = unquote(url.path)
    if url.scheme or url.netloc or not chemin or chemin.startswith("/") or "\\" in chemin:
        raise ValueError(f"Chemin relatif attendu dans {page} pour {adresse!r}")
    fichier = (page.parent / chemin).resolve()
    if racine not in fichier.parents:
        raise ValueError(f"Chemin hors projet dans {page} pour {adresse!r}")
    return fichier


class Ressources(HTMLParser):
    def __init__(self):
        # Prépare la liste des adresses trouvées dans le HTML.
        super().__init__()
        self.adresses = []

    def handle_starttag(self, tag, attrs):
        # Recueille les adresses des ressources et des liens de la balise.
        for nom, valeur in attrs:
            if nom in ("src", "poster") or (tag in ("link", "a") and nom == "href"):
                self.adresses.append(valeur or "")


class Unitaires(unittest.TestCase):
    def test_chemin_depuis_une_sous_page(self):
        # Vérifie le chemin relatif et le décodage des espaces.
        page = RACINE / "html/menu.html"
        self.assertEqual(fichier_local(page, "../assets/a%20b.png?v=2#x", RACINE),
                         RACINE / "assets/a b.png")

    def test_adresses_non_locales(self):
        # Vérifie que les adresses externes et les ancres sont ignorées.
        for adresse in ("https://example.org/a.js", "data:image/png;base64,AA", "#menu"):
            with self.subTest(adresse=adresse):
                self.assertIsNone(fichier_local(RACINE / "index.html", adresse, RACINE))

    def test_chemins_invalides(self):
        # Vérifie le rejet des chemins interdits ou vides.
        for adresse in ("", "/a.js", "file:///a.js", "../a.js", "%2e%2e/a.js", "js\\a.js"):
            with self.subTest(adresse=adresse), self.assertRaises(ValueError):
                fichier_local(RACINE / "index.html", adresse, RACINE)

    def test_extraction(self):
        # Vérifie que seules les balises actives fournissent des adresses.
        parser = Ressources()
        parser.feed('<!-- <img src="absent"> --><link href="a.css"><script src="b.js"></script>')
        self.assertEqual(parser.adresses, ["a.css", "b.js"])


class Integration(unittest.TestCase):
    def test_fichiers_references(self):
        # Vérifie que chaque ressource locale référencée existe.
        for page in [RACINE / "index.html", *(RACINE / "html").rglob("*.html")]:
            parser = Ressources()
            parser.feed(page.read_text(encoding="utf-8"))
            parser.close()
            for adresse in parser.adresses:
                with self.subTest(page=page.name, adresse=adresse):
                    fichier = fichier_local(page, adresse, RACINE)
                    if fichier is not None:
                        self.assertTrue(fichier.is_file(), f"Fichier absent {fichier}")


class E2E(unittest.TestCase):
    def test_ouverture_locale(self):
        # Ouvre le jeu dans Chrome sans serveur et vérifie la présence du canevas.
        page = RACINE / "index.html"
        self.assertTrue(page.is_file())
        with tempfile.TemporaryDirectory() as profil:
            chrome = subprocess.run([
                os.environ.get("CHROME", "google-chrome"), "--headless", "--disable-gpu",
                f"--user-data-dir={profil}", "--enable-logging=stderr", "--dump-dom",
                page.as_uri()
            ], capture_output=True, text=True, timeout=30)
        self.assertEqual(chrome.returncode, 0, chrome.stderr)
        self.assertIn("<body", chrome.stdout)
        self.assertNotIn('id="main-frame-error"', chrome.stdout)
        self.assertNotRegex(chrome.stderr, r'CONSOLE:\d+\].*Uncaught')
        self.assertIn("<canvas", chrome.stdout)


if __name__ == "__main__":
    unittest.main()
