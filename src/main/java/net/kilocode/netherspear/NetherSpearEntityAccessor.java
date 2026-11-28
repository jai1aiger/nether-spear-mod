package net.kilocode.netherspear;

import net.minecraft.world.item.ItemStack;

/**
 * Duck-interface implemented onto {@code ThrownTrident} via {@code ThrownTridentMixin}.
 *
 * <p><b>Why:</b> Vanilla {@code ThrownTrident} hides its private synched spear/weapon stack and
 * lacks a public hook to tag a spawned trident entity as a Nether Spear with custom Loyalty behavior.
 * <p><b>Enhances Nether Spear Mod:</b> Bridges item throw logic, server projectile physics, and
 * client 3D rendering so thrown Nether Spears preserve their 3D model, Loyalty V return, and fire hit effects.
 */
public interface NetherSpearEntityAccessor {
    void netherspear$initNetherSpear(ItemStack stack);

    ItemStack netherspear$getSpearItem();
}
