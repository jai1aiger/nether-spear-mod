package net.kilocode.netherspear.mixin;

import net.kilocode.netherspear.NetherSpearEntityAccessor;
import net.kilocode.netherspear.item.ModItems;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.projectile.ProjectileDeflection;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.entity.projectile.arrow.ThrownTrident;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.enchantment.EnchantmentHelper;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.EntityHitResult;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Server/common Mixin on {@link ThrownTrident} powering thrown Nether Spear physics and fire combat.
 *
 * <p><b>Why:</b> Registers a dynamic {@link EntityDataAccessor} inside {@code <clinit>} TAIL so
 * thrown Nether Spear stacks sync cleanly to clients without EntityData ID collisions, and hooks
 * {@code tick}, {@code onHitEntity}, and {@code hitBlockEnchantmentEffects} to override vanilla trident behavior.
 * <p><b>Enhances Nether Spear Mod:</b> Grants innate Loyalty V with rapid return on ground impact,
 * lava submersion, or long misses; replaces Channeling lightning with an 8s fire-charge flame burst;
 * and restores the exact Nether Spear stack on pickup or world reload.
 */
@Mixin(ThrownTrident.class)
public abstract class ThrownTridentMixin extends AbstractArrow implements NetherSpearEntityAccessor {
    @Shadow
    @Final
    private static EntityDataAccessor<Byte> ID_LOYALTY;

    @Shadow
    private boolean dealtDamage;

    @Shadow
    public abstract ItemStack getWeaponItem();

    @Unique
    private static EntityDataAccessor<ItemStack> netherspear$spearItem;

    protected ThrownTridentMixin() {
        super(null, null);
    }

    @Inject(method = "<clinit>", at = @At("TAIL"))
    private static void netherspear$initDataId(CallbackInfo ci) {
        netherspear$spearItem = SynchedEntityData.defineId(ThrownTrident.class, EntityDataSerializers.ITEM_STACK);
    }

    @Override
    public void netherspear$initNetherSpear(ItemStack stack) {
        this.getEntityData().set(netherspear$spearItem, stack.copy());
        // Quick Loyalty: level 5 acceleration + immediate return on impact (~0.5s faster than normal Loyalty III)
        this.getEntityData().set(ID_LOYALTY, (byte) 5);
    }

    @Override
    public ItemStack netherspear$getSpearItem() {
        return this.getEntityData().get(netherspear$spearItem);
    }

    @Inject(method = "defineSynchedData", at = @At("TAIL"))
    private void netherspear$defineSynchedData(SynchedEntityData.Builder builder, CallbackInfo ci) {
        builder.define(netherspear$spearItem, ItemStack.EMPTY);
    }

    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void netherspear$readAdditionalSaveData(ValueInput input, CallbackInfo ci) {
        // Re-apply Nether Spear synched state when a saved projectile entity reloads from chunk NBT.
        ItemStack origin = this.getPickupItemStackOrigin();
        if (origin.is(ModItems.NETHER_SPEAR)) {
            this.netherspear$initNetherSpear(origin);
        }
    }

    @Inject(method = "tick", at = @At("HEAD"))
    private void netherspear$quickLoyaltyTick(CallbackInfo ci) {
        if (!this.getEntityData().get(netherspear$spearItem).isEmpty()) {
            // Skip vanilla's 5-tick ground delay (0.25s); return if submerged in lava >1s or flying >2s without hitting
            if (this.isInGround()
                    || (this.tickCount > 20 && this.isInLava())
                    || this.tickCount > 40) {
                this.dealtDamage = true;
            }
        }
    }

    @Inject(method = "getWeaponItem", at = @At("HEAD"), cancellable = true)
    private void netherspear$getWeaponItem(CallbackInfoReturnable<ItemStack> cir) {
        ItemStack spear = this.getEntityData().get(netherspear$spearItem);
        if (!spear.isEmpty()) {
            cir.setReturnValue(spear);
        }
    }

    @Inject(method = "getDefaultPickupItem", at = @At("HEAD"), cancellable = true)
    private void netherspear$getDefaultPickupItem(CallbackInfoReturnable<ItemStack> cir) {
        ItemStack spear = this.getEntityData().get(netherspear$spearItem);
        if (!spear.isEmpty()) {
            cir.setReturnValue(spear.copy());
        }
    }

    @Inject(method = "onHitEntity", at = @At("HEAD"), cancellable = true)
    private void netherspear$onHitEntity(EntityHitResult hitResult, CallbackInfo ci) {
        ItemStack spear = this.getEntityData().get(netherspear$spearItem);
        if (spear.isEmpty()) {
            return;
        }

        Entity target = hitResult.getEntity();
        float damage = 8.0f;
        Entity owner = this.getOwner();
        DamageSource damageSource = this.damageSources().trident(this, owner == null ? this : owner);
        Level currentLevel = this.level();

        this.dealtDamage = true;
        if (currentLevel instanceof ServerLevel serverLevel) {
            damage = EnchantmentHelper.modifyDamage(serverLevel, this.getWeaponItem(), target, damageSource, damage);
            if (target.hurtServer(serverLevel, damageSource, damage)) {
                if (target.getType() == EntityTypes.ENDERMAN) {
                    ci.cancel();
                    return;
                }

                // Instead of lightning: ignite target like Fire Charge + Fire Aspect II (8s burn)
                target.igniteForSeconds(8.0f);
                serverLevel.sendParticles(
                        ParticleTypes.FLAME,
                        target.getX(), target.getY(0.5), target.getZ(),
                        16, 0.3, 0.4, 0.3, 0.05
                );
                serverLevel.playSound(
                        null, target.getX(), target.getY(), target.getZ(),
                        SoundEvents.FIRECHARGE_USE, SoundSource.PLAYERS, 1.0f, 1.0f
                );

                if (target instanceof LivingEntity living) {
                    this.doKnockback(living, damageSource);
                    this.doPostHurtEffects(living);
                }
            }
        }

        this.deflect(ProjectileDeflection.REVERSE, target, this.owner, false);
        this.setDeltaMovement(this.getDeltaMovement().multiply(0.02, 0.2, 0.02));
        this.playSound(SoundEvents.TRIDENT_HIT, 1.0f, 1.0f);
        ci.cancel();
    }

    @Inject(method = "hitBlockEnchantmentEffects", at = @At("HEAD"), cancellable = true)
    private void netherspear$preventLightningOnBlockHit(ServerLevel serverLevel, BlockHitResult hitResult, ItemStack stack, CallbackInfo ci) {
        if (!this.getEntityData().get(netherspear$spearItem).isEmpty()) {
            ci.cancel();
        }
    }
}
