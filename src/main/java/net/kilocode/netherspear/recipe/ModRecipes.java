package net.kilocode.netherspear.recipe;

import net.kilocode.netherspear.NeatherSpearMod;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.item.crafting.RecipeSerializer;

/**
 * Custom recipe serializer registry for {@link NetherSpearRecipe}.
 *
 * <p><b>Why:</b> Data-driven {@code data/netherspear/recipe/nether_spear.json} references
 * {@code "type": "netherspear:nether_spear"}, which must exist in {@link BuiltInRegistries#RECIPE_SERIALIZER}.
 * <p><b>Enhances Nether Spear Mod:</b> Enables runtime crafting validation with dimension awareness
 * (Nether-only) that static shaped JSON recipes cannot enforce.
 */
public class ModRecipes {
    public static final RecipeSerializer<NetherSpearRecipe> NETHER_SPEAR_SERIALIZER = Registry.register(
            BuiltInRegistries.RECIPE_SERIALIZER,
            NeatherSpearMod.id("nether_spear"),
            NetherSpearRecipe.SERIALIZER
    );

    public static void register() {
        NeatherSpearMod.LOGGER.info("[NeatherSpearMod] Recipe serializer registered.");
    }
}
