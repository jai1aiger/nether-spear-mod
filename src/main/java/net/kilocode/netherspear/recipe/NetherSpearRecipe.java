package net.kilocode.netherspear.recipe;

import com.mojang.serialization.MapCodec;
import net.kilocode.netherspear.item.ModItems;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.crafting.CraftingInput;
import net.minecraft.world.item.crafting.CustomRecipe;
import net.minecraft.world.item.crafting.RecipeSerializer;
import net.minecraft.world.level.Level;

/**
 * Dimension-gated {@link CustomRecipe} for crafting the Nether Spear.
 *
 * <p><b>Why:</b> Standard Minecraft shaped recipes ignore the crafting table's dimension; extending
 * {@link CustomRecipe} exposes {@link Level} inside {@link #matches(CraftingInput, Level)}.
 * <p><b>Enhances Nether Spear Mod:</b> Enforces that the 3x3 Blaze Rod + Fire Charge + Spear
 * ritual succeeds strictly inside {@link Level#NETHER} and fails cleanly in the Overworld or End.
 */
public class NetherSpearRecipe extends CustomRecipe {
    public static final NetherSpearRecipe INSTANCE = new NetherSpearRecipe();
    public static final MapCodec<NetherSpearRecipe> MAP_CODEC = MapCodec.unit(INSTANCE);
    public static final StreamCodec<RegistryFriendlyByteBuf, NetherSpearRecipe> STREAM_CODEC = StreamCodec.unit(INSTANCE);
    public static final RecipeSerializer<NetherSpearRecipe> SERIALIZER = new RecipeSerializer<>(MAP_CODEC, STREAM_CODEC);

    @Override
    public boolean matches(CraftingInput input, Level level) {
        // Nether-only: refuse outside the Nether dimension
        if (level == null || level.dimension() != Level.NETHER) {
            return false;
        }
        if (input.width() != 3 || input.height() != 3) {
            return false;
        }
        if (!isValidCenterSpear(input.getItem(1, 1))) {
            return false;
        }

        // Accept either:
        // - Blaze Rods in corners, Fire Charges on edges
        // - Fire Charges in corners, Blaze Rods on edges
        return matchesRing(input, Items.BLAZE_ROD, Items.FIRE_CHARGE)
                || matchesRing(input, Items.FIRE_CHARGE, Items.BLAZE_ROD);
    }

    private static boolean isValidCenterSpear(ItemStack stack) {
        return stack.is(Items.NETHERITE_SPEAR) || stack.is(ModItems.SPEAR);
    }

    private static boolean matchesRing(CraftingInput input, Item cornerItem, Item edgeItem) {
        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 3; col++) {
                if (row == 1 && col == 1) {
                    continue;
                }
                ItemStack stack = input.getItem(col, row);
                boolean corner = (row == 0 || row == 2) && (col == 0 || col == 2);
                Item expected = corner ? cornerItem : edgeItem;
                if (!stack.is(expected)) {
                    return false;
                }
            }
        }
        return true;
    }

    @Override
    public ItemStack assemble(CraftingInput input) {
        return ModItems.netherSpearStack();
    }

    @Override
    public RecipeSerializer<? extends CustomRecipe> getSerializer() {
        return ModRecipes.NETHER_SPEAR_SERIALIZER;
    }
}
