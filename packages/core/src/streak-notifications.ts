import type { AssistantTone } from './types';
import { WENDY_FG_NOTIFICATIONS } from './wendy-vip';

export interface StreakMotivationCopy {
  emoji: string;
  badge: string;
  headline: string;
  subtext: string;
  ctaLabel: string;
}

export interface DailyPopupSlot {
  id: string;
  hour: number;
  minute: number;
  title: string;
  body: string;
  channel: 'racha' | 'wendy';
}

export function buildStreakIncentiveCopy(params: {
  name?: string;
  streakDays: number;
  hasLoggedToday: boolean;
  tone?: AssistantTone;
  isWendyVip?: boolean;
}): StreakMotivationCopy {
  const firstName = (params.name || 'Explorador').trim().split(/\s+/)[0];
  const streak = Math.max(0, Math.floor(params.streakDays || 0));
  const tone = params.tone || 'pana';

  if (streak === 0) {
    if (tone === 'sargento') {
      return {
        emoji: '🎯',
        badge: 'Día 0 · A arrancar',
        headline: '0 días seguidos',
        subtext: `${firstName}, hoy empieza tu disciplina: registra tu primer ingreso o gasto en 5 segundos.`,
        ctaLabel: 'Iniciar racha hoy',
      };
    }
    if (tone === 'carino') {
      return {
        emoji: '🌱',
        badge: 'Tu nuevo comienzo',
        headline: '0 días seguidos',
        subtext: `Hola ${firstName} ✨, anota tu primer movimiento hoy y empieza a cuidar tu dinero con calma.`,
        ctaLabel: 'Registrar mi primer movimiento',
      };
    }
    return {
      emoji: '🚀',
      badge: 'Empieza hoy',
      headline: '0 días seguidos',
      subtext: `¡Arranca hoy, ${firstName}! Registra un gasto o ingreso al toque para encender tu racha.`,
      ctaLabel: 'Encender racha',
    };
  }

  if (!params.hasLoggedToday) {
    if (tone === 'sargento') {
      return {
        emoji: '⚠️',
        badge: '¡No pierdas tu racha!',
        headline: `${streak} ${streak === 1 ? 'día seguido' : 'días seguidos'}`,
        subtext: `Ojo ${firstName}: todavía no registras hoy. Anota tus ingresos o egresos antes de medianoche.`,
        ctaLabel: 'Salvar mi racha',
      };
    }
    if (tone === 'carino') {
      return {
        emoji: '⏳',
        badge: 'Pendiente hoy',
        headline: `${streak} ${streak === 1 ? 'día seguido' : 'días seguidos'}`,
        subtext: `${firstName} 💖, llevas ${streak} ${streak === 1 ? 'día' : 'días'} súper constante. ¿Cuadramos tus gastos de hoy?`,
        ctaLabel: 'Registrar hoy',
      };
    }
    return {
      emoji: '🔥',
      badge: 'Mantén tu racha',
      headline: `${streak} ${streak === 1 ? 'día seguido' : 'días seguidos'}`,
      subtext: `¡No cortes la racha, ${firstName}! Te falta registrar un movimiento hoy para sumar el día ${streak + 1}.`,
      ctaLabel: 'Anotar ahora',
    };
  }

  if (streak >= 14) {
    return {
      emoji: '👑',
      badge: 'Leyenda financiera',
      headline: `${streak} días seguidos`,
      subtext: `¡Imparable, ${firstName}! ${streak} días controlando tus ingresos y egresos como profesional.`,
      ctaLabel: 'Ver progreso',
    };
  }

  if (streak >= 7) {
    return {
      emoji: '🏆',
      badge: 'Semana invicta',
      headline: `${streak} días seguidos`,
      subtext: `¡Brutal, ${firstName}! Más de una semana al día. Tu bolsillo ya nota la diferencia.`,
      ctaLabel: 'Seguir sumando',
    };
  }

  return {
    emoji: '🔥',
    badge: 'Racha activa',
    headline: `${streak} ${streak === 1 ? 'día seguido' : 'días seguidos'}`,
    subtext:
      tone === 'sargento'
        ? `Bien hecho, ${firstName}. Día cumplido. Mañana seguimos firmes.`
        : tone === 'carino'
        ? `¡Hoy ya está, ${firstName} ✨! Qué orgullo ver tus cuentas ordenadas.`
        : `Hoy ya está, ${firstName}. Vas excelente: sigue anotando cada ingreso y egreso.`,
    ctaLabel: 'Sumar otro movimiento',
  };
}

