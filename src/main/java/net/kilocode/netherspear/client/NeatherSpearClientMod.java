package net.kilocode.netherspear.client;

import net.fabricmc.api.ClientModInitializer;
import net.kilocode.netherspear.NeatherSpearMod;

/**
 * Client-side Fabric {@link ClientModInitializer} entrypoint for the Nether Spear Mod.
 *
 * <p><b>Why:</b> Separates client-only initialization from dedicated server code as required by
 * Fabric's {@code client} entrypoint contract.
 * <p><b>Enhances Nether Spear Mod:</b> Confirms client mod initialization alongside the Mixin-driven
 * 3D thrown spear renderer and conditional throwing item model pipeline.
 */
public class NeatherSpearClientMod implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        NeatherSpearMod.LOGGER.info("[NeatherSpearMod] Client initialized.");
    }
}
