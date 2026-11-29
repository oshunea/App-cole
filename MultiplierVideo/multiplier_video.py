"""MultiplierVideo : répète une vidéo bout à bout (1 à 50 fois), sans perte de qualité.

Aucun réencodage : ffmpeg (embarqué dans l'exe) recopie simplement les images
et le son (-c copy) avec le démultiplexeur « concat ». C'est très rapide.
"""
import os
import queue
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import tkinter as tk
from tkinter import filedialog, messagebox, ttk

MAX_REPETITIONS = 50
# Windows : ne jamais ouvrir de console noire
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)


# ---------------------------------------------------------------- ffmpeg ----
def trouver_ffmpeg():
    """ffmpeg embarqué (exe PyInstaller), sinon à côté du script, sinon dans le PATH."""
    nom = "ffmpeg.exe" if os.name == "nt" else "ffmpeg"
    dossiers = [getattr(sys, "_MEIPASS", None), os.path.dirname(os.path.abspath(__file__))]
    for d in dossiers:
        if d and os.path.isfile(os.path.join(d, nom)):
            return os.path.join(d, nom)
    return shutil.which("ffmpeg")


def _hms_en_secondes(h, m, s):
    return int(h) * 3600 + int(m) * 60 + float(s)


def lire_duree(ffmpeg, video):
    """Durée en secondes, lue avec « ffmpeg -i » (sans ffprobe). None si illisible."""
    p = subprocess.run([ffmpeg, "-hide_banner", "-i", video], capture_output=True,
                       creationflags=NO_WINDOW)
    texte = p.stderr.decode("utf-8", "replace")
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", texte)
    return _hms_en_secondes(*m.groups()) if m else None


def echapper_pour_liste(chemin):
    """Chemin pour un fichier liste « concat » : / et apostrophes protégées."""
    return chemin.replace("\\", "/").replace("'", "'\\''")


def sortie_libre(video, n):
    """Nom de sortie à côté de la vidéo, sans jamais écraser un fichier existant."""
    base, ext = os.path.splitext(video)
    cible = f"{base}_x{n}{ext}"
    i = 2
    while os.path.exists(cible):
        cible = f"{base}_x{n} ({i}){ext}"
        i += 1
    return cible


def format_taille(octets):
    if octets >= 1024 ** 3:
        return f"{octets / 1024 ** 3:.1f} Go"
    return f"{octets / 1024 ** 2:.0f} Mo"


def format_duree(sec):
    sec = int(round(sec))
    h, reste = divmod(sec, 3600)
    m, s = divmod(reste, 60)
    return f"{h} h {m:02d} min {s:02d} s" if h else f"{m} min {s:02d} s"


def multiplier(ffmpeg, video, n, sortie, duree, progression, annule):
    """Lance ffmpeg. progression(fraction) est appelée régulièrement.
    annule() -> True demande l'arrêt. Retourne (ok, message_erreur)."""
    liste = tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8")
    try:
        with liste:
            ligne = f"file '{echapper_pour_liste(video)}'\n"
            liste.write(ligne * n)
        cmd = [ffmpeg, "-hide_banner", "-y", "-nostdin", "-f", "concat", "-safe", "0",
               "-i", liste.name, "-map", "0:v?", "-map", "0:a?", "-c", "copy",
               "-avoid_negative_ts", "make_zero", "-progress", "pipe:1", "-nostats", sortie]
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                creationflags=NO_WINDOW)
        erreurs = []
        # stderr lu à part pour ne pas bloquer ffmpeg
        t = threading.Thread(target=lambda: erreurs.append(proc.stderr.read()), daemon=True)
        t.start()
        total = duree * n
        for brut in proc.stdout:
            if annule():
                proc.kill()
                break
            cle, _, val = brut.decode("utf-8", "replace").strip().partition("=")
            if cle in ("out_time_us", "out_time_ms") and val.lstrip("-").isdigit() and total:
                progression(max(0.0, min(1.0, int(val) / 1_000_000 / total)))
        proc.wait()
        t.join(timeout=2)
        if annule():
            return False, "annulé"
        if proc.returncode != 0:
            return False, (erreurs[0].decode("utf-8", "replace") if erreurs else "Erreur inconnue.")
        return True, ""
    finally:
        try:
            os.remove(liste.name)
        except OSError:
            pass


