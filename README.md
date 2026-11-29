# Nether Spear Mod (Fabric 26.2)

[![Minecraft](https://img.shields.io/badge/Minecraft-26.2-3B8526?style=flat-square)](https://www.minecraft.net/)
[![Loader](https://img.shields.io/badge/Fabric-0.19.5+-DBD0B4?style=flat-square)](https://fabricmc.net/)
[![Java](https://img.shields.io/badge/Java-25-ED8B00?style=flat-square)](https://adoptium.net/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)

A **Nether-only fiery Trident-style 3D Lance** mod featuring a 168-element Blockbench **Nether Spear** (`netherspear:nether_spear`) and **Crimson Spear** catalyst (`netherspear:spear`), Nether-gated crafting ritual, held **Fire Resistance**, **Lava Riptide** spin-dashing, **Quick Loyalty V** projectile return, and fiery impact ignition without lightning.

> **Interactive Live 3D Studio & In-Page Guide (Safe Browser Sandbox):**
> - **Live Web App:** https://jai1aiger.github.io/nether-spear-mod/
> - Includes an in-page **How to Use & Abilities** guide panel alongside the Three.js **Live Code & 3D Parameters Studio** (`live-preview/`, deployed to GitHub Pages and Vercel-ready via `vercel.json`). Any edits made in the public web studio run strictly inside your browser sandbox (`SANDBOX LIVE`) and **never modify the original mod or compiled `.jar`**.

---

## Requirements

- **Minecraft:** `26.2`
- **Mod Loader:** `Fabric Loader >= 0.19.5` (`0.20.1+` supported)
- **Required Dependency:** `Fabric API` (`0.161.0+26.2`)
- **Java:** `25+`

---

## How to Install & Use the Modpack

### 1. Installing the Mod / Modpack
1. Install **Fabric Loader `0.19.5+`** (or `0.20.1+`) for **Minecraft `26.2`** in your launcher (Official Minecraft Launcher, Prism Launcher, Modrinth App, or SKlauncher) and configure **Java `25+`**.
2. Download `NetherSpearMod-1.0.0.jar` from [GitHub Releases](../../releases) and drop it along with **Fabric API (`0.161.0+26.2`)** into your instance's `.minecraft/mods/` (or `.minecraft/instances/<InstanceName>/mods/`) folder.
3. **Recommended 26.2 Fabric Modpack Stack (Optional Performance & Lava Visibility Mods):**
   - `ClearWaterLava-Fabric-26.2.jar` (clearer underwater/lava visibility during Lava Riptide dashes)
   - `sodium-fabric-0.9.2+mc26.2.jar`, `iris-fabric-1.11.4+mc26.2.jar`, `lithium-fabric-0.25.3+mc26.2.jar`, `ferritecore-9.0.0-fabric.jar`, `ImmediatelyFast-Fabric-1.16.5+26.2.jar`, `entityculling-fabric-1.11.3-mc26.2.jar`, `Gamma-Utils-Fabric-3.1.3+mc26.2.jar`
4. **Combining with Companion 26.2 Mods:** You can run `NetherSpearMod-1.0.0.jar` alongside `shang_chi_ten_rings-1.0.0.jar` ([shang-chi-ten-rings](https://github.com/jai1aiger/shang-chi-ten-rings)) and `water_wheel_axe-1.0.0.jar` ([water-wheel-battle-axe](https://github.com/jai1aiger/water-wheel-battle-axe)) in the same `26.2` `mods/` folder with zero conflicts.
5. **Multiplayer:** Install `NetherSpearMod-1.0.0.jar` + `Fabric API` on **both** the server and every client so custom 3D thrown spear rendering, Nether crafting validation, and flame bursts sync cleanly.

### 2. Getting the Spears In-Game
- **Creative Mode:** Both items appear in Minecraft's **Combat** creative tab and are fireproof (`fireResistant()`, stack size `1`).
  - **Crimson Spear (`netherspear:spear`):** Fireproof base spear catalyst; right-clicking swings the spear with `SPEAR_USE` audio.
  - **Nether Spear (`netherspear:nether_spear`):** Rare, unbreakable (no durability bar) 3D fiery lance with vanilla Trident melee damage/speed attributes (`TridentItem.createAttributes()`).
- **Commands:**
  ```mcfunction
  /give @s netherspear:spear
  /give @s netherspear:nether_spear
  ```

### 3. Nether-Only Crafting Ritual (3x3 Crafting Table)
`NetherSpearRecipe` enforces that the crafting table **MUST be placed inside The Nether (`Level.NETHER`)** — the recipe fails cleanly in the Overworld or The End.

Place **1 Netherite Spear** (`minecraft:netherite_spear`) or **1 Crimson Spear** (`netherspear:spear`) in the center (`S`), surrounded by **4 Blaze Rods** (`B`) and **4 Fire Charges** (`F`) in either alternating ring pattern:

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

---

## Abilities & Controls (Complete Guide)

### Quick Reference Table

| Ability | Exact Trigger | Dimension / Condition | Key Effects & Stats |
| :--- | :--- | :--- | :--- |
| **1. Held Fire Resistance** | Hold **Nether Spear** in **Main Hand** or **Offhand** | **Any dimension** (Overworld, Nether, End) | Grants continuous ambient **Fire Resistance** (`250` ticks refreshed automatically without overwriting stronger player Fire Resistance potions) and cleanly strips only the mod-granted effect when unequipped. |
| **2. Nether-Only Gate** | **Right-Click** outside The Nether | Overworld / The End | Refuses to charge, throw, or Riptide outside `Level.NETHER`, displaying `"The Nether Spear only awakens in the Nether."` on the action bar. |
| **3. Lava Riptide Spin Dash** | **Hold Right-Click (`10+` ticks / `0.5s`) & Release** while submerged in lava | **Inside Nether lava** (player not riding an entity) | Launches along your exact aim vector (`3.0f` strength) with a `20`-tick Riptide spin-attack (`8.0f` spin damage) — **zero enchantments required**. |
| **4. Thrown Lance + Quick Loyalty V** | **Hold Right-Click (`10+` ticks / `0.5s`) & Release** on land or in air | **Inside The Nether** | Launches at `2.5f` speed with innate **Loyalty V** and accelerated return (immediately on ground hit with zero 5-tick delay, after `> 20` ticks in lava, or after `> 40` ticks in flight). Deals `8.0f` base projectile damage (+ Trident enchants), ignites targets for `8.0f` seconds with `16` `FLAME` particles + `FIRECHARGE_USE` sound (**no lightning**). |
| **5. Fiery Melee Strike** | **Left-Click** an entity | **Inside The Nether** | Deals Trident-tier melee damage, ignites hit targets for `8.0f` seconds, and bursts `10` `FLAME` particles + Fire Charge sound. |

### Recommended Usage Flow
1. **Craft in the Nether:** Bring a Crafting Table, `4x` Blaze Rods, `4x` Fire Charges, and a Netherite Spear (or Crimson Spear) into **The Nether** to forge the **Nether Spear**.
2. **Passive Lava Safety:** Keep the Nether Spear in your **Main Hand** or **Offhand** for permanent Fire Resistance while traversing Nether fortresses, bastions, and lava oceans.
3. **Nether Combat & Mobility:**
   - On land/bridges, **Hold & Release Right-Click** (`>= 0.5s`) to snipe mobs/players with **Quick Loyalty V** and `8s` fire ignition, or **Left-Click** for fiery melee hits.
   - Inside lava lakes, **Hold & Release Right-Click** (`>= 0.5s`) to rocket across lava pools with **Lava Riptide** spin attacks.

---

## Live 3D Studio & Parameter Preview (`live-preview/`)

### Hosted Live View (Direct Link + Vercel)
- **Live Deployed Studio (GitHub Pages):** https://jai1aiger.github.io/nether-spear-mod/
- **Vercel One-Click Deploy:** Deploy directly to Vercel using [`vercel.json`](./vercel.json):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/jai1aiger/nether-spear-mod)

- **In-Page Guide:** Click **How to Use & Abilities** in the 3D Stage HUD to inspect Nether crafting grids, modpack setup, and clickable ability previews directly in the browser.
- **3D Stage Modes:** `1. Spear Showcase (Turntable)`, `2. Third-Person Held Pose`, `3. Charging / Aiming Pose`, `4. Thrown Projectile + Loyalty V`, `5. Lava Riptide Spin Attack`, `6. Ground Drop & GUI Card`.
- **Safe Editing:** Edits to Java constants, Blockbench JSON models, or sliders on the hosted web view stay in browser memory (`SANDBOX LIVE`) with **Export** and **Reset** controls — original repository files and mod JARs stay completely untouched.

### Run Locally (2-Way Sync with VS Code)
```bash
cd live-preview
npm install
node server.js
```
Open `http://127.0.0.1:4175` — edits in VS Code (`src/main/java/...` or `src/main/resources/assets/netherspear/...`) or in the studio UI update the 3D viewport via SSE in real time.

---

## Building the Mod from Source

```bash
python build_nether_spear.py
```
Compiles Java 25 classes against Minecraft 26.2 + Fabric libraries (`cp_26_2.txt`) and packages `mods/NetherSpearMod-1.0.0.jar`. (Update local paths at the top of `build_nether_spear.py` to match your workspace if building outside the author machine.)
