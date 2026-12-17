import type { ImageSource } from 'expo-image';

export const UNIVERSE_ASSETS: Record<string, ImageSource> = {
  'logo.png': require('../assets/universe/logo.png'),
  'logo_circle.png': require('../assets/universe/logo_circle.png'),
  'logo_foreground.png': require('../assets/universe/logo_foreground.png'),
  'logo_source.png': require('../assets/universe/logo_source.png'),
  'luna.png': require('../assets/universe/luna.png'),
  'resumen.png': require('../assets/universe/resumen.png'),
  'ahorro.png': require('../assets/universe/ahorro.png'),
  'analisis.png': require('../assets/universe/analisis.png'),
  'balance.png': require('../assets/universe/balance.png'),
  'cobrar.png': require('../assets/universe/cobrar.png'),
  'como-vas.png': require('../assets/universe/como-vas.png'),
  'duo.png': require('../assets/universe/duo.png'),
  'fijos.png': require('../assets/universe/fijos.png'),
  'proyeccion.png': require('../assets/universe/proyeccion.png'),
  'trofeo-3d.png': require('../assets/universe/trofeo-3d.png'),
  'agregar.png': require('../assets/universe/agregar.png'),
  'exportar.png': require('../assets/universe/exportar.png'),
  '3d-accounting.png': require('../assets/universe/3d-accounting.png'),
  '3d-bank-locker.png': require('../assets/universe/3d-bank-locker.png'),
  '3d-edc-machine.png': require('../assets/universe/3d-edc-machine.png'),
  '3d-financial-management.png': require('../assets/universe/3d-financial-management.png'),
  '3d-money-bag.png': require('../assets/universe/3d-money-bag.png'),
  '3d-money-card.png': require('../assets/universe/3d-money-card.png'),
  '3d-money-cash.png': require('../assets/universe/3d-money-cash.png'),
  '3d-money-exchange.png': require('../assets/universe/3d-money-exchange.png'),
  '3d-payment-deadline.png': require('../assets/universe/3d-payment-deadline.png'),
};

export function getUniverseAsset(assetName?: string): ImageSource {
  if (!assetName) {
    return UNIVERSE_ASSETS['resumen.png'];
  }
  return UNIVERSE_ASSETS[assetName] ?? UNIVERSE_ASSETS['resumen.png'];
}