# ------------------------------------------------------------- interface ----
class Application(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("MultiplierVideo")
        self.resizable(False, False)
        self.ffmpeg = trouver_ffmpeg()
        self.duree = None
        self.taille = 0
        self.fil = None
        self.file = queue.Queue()
        self.stop = False
        self.sortie = None

        self.chemin = tk.StringVar()
        self.n = tk.IntVar(value=2)
        self.resume = tk.StringVar(value="Choisissez une vidéo pour commencer.")
        self.statut = tk.StringVar()

        f = ttk.Frame(self, padding=16)
        f.grid()
        ttk.Label(f, text="1. Votre vidéo", font=("Segoe UI", 10, "bold")).grid(sticky="w")
        ttk.Entry(f, textvariable=self.chemin, width=52, state="readonly").grid(row=1, column=0, pady=4)
        ttk.Button(f, text="Parcourir…", command=self.parcourir).grid(row=1, column=1, padx=(8, 0))

        ttk.Label(f, text="2. Nombre de fois (1 à 50)", font=("Segoe UI", 10, "bold")).grid(
            row=2, sticky="w", pady=(14, 0))
        ligne = ttk.Frame(f)
        ligne.grid(row=3, column=0, columnspan=2, sticky="we")
        self.curseur = ttk.Scale(ligne, from_=1, to=MAX_REPETITIONS, orient="horizontal", length=330,
                                 command=lambda v: self.n.set(round(float(v))))
        self.curseur.set(2)
        self.curseur.grid(row=0, column=0, pady=4)
        self.spin = ttk.Spinbox(ligne, from_=1, to=MAX_REPETITIONS, textvariable=self.n, width=5,
                                command=self.maj)
        self.spin.grid(row=0, column=1, padx=10)
        self.n.trace_add("write", lambda *a: self.maj())

        ttk.Label(f, textvariable=self.resume, justify="left").grid(
            row=4, columnspan=2, sticky="w", pady=(10, 0))

        self.bouton = ttk.Button(f, text="▶  Générer la vidéo", command=self.generer, state="disabled")
        self.bouton.grid(row=5, columnspan=2, pady=14, ipadx=20, ipady=6)
        self.barre = ttk.Progressbar(f, length=470, maximum=100)
        self.barre.grid(row=6, columnspan=2)
        ttk.Label(f, textvariable=self.statut, wraplength=470, justify="left").grid(
            row=7, columnspan=2, sticky="w", pady=(6, 0))
        self.bouton_dossier = ttk.Button(f, text="Afficher le fichier dans son dossier",
                                         command=self.ouvrir_dossier)

        if not self.ffmpeg:
            messagebox.showerror("MultiplierVideo", "ffmpeg est introuvable.\n\n"
                                 "Ce programme est incomplet : récupérez à nouveau MultiplierVideo.exe.")
        self.after(100, self.surveiller)

    # --- choix / résumé
    def nb(self):
        try:
            return max(1, min(MAX_REPETITIONS, int(self.n.get())))
        except (tk.TclError, ValueError):
            return None

    def parcourir(self):
        p = filedialog.askopenfilename(title="Choisir une vidéo", filetypes=[
            ("Vidéos", "*.mp4 *.mov *.mkv *.avi *.webm *.m4v *.mpg *.mpeg *.wmv *.ts"),
            ("Tous les fichiers", "*.*")])
        if not p:
            return
        p = os.path.normpath(p)
        self.chemin.set(p)
        self.bouton_dossier.grid_remove()
        self.statut.set("")
        self.barre["value"] = 0
        self.duree = None
        if self.ffmpeg:
            self.duree = lire_duree(self.ffmpeg, p)
        if not self.duree:
            self.resume.set("Impossible de lire cette vidéo. Essayez un autre fichier.")
            messagebox.showerror("Vidéo illisible", "Ce fichier ne semble pas être une vidéo lisible.")
        else:
            self.taille = os.path.getsize(p)
        self.maj()

    def maj(self):
        n = self.nb()
        if n is not None and abs(self.curseur.get() - n) > 0.5:
            self.curseur.set(n)
        ok = bool(self.duree and n and self.ffmpeg) and not (self.fil and self.fil.is_alive())
        self.bouton.config(state="normal" if ok else "disabled")
        if self.duree and n:
            self.resume.set(f"Durée d'origine : {format_duree(self.duree)}   →   "
                            f"durée finale : {format_duree(self.duree * n)}\n"
                            f"Taille estimée : {format_taille(self.taille * n)}")

    # --- génération
    def generer(self):
        video, n = self.chemin.get(), self.nb()
        sortie = sortie_libre(video, n)
        dossier = os.path.dirname(sortie)
        besoin = int(self.taille * n * 1.05) + 50 * 1024 ** 2
        libre = shutil.disk_usage(dossier).free
        if libre < besoin:
            messagebox.showerror("Pas assez de place",
                                 f"Il faut environ {format_taille(besoin)} de libre dans\n{dossier}\n"
                                 f"mais il n'y a que {format_taille(libre)}.\n\nLibérez de la place et réessayez.")
            return
        self.sortie, self.stop = sortie, False
        self.bouton.config(text="■  Annuler", command=lambda: setattr(self, "stop", True))
        self.bouton_dossier.grid_remove()
        self.statut.set("Création en cours…")
        self.barre["value"] = 0

        def travail():
            try:
                ok, msg = multiplier(self.ffmpeg, video, n, sortie, self.duree,
                                     lambda x: self.file.put(("p", x)), lambda: self.stop)
            except OSError as e:
                ok, msg = False, str(e)
            self.file.put(("fin", ok, msg))
        self.fil = threading.Thread(target=travail, daemon=True)
        self.fil.start()

    def surveiller(self):
        try:
            while True:
                evt = self.file.get_nowait()
                if evt[0] == "p":
                    self.barre["value"] = evt[1] * 100
                    self.statut.set(f"Création en cours… {evt[1] * 100:.0f} %")
                else:
                    self.terminer(*evt[1:])
        except queue.Empty:
            pass
        self.after(100, self.surveiller)

    def terminer(self, ok, msg):
        self.fil = None
        self.bouton.config(text="▶  Générer la vidéo", command=self.generer)
        if ok:
            self.barre["value"] = 100
            self.statut.set(f"Terminé !\nFichier créé :\n{self.sortie}")
            self.bouton_dossier.grid(row=8, columnspan=2, pady=(8, 0))
        else:
            if os.path.exists(self.sortie):
                try:
                    os.remove(self.sortie)
                except OSError:
                    pass
            self.barre["value"] = 0
            if msg == "annulé":
                self.statut.set("Annulé.")
            else:
                self.statut.set("Échec de la création.")
                if re.search(r"No space left|disk full|espace", msg, re.I):
                    messagebox.showerror("Disque plein", "Le disque est plein. Libérez de la place.")
                else:
                    messagebox.showerror("Erreur", "ffmpeg a rencontré un problème :\n\n" + msg[-800:])
        self.maj()

    def ouvrir_dossier(self):
        if os.name == "nt":
            subprocess.Popen(["explorer", "/select,", self.sortie])
        else:
            messagebox.showinfo("Fichier", self.sortie)


if __name__ == "__main__":
    Application().mainloop()
