package net.kilocode.netherspear.client;

import net.minecraft.world.item.ItemStack;

/**
 * Duck-interface implemented onto {@code ThrownTridentRenderState} by {@code ThrownTridentRenderStateMixin}.
 *
 * <p><b>Why:</b> Minecraft 26.2 decouples entity state extraction from rendering via immutable/pooled
 * render state objects; custom render data must live on the render state rather than accessing the entity directly during submit.
 * <p><b>Enhances Nether Spear Mod:</b> Safely carries the thrown Nether Spear {@link ItemStack} across
 * the extract -> submit boundary so {@code ThrownTridentRendererMixin} renders the 168-element 3D spear model in flight.
 */
public interface SpearRenderStateAccessor {
    ItemStack netherspear$getSpearItem();

    void netherspear$setSpearItem(ItemStack stack);
}
