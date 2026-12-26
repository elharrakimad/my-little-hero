# Packs — lancement numérique uniquement

Depuis le 26 décembre 2026, seul le pack Digital est ouvert aux nouvelles commandes : PDF à colorier (`coloring`) à 79 DH, PDF en couleur (`colored`) à 119 DH. Les deux versions ne sont pas automatiquement réunies dans une commande. `style_prices` définit ces prix ; `get_pack_price` est utilisé pour le devis et la commande stockée côté serveur.

Les offres imprimées 2 à 5 sont temporairement désactivées via `active: false`. Elles restent au catalogue historique pour préserver les commandes existantes. L’API refuse ces offres avant tout appel IA ; le catalogue navigateur ne contient que les offres actives. Le choix du style est conservé jusqu’à la génération et à la commande WhatsApp. Aucun frais de livraison physique n’est annoncé pour les nouvelles commandes.

Les spécifications ci-dessous décrivent aussi les offres historiques, actuellement suspendues.

`packs.json` est le catalogue serveur. `packs.js` en reprend les données pour le navigateur ; le test `tests/packs.test.cjs` vérifie leur égalité et les grilles HTML.

- Digital : 79 DH, PDF à colorier uniquement.
- Petit Artiste : 149 DH, A4 coloriage, sans PDF client.
- Mon Histoire : 199 DH, A5 couleur, sans PDF client.
- Super Héros : 249 DH, A5 couleur + A4 coloriage + PDF, sans crayons ni emballage cadeau.
- Ultimate Hero : 349 DH, ces deux livres + crayons + boîte rigide personnalisée + carte cadeau + PDF.

Livraison séparée : montant confirmé avec le client avant paiement. `total_price` reste le prix du pack hors livraison. Aucun frais de livraison inventé, aucune modification des commandes existantes.

Les nouveaux packs à deux livres demandent un seul univers : la même histoire est produite en couleur, puis ses dix scènes deviennent un cahier à colorier pleine page sans aucun texte, couverture ni souvenir. Les anciennes commandes ne sont pas modifiées. Le worker utilise `adventures[].book_style`. Le PDF couleur peut être imprimé au format A5 ; le PDF coloriage au format A4.

Le parcours existant reste aperçu → commande WAITING_FOR_PAYMENT → confirmation WhatsApp → validation du paiement par l’équipe. Il n’y a pas de passerelle de paiement automatisée dans ce dépôt.

Déploiement : mettre à jour l’API (api.py, packs.py, packs.json) et Streamlit, puis les fichiers statiques. Le navigateur vérifie le pack et le montant retournés par l’API avant d’activer la commande ; un ancien serveur ne permet pas de confirmer un montant erroné. Vérifier le déploiement séparément du push Git.

Tests sans frais IA ni écritures en production : unittest tests/test_order_details.py et tests/test_child_profile.py ; node --test tests/packs.test.cjs tests/preview-origin.test.cjs.

Les PDF internes nécessaires à l’impression sont conservés pour Petit Artiste et Mon Histoire ; ils ne sont pas inclus dans les livrables client. Le catalogue pdf_included et le champ adventures[].digital_copy_included indiquent cette distinction.

Les nouveaux packs Super Héros et Ultimate Hero portent paired_version=same-scenes-v1 sur leur second livre. La production réutilise le story.txt exact et fait redessiner les mêmes scènes couleur en vrais contours de coloriage propres par le modèle image, sans réécrire l’histoire. Un manifeste lie chaque dessin à l’empreinte de sa source.

Correction clean-redraw-v2 : aucun filtre de détection de contours. Chaque dessin est redessiné depuis sa scène couleur, puis contrôlé contre le bruit et les ombres. Un checkpoint par page évite de refacturer les pages déjà terminées après une interruption. Une sortie refusée bloque la publication au lieu de livrer un cahier bruité.
