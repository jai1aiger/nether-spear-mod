package net.kilocode.netherspear.item;

import net.kilocode.netherspear.NeatherSpearMod;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Rarity;
import net.minecraft.world.item.TridentItem;

import java.util.function.Function;

/**
 * Central item registry for the Nether Spear Mod.
 *
 * <p><b>Why:</b> Minecraft 26.2 requires {@link Item.Properties#setId(ResourceKey)} before instantiating
 * items so registry keys match data/asset definitions in {@code assets/netherspear/items/}.
 * <p><b>Enhances Nether Spear Mod:</b> Registers the fireproof Crimson Spear base item and the Rare
 * fireproof Nether Spear endowed with Trident melee attributes and custom throw/lava abilities.
 */
public class ModItems {
    public static final Item SPEAR = registerItem("spear",
            properties -> new SpearItem(properties.stacksTo(1).fireResistant()));

    public static final Item NETHER_SPEAR = registerItem("nether_spear",
            properties -> new NetherSpearItem(properties
                    .stacksTo(1)
                    .fireResistant()
                    .rarity(Rarity.RARE)
                    .attributes(TridentItem.createAttributes())));

    /**
     * Binds the namespaced {@link ResourceKey} to {@link Item.Properties} prior to item construction
     * and registers the result in {@link BuiltInRegistries#ITEM}.
     */
    private static Item registerItem(String name, Function<Item.Properties, Item> factory) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, NeatherSpearMod.id(name));
        Item.Properties properties = new Item.Properties().setId(key);
        return Registry.register(BuiltInRegistries.ITEM, key, factory.apply(properties));
    }

    public static void registerItems() {
        NeatherSpearMod.LOGGER.info("[NeatherSpearMod] Registering items for {}", NeatherSpearMod.MOD_ID);
    }

    public static ItemStack spearStack() {
        return new ItemStack(SPEAR);
    }

    public static ItemStack netherSpearStack() {
        return new ItemStack(NETHER_SPEAR);
    }
}
