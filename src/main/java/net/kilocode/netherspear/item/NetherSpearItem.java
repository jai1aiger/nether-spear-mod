package net.kilocode.netherspear.item;

import net.kilocode.netherspear.NetherSpearEntityAccessor;
import net.minecraft.ChatFormatting;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.stats.Stats;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.MoverType;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.entity.projectile.arrow.ThrownTrident;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.ItemUseAnimation;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.component.TooltipDisplay;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.gameevent.GameEvent;
import net.minecraft.world.phys.Vec3;

import java.util.function.Consumer;

/**
 * Core Nether Spear weapon class ({@code netherspear:nether_spear}).
 *
 * <p><b>Why:</b> Uses {@link ItemUseAnimation#TRIDENT} so vanilla's raise-arm charge pose and the
 * {@code minecraft:using_item} conditional item model switch to {@code nether_spear_throwing.json} while charging.
 * <p><b>Enhances Nether Spear Mod:</b> Enforces Nether-dimension gating on all active abilities:
 * right-click charge throws a fiery Loyalty V projectile, releasing inside Nether lava triggers a
 * high-velocity Lava Riptide spin dash, and melee hits ignite foes with flame bursts.
 */
public class NetherSpearItem extends Item {
    private static final int CHARGE_TICKS_REQUIRED = 10;
    private static final float THROW_SPEED = 2.5f;
    private static final float RIPTIDE_STRENGTH = 3.0f;
    private static final float FIRE_ASPECT_SECONDS = 8.0f;

    public NetherSpearItem(Properties properties) {
        super(properties);
    }

    @Override
    public ItemUseAnimation getUseAnimation(ItemStack stack) {
        // Delegates to Trident use animation so charging arms + throwing model overrides trigger natively.
        return ItemUseAnimation.TRIDENT;
    }

    @Override
    public int getUseDuration(ItemStack stack, LivingEntity entity) {
        return 72000;
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        // Gate active throw/riptide abilities strictly to the Nether dimension.
        if (level.dimension() != Level.NETHER) {
            if (!level.isClientSide()) {
                player.sendOverlayMessage(
                        Component.translatable("netherspear.tooltip.only_in_nether").withStyle(ChatFormatting.RED)
                );
            }
            return InteractionResult.FAIL;
        }

        player.startUsingItem(hand);
        return InteractionResult.CONSUME;
    }

    @Override
    public boolean releaseUsing(ItemStack stack, Level level, LivingEntity entity, int remainingUseTicks) {
        if (!(entity instanceof Player player)) {
            return false;
        }
        if (level.dimension() != Level.NETHER) {
            return false;
        }

        int chargeTicks = this.getUseDuration(stack, entity) - remainingUseTicks;
        if (chargeTicks < CHARGE_TICKS_REQUIRED) {
            return false;
        }

        // Built-in Riptide inside Nether lava (does not work in Overworld/End)
        if (player.isInLava()) {
            if (player.isPassenger()) {
                return false;
            }
            performLavaRiptide(stack, level, player);
            player.awardStat(Stats.ITEM_USED.get(this));
            return true;
        }

        player.awardStat(Stats.ITEM_USED.get(this));
        if (level instanceof ServerLevel serverLevel) {
            /*
             * Spawn a ThrownTrident tagged via NetherSpearEntityAccessor so Loyalty V return,
             * fire-charge impact ignition, and custom 3D model rendering apply in flight.
             */
            ItemStack projectileStack = stack.consumeAndReturn(1, player);
            ThrownTrident trident = Projectile.spawnProjectileFromRotation(
                    ThrownTrident::new,
                    serverLevel,
                    projectileStack,
                    player,
                    0.0f,
                    THROW_SPEED,
                    1.0f
            );
            ((NetherSpearEntityAccessor) trident).netherspear$initNetherSpear(projectileStack);
            if (player.hasInfiniteMaterials()) {
                trident.pickup = AbstractArrow.Pickup.CREATIVE_ONLY;
            } else {
                trident.pickup = AbstractArrow.Pickup.ALLOWED;
            }
            trident.igniteForSeconds(100.0f);

            serverLevel.playSound(null, trident, SoundEvents.TRIDENT_THROW.value(), SoundSource.PLAYERS, 1.0f, 1.0f);
            serverLevel.gameEvent(player, GameEvent.ITEM_INTERACT_FINISH, player.getEyePosition());
        }

        return true;
    }

    /**
     * Launches the wielder along their look vector with Riptide spin-attack momentum when submerged in Nether lava.
     */
    private static void performLavaRiptide(ItemStack stack, Level level, Player player) {
        float yRot = player.getYRot();
        float xRot = player.getXRot();
        float dx = -Mth.sin(yRot * (float) (Math.PI / 180.0)) * Mth.cos(xRot * (float) (Math.PI / 180.0));
        float dy = -Mth.sin(xRot * (float) (Math.PI / 180.0));
        float dz = Mth.cos(yRot * (float) (Math.PI / 180.0)) * Mth.cos(xRot * (float) (Math.PI / 180.0));
        float len = Mth.sqrt(dx * dx + dy * dy + dz * dz);
        if (len > 0.0f) {
            dx *= RIPTIDE_STRENGTH / len;
            dy *= RIPTIDE_STRENGTH / len;
            dz *= RIPTIDE_STRENGTH / len;
        }

        player.push(dx, dy, dz);
        player.startAutoSpinAttack(20, 8.0f, stack);
        if (player.onGround()) {
            player.move(MoverType.SELF, new Vec3(0.0, 1.1999999284744263, 0.0));
        }

        level.playSound(null, player, SoundEvents.TRIDENT_RIPTIDE_3.value(), SoundSource.PLAYERS, 1.0f, 1.0f);
    }

    @Override
    public void hurtEnemy(ItemStack stack, LivingEntity target, LivingEntity attacker) {
        // Apply Nether-only fiery melee burn + flame burst particles on direct spear strikes.
        if (attacker.level().dimension() == Level.NETHER) {
            target.igniteForSeconds(FIRE_ASPECT_SECONDS);
            if (attacker.level() instanceof ServerLevel serverLevel) {
                serverLevel.sendParticles(
                        ParticleTypes.FLAME,
                        target.getX(), target.getY(0.5), target.getZ(),
                        10, 0.25, 0.35, 0.25, 0.04
                );
                serverLevel.playSound(
                        null, target.getX(), target.getY(), target.getZ(),
                        SoundEvents.FIRECHARGE_USE, SoundSource.PLAYERS, 0.8f, 1.0f
                );
            }
        }
        super.hurtEnemy(stack, target, attacker);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void appendHoverText(ItemStack stack, TooltipContext context, TooltipDisplay tooltipDisplay,
                                Consumer<Component> tooltipAdder, TooltipFlag flag) {
        tooltipAdder.accept(Component.translatable("netherspear.tooltip.only_in_nether").withStyle(ChatFormatting.GOLD));
    }
}
