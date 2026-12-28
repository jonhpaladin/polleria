"""Sucursales fijas del negocio (spec 026)."""

from dataclasses import dataclass


@dataclass(frozen=True)
class BranchSeed:
    id: str
    name: str
    address: str


BRANCHES: tuple[BranchSeed, ...] = (
    BranchSeed(id="tere", name="Tere", address="Juan Álvarez 1430A"),
    BranchSeed(id="tlaquepaque", name="Tlaquepaque", address="Porvenir 275"),
    BranchSeed(id="zapopan", name="Zapopan", address="Emiliano Zapata 40"),
)

BRANCH_IDS = frozenset(branch.id for branch in BRANCHES)
