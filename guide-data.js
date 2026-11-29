export const GUIDE_DATA = {
  title: 'Nether Spear Mod — Modpack & Abilities Guide',
  subtitle: 'Minecraft 26.2 · Fabric >= 0.19.5 · Fabric API 0.161.0+26.2 · Java 25+',
  repoUrl: 'https://github.com/jai1aiger/nether-spear-mod',
  releasesUrl: 'https://github.com/jai1aiger/nether-spear-mod/releases',
  awakeningRule:
    'Active throwing, Lava Riptide, and fiery melee ignite ONLY inside The Nether (Level.NETHER). Held Fire Resistance works in EVERY dimension as soon as you hold netherspear:nether_spear in Main Hand or Offhand.',
  abilities: [
    {
      name: '1. Held Fire Resistance',
      badge: 'Passive · Any Dimension',
      trigger: 'Hold Nether Spear in Main Hand or Offhand',
      stats: 'Duration: 250 ticks refreshed continuously · Amplifier: I (non-destructive to stronger potions)',
      description:
        'Automatically grants ambient Fire Resistance while holding the Nether Spear so you can swim and fight inside Nether lava safely. Cleanly strips only the mod-granted buff when unequipped.',
      previewMode: 'held',
      previewLabel: 'Preview Held Pose in 3D',
    },
    {
      name: '2. Nether-Only Active Gate',
      badge: 'Dimension Rule',
      trigger: 'Right-Click outside The Nether (Overworld or The End)',
      stats: 'Action-bar alert: "The Nether Spear only awakens in the Nether."',
      description:
        'Refuses to charge, throw, or trigger Riptide outside Level.NETHER while preserving passive Fire Resistance.',
      previewMode: 'showcase',
      previewLabel: 'Preview Spear Showcase',
    },
    {
      name: '3. Lava Riptide Spin Dash',
      badge: 'Mobility · Nether Lava Only',
      trigger: 'Hold Right-Click (10+ ticks / 0.5s) & Release while submerged in Nether lava',
      stats: 'Launch Strength: 3.0f · Spin Attack: 20 ticks (8.0f spin damage) · 0 enchantments needed',
      description:
        'Launches you rapidly along your aim vector through Nether lava pools with full Riptide spin-attack momentum (disabled if riding an entity).',
      previewMode: 'riptide',
      previewLabel: 'Preview Lava Riptide in 3D',
    },
    {
      name: '4. Thrown Lance + Quick Loyalty V',
      badge: 'Ranged · Nether Only',
      trigger: 'Hold Right-Click (10+ ticks / 0.5s) & Release on land or in air inside The Nether',
      stats: 'Speed: 2.5f · Base DMG: 8.0f (+ Trident enchants) · Burn: 8.0s · Return: Loyalty V Accelerated',
      description:
        'Launches the 168-element 3D lance with innate Loyalty V and rapid return (immediately on ground impact, >20 ticks in lava, or >40 ticks in flight). Ignites struck targets for 8s with 16 FLAME particles and Fire Charge audio — zero lightning.',
      previewMode: 'thrown',
      previewLabel: 'Preview Thrown Spear in 3D',
    },
    {
      name: '5. Fiery Melee Strike',
      badge: 'Melee · Nether Only',
      trigger: 'Left-Click any entity inside The Nether',
      stats: 'Trident Melee Attributes · Ignite: 8.0s · 10 FLAME particles + Fire Charge sound',
      description:
        'Strikes with vanilla Trident damage/speed, sets enemies ablaze for 8 seconds, and emits a fiery impact burst.',
      previewMode: 'charging',
      previewLabel: 'Preview Charging Pose in 3D',
    },
  ],
  combatFlow: [
    'Enter The Nether with a Crafting Table, 4 Blaze Rods, 4 Fire Charges, and a Netherite Spear (or Crimson Spear) to complete the Nether-only crafting ritual.',
    'Keep the Nether Spear in Main Hand or Offhand for continuous Fire Resistance around Blazes, Ghasts, and lava seas.',
    'On Nether land/bridges, Hold & Release Right-Click (>= 0.5s) to throw with Quick Loyalty V + 8s ignition, or Left-Click for fiery melee.',
    'Inside Nether lava lakes, Hold & Release Right-Click (>= 0.5s) to dash across lava via innate Lava Riptide.',
  ],
  modpackSteps: [
    'Install Fabric Loader >= 0.19.5 (0.20.1+ supported) for Minecraft 26.2 and configure Java 25+.',
    'Download NetherSpearMod-1.0.0.jar from GitHub Releases and place it with Fabric API (0.161.0+26.2) into .minecraft/mods/ (or your launcher instance mods/ folder).',
    'Recommended 26.2 Stack: Add ClearWaterLava-Fabric-26.2.jar for crisp visibility during Lava Riptide dashes, plus Sodium, Iris, Lithium, FerriteCore, ImmediatelyFast, EntityCulling, and Gamma Utils.',
    'Compatible with companion 26.2 mods (Shang-Chi Ten Rings & Water Wheel Battle Axe) in the same mods/ folder.',
    'Creative Combat Tab provides both Crimson Spear (netherspear:spear) and Nether Spear (netherspear:nether_spear).',
  ],
  commands: ['/give @s netherspear:nether_spear', '/give @s netherspear:spear'],
  recipes: [
    {
      title: 'Ritual Pattern A (Blaze Corners · Nether Only)',
      note: 'Crafting Table MUST be placed in The Nether (Level.NETHER)! Fails in Overworld/End.',
      grid: ['B', 'F', 'B', 'F', 'S', 'F', 'B', 'F', 'B'],
      legend: 'S = Netherite Spear or Crimson Spear · B = Blaze Rod · F = Fire Charge',
    },
    {
      title: 'Ritual Pattern B (Fire Charge Corners · Nether Only)',
      note: 'Alternate Nether-only crafting pattern -> netherspear:nether_spear (unbreakable, fireproof)',
      grid: ['F', 'B', 'F', 'B', 'S', 'B', 'F', 'B', 'F'],
      legend: 'S = Netherite Spear or Crimson Spear · B = Blaze Rod · F = Fire Charge',
    },
  ],
};
