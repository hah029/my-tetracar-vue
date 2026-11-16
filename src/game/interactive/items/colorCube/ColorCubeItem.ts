import * as THREE from 'three';
import { BaseItem } from '../BaseItem';

/**
 * Цветной кубик для режима «Художник».
 * Один материал на цвет — переиспользуется между всеми экземплярами.
 */
export class ColorCubeItem extends BaseItem {
  public readonly hex: string;

  private static materialCache = new Map<string, THREE.MeshStandardMaterial>();

  private static getSharedMaterial(hex: string): THREE.MeshStandardMaterial {
    const key = hex.toLowerCase();
    let material = ColorCubeItem.materialCache.get(key);
    if (material) return material;

    const color = new THREE.Color(hex);
    material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.2,
      toneMapped: false,
    });
    ColorCubeItem.materialCache.set(key, material);
    return material;
  }

  constructor(
    zPos: number,
    hex: string,
    laneIndex?: number,
    xPos?: number,
    yPos?: number,
  ) {
    super(zPos, laneIndex, xPos, yPos, null, ColorCubeItem.getSharedMaterial(hex));
    this.hex = hex;
    this.userData.isColorCube = true;
    this.userData.artistColorHex = hex;
  }
}