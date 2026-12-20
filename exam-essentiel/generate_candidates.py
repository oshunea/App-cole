"""Jeu de test fictif pour l'étape 9-10 (Apex Search) : 45 profils Tech, dont 6 doublons
volontaires (orthographe du nom et e-mail différents, même personne) et 4 profils proches
mais distincts. Toutes les données sont inventées. Sortie : candidats_test.csv"""
import csv, random
random.seed(7)
first = ["Camille","Hugo","Inès","Théo","Léa","Nathan","Sarah","Lucas","Emma","Maxime","Julie","Antoine","Clara","Romain","Manon","Paul","Zoé","Adrien","Alice","Victor","Eva","Louis","Jade","Samuel","Lola","Mehdi","Anaïs","Karim","Noémie","Bastien","Chloé","Yanis","Marion","Olivier","Pauline","Thomas","Salomé","Quentin","Elodie","Rayan"]
last = ["Martin","Bernard","Dubois","Thomas","Robert","Richard","Petit","Durand","Leroy","Moreau","Simon","Laurent","Lefebvre","Michel","Garcia","David","Bertrand","Roux","Vincent","Fournier","Morel","Girard","Andre","Mercier","Dupont","Lambert","Bonnet","Francois","Martinez","Legrand","Garnier","Faure","Rousseau","Blanc","Guerin","Muller","Henry","Roussel","Nicolas","Perrin"]
roles = ["CTO","VP Engineering","Data Scientist","Head of Data","Engineering Manager","Architecte Cloud","Lead DevOps","Directeur Technique"]
skills = ["Python","Kubernetes","Azure","AWS","Machine Learning","Go","TypeScript","Scala","Data Engineering","Cybersécurité"]
rows = []
for i in range(36):
    f, l = first[i], last[i]
    rows.append({"nom": f"{f} {l}", "email": f"{f.lower()}.{l.lower()}@mail.test".replace("ï","i").replace("é","e").replace("ë","e"),
        "poste": random.choice(roles), "competences": ", ".join(random.sample(skills, 3)), "salaire_k": random.randrange(120, 230, 5), "ville": random.choice(["Paris","Lyon","Nantes","Lille","Bordeaux"])})
# 6 doublons volontaires : même personne, nom orthographié autrement, autre e-mail
def typo(n, k):
    f, l = n.split(" ", 1)
    return [f[:-1] + " " + l, f + "  " + l.upper(), f + " " + l + " ", f.replace("a", "e", 1) + " " + l, f + " " + l[:-1], f.upper() + " " + l][k]
for k, src in enumerate([0, 5, 9, 14, 20, 27]):
    d = dict(rows[src]); d["nom"] = typo(rows[src]["nom"], k); d["email"] = "perso." + d["email"]; rows.append(d)
# 3 profils proches mais distincts (homonymes à un caractère près, personnes différentes)
for nom, email in [("Hugo Moreau","hugo.moreau2@mail.test"),("Lucas Richard","l.richard@mail.test"),("Sarah Thomas","sarah.thomas.dev@mail.test")]:
    rows.append({"nom": nom, "email": email, "poste": random.choice(roles), "competences": ", ".join(random.sample(skills, 3)), "salaire_k": random.randrange(120, 230, 5), "ville": "Paris"})
with open("exam-essentiel/candidats_test.csv", "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
print(len(rows), "lignes")
