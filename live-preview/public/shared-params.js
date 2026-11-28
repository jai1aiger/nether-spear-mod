/**
 * Shared parameter extractor and updater used by both:
 *  1) Node local 2-way server (`server.js`) writing Java & Blockbench JSON files
 *  2) Static browser sandbox (`viewer.js` on Vercel) without modifying the original mod or repo
 */

export const PARAM_TARGET_FILE = {
  'thrownRender.scaleXY': 'ThrownTridentRendererMixin.java',
  'thrownRender.scaleZ': 'ThrownTridentRendererMixin.java',
  'thrownRender.yOffset': 'ThrownTridentRendererMixin.java',
  'thrownRender.pitchOffset': 'ThrownTridentRendererMixin.java',
  'thrownRender.yawOffset': 'ThrownTridentRendererMixin.java',

  'item.chargeTicksRequired': 'NetherSpearItem.java',
  'item.throwSpeed': 'NetherSpearItem.java',
  'item.riptideStrength': 'NetherSpearItem.java',
  'item.fireAspectSeconds': 'NetherSpearItem.java',
  'item.meleeFlameCount': 'NetherSpearItem.java',

  'projectile.loyaltyLevel': 'ThrownTridentMixin.java',
  'projectile.lavaReturnTicks': 'ThrownTridentMixin.java',
  'projectile.maxFlightTicks': 'ThrownTridentMixin.java',
  'projectile.thrownDamage': 'ThrownTridentMixin.java',
  'projectile.burnSeconds': 'ThrownTridentMixin.java',
  'projectile.impactFlameCount': 'ThrownTridentMixin.java',

  'events.fireResTicks': 'NetherSpearEvents.java',

  'heldPose.rotZ': 'nether_spear.json',
  'heldPose.transY': 'nether_spear.json',
  'heldPose.transZ': 'nether_spear.json',
  'heldPose.scaleXY': 'nether_spear.json',
  'heldPose.scaleZ': 'nether_spear.json',

  'throwingPose.rotZ': 'nether_spear_throwing.json',
  'throwingPose.transY': 'nether_spear_throwing.json',
  'throwingPose.scaleXY': 'nether_spear_throwing.json',
  'throwingPose.scaleZ': 'nether_spear_throwing.json',
};

