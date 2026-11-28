package net.kilocode.netherspear;

import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.kilocode.netherspear.item.ModItems;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Server-side lifecycle and per-tick aura handler for the Nether Spear.
 *
 * <p><b>Why:</b> Hooks Fabric's {@code ServerTickEvents.END_SERVER_TICK} and
 * {@code ServerLifecycleEvents.SERVER_STOPPED} to manage temporary potion status without leaking player UUIDs.
 * <p><b>Enhances Nether Spear Mod:</b> Grants ambient Fire Resistance while holding the Nether Spear in
 * either hand (allowing safe Nether lava combat and Lava Riptide dashes) and removes only the mod-granted
 * effect cleanly as soon as the spear is unequipped.
 */
public class NetherSpearEvents {
    private static final int HELD_FIRE_RES_TICKS = 250;
    private static final Set<UUID> FIRE_RES_HOLDERS = new HashSet<>();

    public static void register() {
        ServerLifecycleEvents.SERVER_STOPPED.register(server -> FIRE_RES_HOLDERS.clear());

        // Grant Fire Resistance while holding the Nether Spear in main hand or offhand
        ServerTickEvents.END_SERVER_TICK.register(server -> {
            Set<UUID> activeHolders = new HashSet<>();
            for (ServerPlayer player : server.getPlayerList().getPlayers()) {
                boolean holding = player.getMainHandItem().is(ModItems.NETHER_SPEAR)
                        || player.getOffhandItem().is(ModItems.NETHER_SPEAR);

                if (holding) {
                    /*
                     * Refresh only when missing or when our ambient amplifier-0 effect is nearing expiry,
                     * avoiding overwriting stronger/longer Fire Resistance potions from the player.
                     */
                    MobEffectInstance existing = player.getEffect(MobEffects.FIRE_RESISTANCE);
                    if (existing == null || (existing.isAmbient() && existing.getDuration() <= 210 && existing.getAmplifier() == 0)) {
                        player.addEffect(new MobEffectInstance(
                                MobEffects.FIRE_RESISTANCE,
                                HELD_FIRE_RES_TICKS,
                                0,
                                true,
                                false,
                                true
                        ));
                    }
                    activeHolders.add(player.getUUID());
                } else if (FIRE_RES_HOLDERS.contains(player.getUUID())) {
                    // Strip only the mod-applied ambient buff when switching away from the spear.
                    MobEffectInstance existing = player.getEffect(MobEffects.FIRE_RESISTANCE);
                    if (existing != null
                            && existing.isAmbient()
                            && existing.getDuration() <= HELD_FIRE_RES_TICKS
                            && existing.getAmplifier() == 0) {
                        player.removeEffect(MobEffects.FIRE_RESISTANCE);
                    }
                }
            }
            FIRE_RES_HOLDERS.clear();
            FIRE_RES_HOLDERS.addAll(activeHolders);
        });
    }
}