export function buildDailyPopupSchedule(params: {
  name?: string;
  streakDays: number;
  tone?: AssistantTone;
  isWendyVip?: boolean;
}): DailyPopupSlot[] {
  const firstName = (params.name || 'Explorador').trim().split(/\s+/)[0];
  const streak = Math.max(0, Math.floor(params.streakDays || 0));
  const tone = params.tone || 'pana';

  if (params.isWendyVip) {
    const morningFg = WENDY_FG_NOTIFICATIONS[0];
    const afternoonFg = WENDY_FG_NOTIFICATIONS[2];
    const nightFg = WENDY_FG_NOTIFICATIONS[4];
    return [
      {
        id: 'wendy-morning',
        hour: 9,
        minute: 0,
        title: morningFg.title,
        body: morningFg.message,
        channel: 'wendy',
      },
      {
        id: 'wendy-afternoon',
        hour: 14,
        minute: 30,
        title: afternoonFg.title,
        body: afternoonFg.message,
        channel: 'wendy',
      },
      {
        id: 'wendy-night',
        hour: 20,
        minute: 30,
        title: streak > 0 ? `🔥 Racha de ${streak} días · ${nightFg.title}` : nightFg.title,
        body: nightFg.message,
        channel: 'wendy',
      },
    ];
  }

  const morningBody =
    tone === 'sargento'
      ? `${firstName}, empieza el día con control: anota cualquier ingreso o gasto desde el primer sol.`
      : tone === 'carino'
      ? `¡Buenos días, ${firstName} ✨! Que hoy sea un gran día para tus metas. Cuen-tita te acompaña.`
      : `¡Buen día, ${firstName}! Arranca con el pie derecho: anota tus ingresos y egresos al toque.`;

  const afternoonBody =
    tone === 'sargento'
      ? `Reporte de media tarde, ${firstName}: ¿ya registraste tu almuerzo, pasajes o cobros de hoy?`
      : tone === 'carino'
      ? `Hola ${firstName} 🌸, pausa rápida de 5 segundos para anotar tus gastos o ingresos de la mañana.`
      : `Hey ${firstName} 👋, no dejes que se te olviden los gastos chicos de hoy. Regístralos en 2 toques.`;

  const nightTitle =
    streak > 0
      ? `🔥 Cuida tu racha de ${streak} ${streak === 1 ? 'día' : 'días'} · Cuen-tita`
      : `✨ Enciende tu racha hoy · Cuen-tita`;

  const nightBody =
    streak > 0
      ? `Hola ${firstName}, cierra tu día cuadrando tus ingresos y egresos en 5 segundos para llegar al día ${streak + 1} 🔥`
      : `Hola ${firstName}, da el primer paso hoy: anota un gasto o ingreso y empieza tu racha financiera 🚀`;

  return [
    {
      id: 'daily-morning',
      hour: 9,
      minute: 0,
      title: `☀️ Buenos días, ${firstName} · Cuen-tita`,
      body: morningBody,
      channel: 'racha',
    },
    {
      id: 'daily-afternoon',
      hour: 14,
      minute: 30,
      title: `📊 Control de gastos e ingresos`,
      body: afternoonBody,
      channel: 'racha',
    },
    {
      id: 'daily-night',
      hour: 20,
      minute: 30,
      title: nightTitle,
      body: nightBody,
      channel: 'racha',
    },
  ];
}