function findMethodRange(source, methodName) {
  const cleanName = methodName.replace(/\($/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const declRegex = new RegExp(`\\bvoid\\s+${cleanName}\\s*\\(`);
  const m = declRegex.exec(source);
  if (!m) return null;
  const braceStart = source.indexOf('{', m.index);
  if (braceStart < 0) return null;
  let depth = 0;
  for (let i = braceStart; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return [braceStart, i + 1];
    }
  }
  return [braceStart, source.length];
}

function extractMethodBody(source, methodName) {
  const range = findMethodRange(source, methodName);
  return range ? source.slice(range[0], range[1]) : '';
}

function replaceInMethod(source, methodName, regex, replacer) {
  const range = findMethodRange(source, methodName);
  if (!range) return null;
  const body = source.slice(range[0], range[1]);
  if (!regex.test(body)) return null;
  const updated = body.replace(regex, replacer);
  return source.slice(0, range[0]) + updated + source.slice(range[1]);
}

function formatJavaFloat(num, suffix = 'F') {
  const n = Number(num);
  if (!Number.isFinite(n)) throw new Error('Invalid float value');
  const s = Number(n.toFixed(3)).toString();
  return s.includes('.') ? `${s}${suffix}` : `${s}.0${suffix}`;
}

function formatJavaInt(num) {
  const n = Math.round(Number(num));
  if (!Number.isFinite(n)) throw new Error('Invalid integer value');
  return String(n);
}

function matchFloat(text, regex, fallback) {
  const m = text.match(regex);
  if (!m) return fallback;
  const parsed = Number.parseFloat(m[1]);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function matchInt(text, regex, fallback) {
  const m = text.match(regex);
  if (!m) return fallback;
  const parsed = Number.parseInt(m[1], 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function matchPairFloats(text, regex, fallbackA, fallbackB) {
  const m = text.match(regex);
  if (!m) return [fallbackA, fallbackB];
  const a = Number.parseFloat(m[1]);
  const b = Number.parseFloat(m[2]);
  return [
    Number.isFinite(a) ? a : fallbackA,
    Number.isFinite(b) ? b : fallbackB,
  ];
}

function matchSignedOffset(text, regex, fallback) {
  const m = text.match(regex);
  if (!m) return fallback;
  const sign = m[1] === '-' ? -1 : 1;
  const mag = Number.parseFloat(m[2]);
  return Number.isFinite(mag) ? sign * mag : fallback;
}

export function parseSpearParamsFromTexts(
  {
    renderMixin = '',
    itemClass = '',
    tridentMixin = '',
    eventsClass = '',
    spearModelText = '',
    throwingModelText = '',
  },
  warnings = []
) {
  const parseJsonText = (raw, label) => {
    if (raw && typeof raw === 'object') return raw;
    if (!raw || typeof raw !== 'string') return {};
    try {
      return JSON.parse(raw);
    } catch (err) {
      warnings.push(`Could not parse ${label}: ${err.message}`);
      return {};
    }
  };

  const spearModel = parseJsonText(spearModelText, 'nether_spear.json');
  const throwingModel = parseJsonText(throwingModelText, 'nether_spear_throwing.json');

  const submitBody = extractMethodBody(renderMixin, 'netherspear$submit(');
  const hurtBody = extractMethodBody(itemClass, 'hurtEnemy(');
  const initSpearBody = extractMethodBody(tridentMixin, 'netherspear$initNetherSpear(');
  const quickTickBody = extractMethodBody(tridentMixin, 'netherspear$quickLoyaltyTick(');
  const hitEntityBody = extractMethodBody(tridentMixin, 'netherspear$onHitEntity(');

  const [scaleXY, scaleZ] = matchPairFloats(
    submitBody,
    /poseStack\.scale\(\s*(-?[\d.]+)[fF]\s*,\s*-?[\d.]+[fF]\s*,\s*(-?[\d.]+)[fF]\s*\)/,
    2.15,
    2.5
  );

  const tpRight = spearModel.display?.thirdperson_righthand || {};
  const thRight = throwingModel.display?.thirdperson_righthand || {};

  return {
    timestamp: Date.now(),
    warnings,
    thrownRender: {
      scaleXY,
      scaleZ,
      yOffset: matchFloat(submitBody, /poseStack\.translate\(\s*-?[\d.]+[fF]\s*,\s*(-?[\d.]+)[fF]\s*,\s*-?[\d.]+[fF]\s*\)/, -0.45),
      pitchOffset: matchSignedOffset(submitBody, /Axis\.ZP\.rotationDegrees\(\s*state\.xRot\s*([+-])\s*([\d.]+)[fF]\s*\)/, -90.0),
      yawOffset: matchSignedOffset(submitBody, /Axis\.YP\.rotationDegrees\(\s*state\.yRot\s*([+-])\s*([\d.]+)[fF]\s*\)/, -90.0),
    },
    item: {
      chargeTicksRequired: matchInt(itemClass, /CHARGE_TICKS_REQUIRED\s*=\s*(\d+)/, 10),
      throwSpeed: matchFloat(itemClass, /THROW_SPEED\s*=\s*(-?[\d.]+)[fF]/, 2.5),
      riptideStrength: matchFloat(itemClass, /RIPTIDE_STRENGTH\s*=\s*(-?[\d.]+)[fF]/, 3.0),
      fireAspectSeconds: matchFloat(itemClass, /FIRE_ASPECT_SECONDS\s*=\s*(-?[\d.]+)[fF]/, 8.0),
      meleeFlameCount: matchInt(hurtBody, /ParticleTypes\.FLAME[\s\S]*?,\s*(\d+),\s*[\d.]+,\s*[\d.]+,\s*[\d.]+,\s*[\d.]+/, 10),
    },
    projectile: {
      loyaltyLevel: matchInt(initSpearBody, /ID_LOYALTY,\s*\(byte\)\s*(\d+)/, 5),
      lavaReturnTicks: matchInt(quickTickBody, /this\.tickCount\s*>\s*(\d+)\s*&&\s*this\.isInLava\(\)/, 20),
      maxFlightTicks: matchInt(quickTickBody, /\|\|\s*this\.tickCount\s*>\s*(\d+)/, 40),
      thrownDamage: matchFloat(hitEntityBody, /float\s+damage\s*=\s*(-?[\d.]+)[fF]/, 8.0),
      burnSeconds: matchFloat(hitEntityBody, /target\.igniteForSeconds\(\s*(-?[\d.]+)[fF]\s*\)/, 8.0),
      impactFlameCount: matchInt(hitEntityBody, /ParticleTypes\.FLAME[\s\S]*?,\s*(\d+),\s*[\d.]+,\s*[\d.]+,\s*[\d.]+,\s*[\d.]+/, 16),
    },
    events: {
      fireResTicks: matchInt(eventsClass, /HELD_FIRE_RES_TICKS\s*=\s*(\d+)/, 250),
    },
    heldPose: {
      rotZ: Number(tpRight.rotation?.[2] ?? -24),
      transY: Number(tpRight.translation?.[1] ?? 1.5),
      transZ: Number(tpRight.translation?.[2] ?? 4.0),
      scaleXY: Number(tpRight.scale?.[0] ?? 2.05),
      scaleZ: Number(tpRight.scale?.[2] ?? 2.4),
    },
    throwingPose: {
      rotZ: Number(thRight.rotation?.[2] ?? 170),
      transY: Number(thRight.translation?.[1] ?? -1.0),
      scaleXY: Number(thRight.scale?.[0] ?? 2.05),
      scaleZ: Number(thRight.scale?.[2] ?? 2.4),
    },
  };
}

function updateJsonDisplayPoseText(original, mutateFn) {
  let obj;
  try {
    obj = JSON.parse(original);
  } catch {
    return null;
  }
  mutateFn(obj);
  const updated = JSON.stringify(obj, null, 2) + '\n';
  return updated === original ? null : updated;
}

export function applySpearParamToText(sourceText, key, value) {
  if (typeof sourceText !== 'string') return null;

  const f = (suffix = 'F') => formatJavaFloat(value, suffix);
  const intVal = () => formatJavaInt(value);
  const signedExpr = () => {
    const n = Number(value);
    if (!Number.isFinite(n)) throw new Error('Invalid angle value');
    return n < 0 ? `- ${formatJavaFloat(Math.abs(n), 'F')}` : `+ ${formatJavaFloat(n, 'F')}`;
  };

  let updated = null;
  switch (key) {
    case 'thrownRender.scaleXY':
      updated = replaceInMethod(sourceText, 'netherspear$submit(', /poseStack\.scale\(\s*-?[\d.]+[fF]\s*,\s*-?[\d.]+[fF]\s*,\s*(-?[\d.]+[fF])\s*\)/, `poseStack.scale(${f()}, ${f()}, $1)`);
      break;
    case 'thrownRender.scaleZ':
      updated = replaceInMethod(sourceText, 'netherspear$submit(', /(poseStack\.scale\(\s*-?[\d.]+[fF]\s*,\s*-?[\d.]+[fF]\s*,\s*)-?[\d.]+[fF](\s*\))/, `$1${f()}$2`);
      break;
    case 'thrownRender.yOffset':
      updated = replaceInMethod(sourceText, 'netherspear$submit(', /(poseStack\.translate\(\s*-?[\d.]+[fF]\s*,\s*)-?[\d.]+[fF](\s*,\s*-?[\d.]+[fF]\s*\))/, `$1${f()}$2`);
      break;
    case 'thrownRender.pitchOffset':
      updated = replaceInMethod(sourceText, 'netherspear$submit(', /(Axis\.ZP\.rotationDegrees\(\s*state\.xRot\s*)[+-]\s*[\d.]+[fF](\s*\))/, `$1${signedExpr()}$2`);
      break;
    case 'thrownRender.yawOffset':
      updated = replaceInMethod(sourceText, 'netherspear$submit(', /(Axis\.YP\.rotationDegrees\(\s*state\.yRot\s*)[+-]\s*[\d.]+[fF](\s*\))/, `$1${signedExpr()}$2`);
      break;

    case 'item.chargeTicksRequired':
      updated = sourceText.replace(/(CHARGE_TICKS_REQUIRED\s*=\s*)\d+/, `$1${intVal()}`);
      break;
    case 'item.throwSpeed':
      updated = sourceText.replace(/(THROW_SPEED\s*=\s*)-?[\d.]+[fF]/, `$1${f('f')}`);
      break;
    case 'item.riptideStrength':
      updated = sourceText.replace(/(RIPTIDE_STRENGTH\s*=\s*)-?[\d.]+[fF]/, `$1${f('f')}`);
      break;
    case 'item.fireAspectSeconds':
      updated = sourceText.replace(/(FIRE_ASPECT_SECONDS\s*=\s*)-?[\d.]+[fF]/, `$1${f('f')}`);
      break;
    case 'item.meleeFlameCount':
      updated = replaceInMethod(sourceText, 'hurtEnemy(', /(ParticleTypes\.FLAME[\s\S]*?,\s*)\d+(,\s*[\d.]+,\s*[\d.]+,\s*[\d.]+,\s*[\d.]+)/, `$1${intVal()}$2`);
      break;

    case 'projectile.loyaltyLevel':
      updated = replaceInMethod(sourceText, 'netherspear$initNetherSpear(', /(ID_LOYALTY,\s*\(byte\)\s*)\d+/, `$1${intVal()}`);
      break;
    case 'projectile.lavaReturnTicks':
      updated = replaceInMethod(sourceText, 'netherspear$quickLoyaltyTick(', /(this\.tickCount\s*>\s*)\d+(\s*&&\s*this\.isInLava\(\))/, `$1${intVal()}$2`);
      break;
    case 'projectile.maxFlightTicks':
      updated = replaceInMethod(sourceText, 'netherspear$quickLoyaltyTick(', /(\|\|\s*this\.tickCount\s*>\s*)\d+/, `$1${intVal()}`);
      break;
    case 'projectile.thrownDamage':
      updated = replaceInMethod(sourceText, 'netherspear$onHitEntity(', /(float\s+damage\s*=\s*)-?[\d.]+[fF]/, `$1${f('f')}`);
      break;
    case 'projectile.burnSeconds':
      updated = replaceInMethod(sourceText, 'netherspear$onHitEntity(', /(target\.igniteForSeconds\(\s*)-?[\d.]+[fF](\s*\))/, `$1${f('f')}$2`);
      break;
    case 'projectile.impactFlameCount':
      updated = replaceInMethod(sourceText, 'netherspear$onHitEntity(', /(ParticleTypes\.FLAME[\s\S]*?,\s*)\d+(,\s*[\d.]+,\s*[\d.]+,\s*[\d.]+,\s*[\d.]+)/, `$1${intVal()}$2`);
      break;

    case 'events.fireResTicks':
      updated = sourceText.replace(/(HELD_FIRE_RES_TICKS\s*=\s*)\d+/, `$1${intVal()}`);
      break;

    case 'heldPose.rotZ':
    case 'throwingPose.rotZ':
      return updateJsonDisplayPoseText(sourceText, (obj) => {
        const n = Number(Number(value).toFixed(2));
        if (obj.display?.thirdperson_righthand?.rotation) obj.display.thirdperson_righthand.rotation[2] = n;
        if (obj.display?.thirdperson_lefthand?.rotation) obj.display.thirdperson_lefthand.rotation[2] = -n;
      });
    case 'heldPose.transY':
    case 'throwingPose.transY':
      return updateJsonDisplayPoseText(sourceText, (obj) => {
        const n = Number(Number(value).toFixed(2));
        if (obj.display?.thirdperson_righthand?.translation) obj.display.thirdperson_righthand.translation[1] = n;
        if (obj.display?.thirdperson_lefthand?.translation) obj.display.thirdperson_lefthand.translation[1] = n;
      });
    case 'heldPose.transZ':
      return updateJsonDisplayPoseText(sourceText, (obj) => {
        const n = Number(Number(value).toFixed(2));
        if (obj.display?.thirdperson_righthand?.translation) obj.display.thirdperson_righthand.translation[2] = n;
        if (obj.display?.thirdperson_lefthand?.translation) obj.display.thirdperson_lefthand.translation[2] = n;
      });
    case 'heldPose.scaleXY':
    case 'throwingPose.scaleXY':
      return updateJsonDisplayPoseText(sourceText, (obj) => {
        const n = Number(Number(value).toFixed(2));
        for (const hand of ['thirdperson_righthand', 'thirdperson_lefthand']) {
          if (obj.display?.[hand]?.scale) {
            obj.display[hand].scale[0] = n;
            obj.display[hand].scale[1] = n;
          }
        }
      });
    case 'heldPose.scaleZ':
    case 'throwingPose.scaleZ':
      return updateJsonDisplayPoseText(sourceText, (obj) => {
        const n = Number(Number(value).toFixed(2));
        for (const hand of ['thirdperson_righthand', 'thirdperson_lefthand']) {
          if (obj.display?.[hand]?.scale) obj.display[hand].scale[2] = n;
        }
      });

    default:
      throw new Error(`Unknown param key: ${key}`);
  }

  return updated && updated !== sourceText ? updated : null;
}
