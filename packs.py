"""Catalogue commercial : prix hors livraison, calculés côté serveur."""
import json
from pathlib import Path
PACKS = {p["id"]: p for p in json.loads(Path(__file__).with_name("packs.json").read_text(encoding="utf-8"))}
def get_pack(pack_id):
    if type(pack_id) is not int or pack_id not in PACKS:
        raise ValueError("Veuillez choisir un pack valide.")
    return PACKS[pack_id]


def get_pack_price(pack_id, book_style="coloring"):
    """Calculate the selected version's price; retain legacy fixed-price packs."""
    offer = get_pack(pack_id)
    if offer.get("style_prices"):
        if book_style not in offer["style_prices"]:
            raise ValueError("Veuillez choisir un format numérique valide.")
        return offer["style_prices"][book_style]
    return offer["price"]
