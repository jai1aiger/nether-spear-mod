package net.kilocode.netherspear.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import net.kilocode.netherspear.NetherSpearEntityAccessor;
import net.kilocode.netherspear.client.SpearRenderStateAccessor;
import net.kilocode.netherspear.item.ModItems;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.ThrownTridentRenderer;
import net.minecraft.client.renderer.entity.state.ThrownTridentRenderState;
import net.minecraft.client.renderer.item.ItemStackRenderState;
import net.minecraft.client.renderer.state.level.CameraRenderState;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.world.entity.projectile.arrow.ThrownTrident;
import net.minecraft.world.item.ItemDisplayContext;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Client Mixin on {@link ThrownTridentRenderer} to render thrown Nether Spears using their 3D item model.
 *
 * <p><b>Why:</b> Vanilla {@link ThrownTridentRenderer} hardcodes the trident entity model mesh;
 * intercepting {@code extractRenderState} and {@code submit} lets us forward the synched
 * {@link ItemStack} through {@link SpearRenderStateAccessor} and cancel the vanilla trident mesh.
 * <p><b>Enhances Nether Spear Mod:</b> Renders the 168-element Blockbench Nether Spear aligned along
 * the projectile's pitch/yaw flight trajectory at matching large scale in flight and during Loyalty return.
 */
@Mixin(ThrownTridentRenderer.class)
public class ThrownTridentRendererMixin {
    @Unique
    private final ItemStackRenderState netherspear$spearRenderState = new ItemStackRenderState();

    @Inject(method = "extractRenderState(Lnet/minecraft/world/entity/projectile/arrow/ThrownTrident;Lnet/minecraft/client/renderer/entity/state/ThrownTridentRenderState;F)V", at = @At("TAIL"))
    private void netherspear$extractRenderState(ThrownTrident trident, ThrownTridentRenderState state, float partialTick, CallbackInfo ci) {
        ItemStack weapon = ((NetherSpearEntityAccessor) trident).netherspear$getSpearItem();
        if (weapon.is(ModItems.NETHER_SPEAR)) {
            ((SpearRenderStateAccessor) state).netherspear$setSpearItem(weapon);
        } else {
            ((SpearRenderStateAccessor) state).netherspear$setSpearItem(ItemStack.EMPTY);
        }
    }

    @Inject(method = "submit(Lnet/minecraft/client/renderer/entity/state/ThrownTridentRenderState;Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;Lnet/minecraft/client/renderer/state/level/CameraRenderState;)V", at = @At("HEAD"), cancellable = true)
    private void netherspear$submit(ThrownTridentRenderState state, PoseStack poseStack, SubmitNodeCollector submitNodeCollector, CameraRenderState cameraRenderState, CallbackInfo ci) {
        ItemStack spearStack = ((SpearRenderStateAccessor) state).netherspear$getSpearItem();
        if (spearStack != null && !spearStack.isEmpty()) {
            poseStack.pushPose();
            // Orient upright spear geometry along projectile yaw/pitch and scale to match held spear proportions.
            poseStack.mulPose(Axis.YP.rotationDegrees(state.yRot - 90.0F));
            poseStack.mulPose(Axis.ZP.rotationDegrees(state.xRot - 90.0F));
            poseStack.scale(2.15F, 2.15F, 2.50F);
            poseStack.translate(0.0F, -0.45F, 0.0F);

            Minecraft mc = Minecraft.getInstance();
            if (mc.getItemModelResolver() != null) {
                mc.getItemModelResolver().updateForTopItem(
                        this.netherspear$spearRenderState,
                        spearStack,
                        ItemDisplayContext.NONE,
                        mc.level,
                        null,
                        0
                );
                this.netherspear$spearRenderState.submit(
                        poseStack,
                        submitNodeCollector,
                        state.lightCoords,
                        OverlayTexture.NO_OVERLAY,
                        state.outlineColor
                );
            }

            poseStack.popPose();
            ci.cancel();
        }
    }
}
