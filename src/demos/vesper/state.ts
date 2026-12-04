/**
 * What the Vesper demo tells the scene, every frame: is Vesper speaking, is
 * it listening, is the Guardian holding something. The demo's DOM writes it;
 * the scene eases the orb towards it.
 */
export const vesperLive = { speaking: false, listening: false, guardian: false };

export function resetVesperLive(): void {
  vesperLive.speaking = vesperLive.listening = vesperLive.guardian = false;
}
