package net.kilocode.netherspear;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.kilocode.netherspear.item.ModItems;
import net.kilocode.netherspear.recipe.ModRecipes;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.CreativeModeTab;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Primary Fabric {@link ModInitializer} entrypoint for the Nether Spear Mod.
 *
 * <p><b>Why:</b> Fabric invokes {@link #onInitialize()} during common startup so registries,
 * custom recipe serializers, server tick events, and creative tab entries are bound before world load.
 * <p><b>Enhances Nether Spear Mod:</b> Guarantees both the base Crimson Spear ingredient and the
 * Nether Spear weapon appear in the Combat creative tab and have their Nether-gated mechanics active.
 */
public class NeatherSpearMod implements ModInitializer {
    public static final String MOD_ID = "netherspear";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    @Override
    public void onInitialize() {
        /*
         * Register items before recipes and events so custom recipe matching and tick handlers
         * always resolve valid item registry references.
         */
        ModItems.registerItems();
        ModRecipes.register();
        NetherSpearEvents.register();

        // Expose both spears directly inside Minecraft's Combat creative tab for immediate testing/play.
        ResourceKey<CreativeModeTab> combatTab = ResourceKey.create(
                Registries.CREATIVE_MODE_TAB,
                Identifier.withDefaultNamespace("combat")
        );
        CreativeModeTabEvents.modifyOutputEvent(combatTab).register(output -> {
            output.accept(ModItems.SPEAR);
            output.accept(ModItems.NETHER_SPEAR);
        });

        LOGGER.info("[NeatherSpearMod] Nether Spear Mod initialized!");
    }

    /**
     * Helper to build namespaced {@link Identifier} keys under {@code netherspear:} consistently.
     */
    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }
}
