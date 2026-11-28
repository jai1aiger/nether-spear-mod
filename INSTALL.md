# Nether Spear Mod — Install & Build Guide

## What this mod adds
- **Crimson Spear** — base fireproof spear item.
- **Nether Spear** — unbreakable (no durability) 3D Nether-only trident-like spear (`Neather_spear.bbmodel` + `crimson_lance.png`).
  - **Crafting:** Blaze Rod in all 4 corners and Fire Charge on all 4 edges (or swapped), with a **Netherite Spear** (or Crimson Spear) in the center. Craftable **ONLY in the Nether**.
  - **Fire Resistance:** Grants Fire Resistance while held in **main hand or offhand**.
  - **Hold & Release Right-Click (Nether only):**
    - Outside the Nether: refuses with a message (no throw, no Riptide).
    - Inside lava in the Nether: acts like **Riptide** (launches you forward, no enchantment required).
    - On land/air in the Nether: throws like a Trident with **Quick Loyalty** (returns ~0.5s faster than a normal Loyalty Trident, including out of lava).
  - **Impact:** No lightning; ignites hit targets/players like a Fire Charge + Fire Aspect (8s burn) on both thrown and melee hits.

## Build (No Gradle — direct `javac` + `zip`)
```powershell
cd D:\NetherSpearMod_Install
python build_nether_spear.py
```

Outputs:
- `D:\NetherSpearMod_Install\mods\NetherSpearMod-1.0.0.jar`
- Automatically copied to `C:\Users\pedin\AppData\Roaming\.minecraft\instances\mod test\mods\NetherSpearMod-1.0.0.jar`
