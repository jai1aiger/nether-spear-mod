# Nether Spear Mod (Fabric 26.2)

[![Minecraft](https://img.shields.io/badge/Minecraft-26.2-3B8526?style=flat-square)](https://www.minecraft.net/)
[![Loader](https://img.shields.io/badge/Fabric-0.19.5+-DBD0B4?style=flat-square)](https://fabricmc.net/)
[![Java](https://img.shields.io/badge/Java-25-ED8B00?style=flat-square)](https://adoptium.net/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)

A **Nether-only fiery Trident-style 3D Lance** mod featuring a 168-element Blockbench **Nether Spear** (`netherspear:nether_spear`) and **Crimson Spear** catalyst (`netherspear:spear`), Nether-gated crafting ritual, held **Fire Resistance**, **Lava Riptide** spin-dashing, **Quick Loyalty V** projectile return, and fiery impact ignition without lightning.

> **Interactive Live 3D Studio (Safe Browser Sandbox):**
> - **Live Web App:** https://jai1aiger.github.io/nether-spear-mod/
> - This repository includes a Three.js **Live Code & 3D Parameters Studio** (`live-preview/`, deployed to GitHub Pages and Vercel-ready via `vercel.json`). Any edits made in the public web studio run inside your browser sandbox (`SANDBOX LIVE`) and **never modify the original mod or compiled `.jar`**.

---

## Requirements

- **Minecraft:** `26.2`
- **Mod Loader:** `Fabric Loader >= 0.19.5`
- **Dependencies:** `Fabric API`
- **Java:** `25+`

---

## How to Use the Mod

### 1. Items & Creative Tab
Both items appear in Minecraft's **Combat** creative tab and are fireproof (`fireResistant()`):

- **Crimson Spear (`netherspear:spear`):** Fireproof base spear catalyst; right-clicking swings the spear with `SPEAR_USE` audio.
- **Nether Spear (`netherspear:nether_spear`):** Rare, unbreakable (no durability bar) 3D fiery lance with vanilla Trident melee damage/speed attributes (`TridentItem.createAttributes()`).

### 2. Nether-Only Crafting Ritual (3x3 Crafting Table)
`NetherSpearRecipe` enforces that the crafting table MUST be placed in **the Nether (`Level.NETHER`)** — crafting fails cleanly in the Overworld or The End.

Arrange **1 Netherite Spear** (or **Crimson Spear**) in the center surrounded by **4 Blaze Rods** and **4 Fire Charges** in either alternating ring pattern:

- **Pattern A (Corners = Blaze Rods):**
  ```text
  B F B
  F S F
  B F B
  ```
- **Pattern B (Corners = Fire Charges):**
  ```text
  F B F
  B S B
  F B F
  ```
*(where `S` = `minecraft:netherite_spear` or `netherspear:spear`, `B` = Blaze Rod, `F` = Fire Charge)*

### 3. Abilities & Controls

| Ability | Trigger | Effect |
| :--- | :--- | :--- |
| **1. Held Fire Resistance** | Hold **Nether Spear** in Main Hand or Offhand | Grants ambient **Fire Resistance** (`250` ticks refreshed continuously) and cleanly strips only the mod-granted buff when unequipped. |
| **2. Nether-Only Gate** | Right-Click outside the Nether | Refuses to charge, throw, or Riptide outside `Level.NETHER`, displaying `"The Nether Spear only awakens in the Nether."` |
| **3. Lava Riptide Spin Dash** | Hold Right-Click (`10+` ticks) & release **inside Nether lava** | Launches along your aim vector (`3.0f` strength, `20`-tick Riptide auto-spin attack) with zero enchantments required. |
| **4. Thrown Lance + Quick Loyalty V** | Hold Right-Click (`10+` ticks) & release on land/air in the Nether | Launches at `2.5f` speed with innate **Loyalty V** and accelerated return (immediately on ground hit, after `>20` ticks in lava, or `>40` ticks in flight). Deals `8.0f` base damage (+ Trident enchants), ignites targets for `8.0f` seconds with `16` `FLAME` particles and `FIRECHARGE_USE` sound (no lightning). |
| **5. Fiery Melee Strike** | Left-Click entity in the Nether | Ignites hit targets for `8.0f` seconds and spawns a `10`-particle `FLAME` burst + Fire Charge sound. |

---

## Installation (Players & Modpacks)

1. Install **Fabric Loader `0.19.5+`** for **Minecraft `26.2`** and place **Fabric API** into your `.minecraft/mods/` folder.
2. Download `NetherSpearMod-1.0.0.jar` from [GitHub Releases](../../releases) and drop it into `.minecraft/mods/`.
3. Launch with **Java 25+**.

---

## Live 3D Studio & Parameter Preview (`live-preview/`)

### Hosted Live View (Direct Link + Vercel)
- **Live Deployed Studio (GitHub Pages):** https://jai1aiger.github.io/nether-spear-mod/
- **Vercel One-Click Deploy:** Deploy directly to Vercel using [`vercel.json`](./vercel.json):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/jai1aiger/nether-spear-mod)

- **Modes:** `1. Spear Showcase (Turntable)`, `2. Third-Person Held Pose`, `3. Charging / Aiming Pose`, `4. Thrown Projectile + Loyalty V`, `5. Lava Riptide Spin Attack`, `6. Ground Drop & GUI Card`.
- **Safe Editing:** Edits to Java constants, Blockbench JSON models, or sliders on the hosted web view remain in browser memory (`SANDBOX LIVE`) with **Export** and **Reset** controls — original repository files and mod JARs stay completely untouched.

### Run Locally (2-Way Sync with VS Code)
```bash
cd live-preview
npm install
node server.js
```
Open `http://127.0.0.1:4175` — edits in VS Code (`src/main/java/...` or `src/main/resources/assets/netherspear/...`) or in the studio UI update the 3D viewport via SSE in real time.

---

## Building from Source

```bash
python build_nether_spear.py
```
Compiles Java 25 classes against Minecraft 26.2 + Fabric libraries (`cp_26_2.txt`) and packages `mods/NetherSpearMod-1.0.0.jar`. (Update local paths at the top of `build_nether_spear.py` to match your workspace if building outside the author machine.)
