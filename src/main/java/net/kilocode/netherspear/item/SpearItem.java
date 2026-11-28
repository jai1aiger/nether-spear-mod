package net.kilocode.netherspear.item;

import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.gameevent.GameEvent;

/**
 * Base Crimson Spear crafting catalyst item ({@code netherspear:spear}).
 *
 * <p><b>Why:</b> Extends vanilla {@link Item} with a server-side swing and spear sound feedback hook
 * so the pre-upgrade spear feels responsive when inspected or swung.
 * <p><b>Enhances Nether Spear Mod:</b> Serves as the fireproof core catalyst placed at the center of
 * the Nether-only 3x3 Blaze Rod + Fire Charge crafting ritual to forge the full Nether Spear.
 */
public class SpearItem extends Item {
    public SpearItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!level.isClientSide()) {
            player.swing(hand, true);
            level.playSound(null, player.getX(), player.getY(), player.getZ(),
                    SoundEvents.SPEAR_USE.value(), SoundSource.PLAYERS, 1.0f, 1.0f);
            level.gameEvent(player, GameEvent.ITEM_INTERACT_FINISH, player.getEyePosition());
        }
        return InteractionResult.SUCCESS;
    }
}
