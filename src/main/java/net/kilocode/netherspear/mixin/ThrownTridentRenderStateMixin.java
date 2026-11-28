package net.kilocode.netherspear.mixin;

import net.kilocode.netherspear.client.SpearRenderStateAccessor;
import net.minecraft.client.renderer.entity.state.ThrownTridentRenderState;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

/**
 * Client Mixin storing the thrown Nether Spear {@link ItemStack} inside {@link ThrownTridentRenderState}.
 *
 * <p><b>Why:</b> {@link ThrownTridentRenderState} has no {@code ItemStack} field in vanilla Minecraft 26.2,
 * so this mixin attaches one via {@link SpearRenderStateAccessor}.
 * <p><b>Enhances Nether Spear Mod:</b> Enables thread-safe, pooled render-state extraction for thrown
 * Nether Spear entities without affecting ordinary vanilla Tridents.
 */
@Mixin(ThrownTridentRenderState.class)
public class ThrownTridentRenderStateMixin implements SpearRenderStateAccessor {
    @Unique
    private ItemStack netherspear$spearItem = ItemStack.EMPTY;

    @Override
    public ItemStack netherspear$getSpearItem() {
        return this.netherspear$spearItem;
    }

    @Override
    public void netherspear$setSpearItem(ItemStack stack) {
        this.netherspear$spearItem = stack;
    }
}
