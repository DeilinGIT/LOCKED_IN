/* ==========================================================================
   LOCKED IN — Modular ES6+ Application Engine
   100% Offline-First PWA · LocalStorage Persistence · Live Schedule Tracker
   ========================================================================== */

(() => {
  'use strict';

  /* ========================================================================
     1. CONSTANTS & DEFAULT SCHEDULE TEMPLATES
     ======================================================================== */
  const STORAGE_KEY = 'locked_in_state_v1';
  const STREAK_THRESHOLD = 80;
  const POMO_DURATION_SEC = 15 * 60; // 15 minutes
  const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // r=88 in SVG

  const DAY_NAMES = [
    'Domingo',
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado'
  ];

  const DAY_SHORT = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
  const DAY_INITIAL = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  const MONTH_SHORT = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const MONTH_NAMES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const EVENT_TYPE_META = {
    reminder: { label: 'Recordatorio', badgeClass: 'badge-emerald', dotClass: '' },
    exam: { label: 'Examen / U', badgeClass: 'badge-amber', dotClass: 'alert' },
    deadline: { label: 'Entrega', badgeClass: 'badge-amber', dotClass: 'alert' },
    work: { label: 'Trabajo', badgeClass: 'badge-muted', dotClass: 'info' },
    personal: { label: 'Personal', badgeClass: 'badge-muted', dotClass: 'info' }
  };

  // Display order for Weekly Map: Mon -> Sun
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

  const CATEGORY_META = {
    routine: { label: 'Rutina', className: 'cat-routine' },
    deepwork: { label: 'Deep Work', className: 'cat-deepwork' },
    gym: { label: 'Gym', className: 'cat-gym' },
    work: { label: 'Trabajo', className: 'cat-work' },
    uni: { label: 'Universidad', className: 'cat-uni' },
    tech: { label: 'Electricidad', className: 'cat-tech' },
    personal: { label: 'Reset / Personal', className: 'cat-personal' }
  };

  function createWeekdayBase(dayPrefix) {
    return [
      {
        id: `${dayPrefix}-start`,
        start: '08:00',
        end: '08:30',
        title: 'Arranque sin fricción',
        desc: 'Agua, cero redes sociales, activar enfoque.',
        category: 'routine'
      },
      {
        id: `${dayPrefix}-deepwork`,
        start: '08:30',
        end: '10:30',
        title: 'Deep Work (Bloque de oro)',
        desc: 'Código, proyectos y tareas pesadas sin distracciones.',
        category: 'deepwork'
      },
      {
        id: `${dayPrefix}-gym`,
        start: '10:30',
        end: '12:00',
        title: 'Entrenamiento (Gym / Pesas)',
        desc: 'Fuerza, hipertrofia y energía física.',
        category: 'gym'
      },
      {
        id: `${dayPrefix}-lunch`,
        start: '12:00',
        end: '13:30',
        title: 'Almuerzo proteico + preparación',
        desc: 'Comida alta en proteína y logística del resto del día.',
        category: 'routine'
      },
      {
        id: `${dayPrefix}-work`,
        start: '15:00',
        end: '22:00',
        title: 'Turno Laboral',
        desc: 'Jornada laboral de Lunes a Viernes.',
        category: 'work'
      },
      {
        id: `${dayPrefix}-close`,
        start: '22:30',
        end: '23:30',
        title: 'Cierre y desconexión',
        desc: 'Cena ligera, preparar ropa/mochila y apagar pantallas.',
        category: 'routine'
      }
    ];
  }

  function buildDefaultSchedules() {
    return {
      // Lunes
      1: [
        ...createWeekdayBase('mon'),
        {
          id: 'mon-uni',
          start: '19:00',
          end: '21:00',
          title: 'Clase Universidad',
          desc: 'Sesión universitaria durante el turno laboral.',
          category: 'uni'
        }
      ],
      // Martes
      2: [
        ...createWeekdayBase('tue'),
        {
          id: 'tue-uni',
          start: '16:00',
          end: '18:00',
          title: 'Clase Universidad',
          desc: 'Sesión universitaria durante el turno laboral.',
          category: 'uni'
        }
      ],
      // Miércoles (DÍA DE CHOQUE)
      3: [
        ...createWeekdayBase('wed'),
        {
          id: 'wed-tech',
          start: '18:00',
          end: '20:00',
          title: 'Curso de Electricidad',
          desc: 'Choque con Universidad — selecciona tu prioridad del día.',
          category: 'tech',
          clashKey: 'electricidad'
        },
        {
          id: 'wed-uni',
          start: '19:00',
          end: '21:00',
          title: 'Clase Universidad',
          desc: 'Choque con Electricidad — selecciona tu prioridad del día.',
          category: 'uni',
          clashKey: 'universidad'
        }
      ],
      // Jueves (Libre de Universidad)
      4: [
        ...createWeekdayBase('thu'),
        {
          id: 'thu-tech',
          start: '18:00',
          end: '20:00',
          title: 'Curso de Electricidad',
          desc: 'Libre de Universidad · Sesión técnica durante turno.',
          category: 'tech'
        }
      ],
      // Viernes (Cruce Universidad + Trabajo)
      5: [
        ...createWeekdayBase('fri'),
        {
          id: 'fri-uni',
          start: '13:00',
          end: '18:00',
          title: 'Clase Universidad',
          desc: 'Se cruza con entrada laboral 3:00 PM · Llevar meal-prep/snacks.',
          category: 'uni'
        }
      ],
      // Sábado
      6: [
        {
          id: 'sat-start',
          start: '08:30',
          end: '09:00',
          title: 'Arranque sin fricción',
          desc: 'Agua, foco limpio y cero redes sociales.',
          category: 'routine'
        },
        {
          id: 'sat-morning',
          start: '09:00',
          end: '12:30',
          title: 'Mañana Libre: Orden, Negocio y Proyectos',
          desc: 'Sin clases · Espacio estratégico para avanzar proyectos personales.',
          category: 'deepwork'
        },
        {
          id: 'sat-lunch',
          start: '12:30',
          end: '13:30',
          title: 'Almuerzo proteico + preparación',
          desc: 'Recargar energía y alistar entrada al turno.',
          category: 'routine'
        },
        {
          id: 'sat-work',
          start: '14:00',
          end: '21:00',
          title: 'Turno Laboral',
          desc: 'Jornada de sábado.',
          category: 'work'
        },
        {
          id: 'sat-close',
          start: '21:30',
          end: '22:30',
          title: 'Cierre y descanso',
          desc: 'Cena ligera y preparación para el domingo.',
          category: 'routine'
        }
      ],
      // Domingo (Modo Trabajo)
      0: [
        {
          id: 'sun-uni',
          start: '08:00',
          end: '12:00',
          title: 'Clase Universidad',
          desc: 'Bloque académico matutino de domingo.',
          category: 'uni'
        },
        {
          id: 'sun-lunch',
          start: '12:00',
          end: '13:30',
          title: 'Almuerzo + recarga rápida',
          desc: 'Comida proteica antes del turno de tarde.',
          category: 'routine'
        },
        {
          id: 'sun-work',
          start: '14:00',
          end: '21:00',
          title: 'Turno Laboral (Domingo de Trabajo)',
          desc: 'Rotación activa: domingo laboral.',
          category: 'work'
        },
        {
          id: 'sun-work-close',
          start: '21:30',
          end: '22:30',
          title: 'Cierre y preparación semanal',
          desc: 'Alistar ropa, mochila y descanso temprano.',
          category: 'routine'
        }
      ],
      // Domingo (Modo Libre)
      sundayFree: [
        {
          id: 'sunf-uni',
          start: '08:00',
          end: '12:00',
          title: 'Clase Universidad',
          desc: 'Bloque académico matutino de domingo.',
          category: 'uni'
        },
        {
          id: 'sunf-lunch',
          start: '12:00',
          end: '13:30',
          title: 'Almuerzo tranquilo',
          desc: 'Recuperación sin prisa.',
          category: 'routine'
        },
        {
          id: 'sunf-reset',
          start: '14:00',
          end: '16:30',
          title: 'Reset Semanal',
          desc: 'Orden, meal-prep, limpieza y planificación de la semana.',
          category: 'personal'
        },
        {
          id: 'sunf-close',
          start: '20:30',
          end: '21:30',
          title: 'Cierre y mentalidad de semana',
          desc: 'Preparar mochila, ropa y sueño reparador.',
          category: 'routine'
        }
      ]
    };
  }

  /* ========================================================================
     2. DATE, TIME & HELPER UTILITIES
     ======================================================================== */
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toDateKey(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function getTodayDate() {
    return new Date();
  }

  function getTodayKey() {
    return toDateKey(getTodayDate());
  }

  function addDays(date, offset) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + offset);
    return d;
  }

  function timeToMinutes(hhmm) {
    const [h, m] = String(hhmm).split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  function formatTime12(hhmm) {
    if (!hhmm || !String(hhmm).includes(':')) return String(hhmm || '');
    const [rawH, rawM] = String(hhmm).split(':').map(Number);
    const period = rawH >= 12 ? 'PM' : 'AM';
    const hour12 = rawH % 12 === 0 ? 12 : rawH % 12;
    return `${hour12}:${pad2(rawM || 0)} ${period}`;
  }

  function formatRange12(start, end) {
    return `${formatTime12(start)} – ${formatTime12(end)}`;
  }

  function formatClock12(date) {
    const rawH = date.getHours();
    const period = rawH >= 12 ? 'PM' : 'AM';
    const hour12 = rawH % 12 === 0 ? 12 : rawH % 12;
    return `${hour12}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())} ${period}`;
  }

  function formatCountdown(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
  }

  function formatMinSec(totalSeconds) {
    const safe = Math.max(0, Math.ceil(totalSeconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${pad2(mins)}:${pad2(secs)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /* ========================================================================
     3. STORAGE MANAGER (localStorage Persistence & Auto-Rotation)
     ======================================================================== */
  const StorageManager = {
    createInitialState() {
      return {
        version: 1,
        schedules: buildDefaultSchedules(),
        sundayMode: 'free', // 'work' | 'free'
        braids: {
          currentWeek: 1, // 1, 2, or 3
          lastDoneDate: null,
          lastAutoSunday: null
        },
        logs: {},
        events: [],
        bestStreak: 0,
        updatedAt: 0
      };
    },

    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          const init = this.createInitialState();
          this.save(init, { skipCloudSync: true });
          return init;
        }
        const parsed = JSON.parse(raw);
        const defaults = this.createInitialState();
        const merged = {
          ...defaults,
          ...parsed,
          schedules: {
            ...defaults.schedules,
            ...(parsed.schedules || {})
          },
          braids: {
            ...defaults.braids,
            ...(parsed.braids || {})
          },
          logs: parsed.logs || {},
          events: Array.isArray(parsed.events) ? parsed.events : [],
          updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0
        };
        this.autoAdvanceBraidsIfNewSunday(merged);
        return merged;
      } catch (err) {
        console.error('Error cargando estado local:', err);
        return this.createInitialState();
      }
    },

    save(state, options = {}) {
      try {
        if (!options.skipTimestamp) {
          state.updatedAt = Date.now();
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        if (!options.skipCloudSync && typeof App !== 'undefined' && App.scheduleCloudPush) {
          App.scheduleCloudPush();
        }
      } catch (err) {
        console.error('Error guardando estado en localStorage:', err);
      }
    },

    // Automatically ticks the 3-week braids cycle once per new Sunday
    autoAdvanceBraidsIfNewSunday(state) {
      const now = getTodayDate();
      if (now.getDay() !== 0) return;
      const todayKey = toDateKey(now);
      if (state.braids.lastAutoSunday && state.braids.lastAutoSunday !== todayKey) {
        const prev = new Date(`${state.braids.lastAutoSunday}T00:00:00`);
        const diffDays = Math.round((now - prev) / (1000 * 60 * 60 * 24));
        const weeksPassed = Math.floor(diffDays / 7);
        if (weeksPassed > 0) {
          state.braids.currentWeek = ((state.braids.currentWeek - 1 + weeksPassed) % 3) + 1;
          state.braids.lastAutoSunday = todayKey;
          this.save(state);
        }
      } else if (!state.braids.lastAutoSunday) {
        state.braids.lastAutoSunday = todayKey;
        this.save(state);
      }
    }
  };

  /* ========================================================================
     4. SCHEDULE & STREAK ENGINE
     ======================================================================== */
  const ScheduleEngine = {
    getScheduleKeyForDay(dayOfWeek, sundayMode) {
      if (dayOfWeek === 0 && sundayMode === 'free') return 'sundayFree';
      return dayOfWeek;
    },

    getBlocksForDay(state, dayOfWeek) {
      const key = this.getScheduleKeyForDay(dayOfWeek, state.sundayMode);
      const base = deepClone(state.schedules[key] || []);

      // On Sunday Free + Braids Week 3, automatically inject Braids Maintenance block if not already present
      if (
        dayOfWeek === 0 &&
        state.sundayMode === 'free' &&
        state.braids.currentWeek === 3 &&
        !base.some((b) => b.id === 'sunf-braids-auto')
      ) {
        base.push({
          id: 'sunf-braids-auto',
          start: '16:30',
          end: '19:00',
          title: 'Mantenimiento de Trenzas (Semana 3/3)',
          desc: 'Ciclo de 3 semanas cumplido · Al terminar, reinicia el contador.',
          category: 'personal',
          isAutoBraids: true
        });
      }

      // Sort chronologically by start, then end
      base.sort((a, b) => {
        const diff = timeToMinutes(a.start) - timeToMinutes(b.start);
        return diff !== 0 ? diff : timeToMinutes(a.end) - timeToMinutes(b.end);
      });

      // Dynamically detect time overlaps
      for (let i = 0; i < base.length; i++) {
        base[i].hasOverlap = false;
        base[i].overlapsWith = [];
      }
      for (let i = 0; i < base.length; i++) {
        const aStart = timeToMinutes(base[i].start);
        const aEnd = timeToMinutes(base[i].end);
        for (let j = i + 1; j < base.length; j++) {
          const bStart = timeToMinutes(base[j].start);
          const bEnd = timeToMinutes(base[j].end);
          if (aStart < bEnd && bStart < aEnd) {
            base[i].hasOverlap = true;
            base[j].hasOverlap = true;
            base[i].overlapsWith.push(base[j].title);
            base[j].overlapsWith.push(base[i].title);
          }
        }
      }

      return base;
    },

    getOrCreateLog(state, dateKey) {
      if (!state.logs[dateKey]) {
        state.logs[dateKey] = {
          completedIds: [],
          rule15Done: false,
          wedPriority: null,
          wedNotesRequested: false,
          friMealPrepPacked: false,
          snapshotPct: 0,
          snapshotDone: 0,
          snapshotTotal: 0
        };
      }
      return state.logs[dateKey];
    },

    isBlockOmitted(block, dayOfWeek, log) {
      if (dayOfWeek !== 3 || !block.clashKey || !log?.wedPriority) return false;
      return block.clashKey !== log.wedPriority;
    },

    isBlockPrioritized(block, dayOfWeek, log) {
      if (dayOfWeek !== 3 || !block.clashKey || !log?.wedPriority) return false;
      return block.clashKey === log.wedPriority;
    },

    computeDayProgress(state, dateKey, dayOfWeek) {
      const blocks = this.getBlocksForDay(state, dayOfWeek);
      const log = state.logs[dateKey] || { completedIds: [], rule15Done: false, wedPriority: null };
      const countable = blocks.filter((b) => !this.isBlockOmitted(b, dayOfWeek, log));
      const total = countable.length;
      const done = countable.filter((b) => log.completedIds.includes(b.id)).length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      const qualified = pct >= STREAK_THRESHOLD || Boolean(log.rule15Done);
      return { total, done, pct, qualified, rule15Done: Boolean(log.rule15Done) };
    },

    syncTodaySnapshot(state) {
      const now = getTodayDate();
      const todayKey = toDateKey(now);
      const log = this.getOrCreateLog(state, todayKey);
      const stats = this.computeDayProgress(state, todayKey, now.getDay());
      log.snapshotPct = stats.pct;
      log.snapshotDone = stats.done;
      log.snapshotTotal = stats.total;
      return stats;
    },

    getHistoricalDayStatus(state, dateObj) {
      const key = toDateKey(dateObj);
      const todayKey = getTodayKey();
      if (key === todayKey) {
        return this.computeDayProgress(state, key, dateObj.getDay());
      }
      const log = state.logs[key];
      if (!log) {
        return { total: 0, done: 0, pct: 0, qualified: false, rule15Done: false };
      }
      const pct = typeof log.snapshotPct === 'number' ? log.snapshotPct : 0;
      const qualified = pct >= STREAK_THRESHOLD || Boolean(log.rule15Done);
      return {
        total: log.snapshotTotal || 0,
        done: log.snapshotDone || 0,
        pct,
        qualified,
        rule15Done: Boolean(log.rule15Done)
      };
    },

    computeStreakStats(state) {
      const today = getTodayDate();
      const todayStatus = this.getHistoricalDayStatus(state, today);

      let streak = 0;
      let startOffset = todayStatus.qualified ? 0 : 1;

      for (let i = startOffset; i < 365; i++) {
        const d = addDays(today, -i);
        const st = this.getHistoricalDayStatus(state, d);
        if (st.qualified) {
          streak += 1;
        } else {
          break;
        }
      }

      if (streak > (state.bestStreak || 0)) {
        state.bestStreak = streak;
        StorageManager.save(state);
      }

      // Build last 7 days (oldest -> today)
      const last7 = [];
      let sumPct = 0;
      for (let offset = -6; offset <= 0; offset++) {
        const d = addDays(today, offset);
        const st = this.getHistoricalDayStatus(state, d);
        sumPct += st.pct;
        last7.push({
          date: d,
          key: toDateKey(d),
          dayInitial: DAY_INITIAL[d.getDay()],
          dayShort: DAY_SHORT[d.getDay()],
          dateLabel: `${pad2(d.getDate())} ${MONTH_SHORT[d.getMonth()]}`,
          isToday: offset === 0,
          ...st
        });
      }

      const totalRescues = Object.values(state.logs).filter((l) => l && l.rule15Done).length;

      return {
        currentStreak: streak,
        bestStreak: Math.max(state.bestStreak || 0, streak),
        todaySecured: todayStatus.qualified,
        todayStatus,
        last7,
        avg7d: Math.round(sumPct / 7),
        totalRescues
      };
    },

    getLiveStatus(blocks, now, dayOfWeek, log) {
      const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
      const visibleBlocks = blocks.filter((b) => !this.isBlockOmitted(b, dayOfWeek, log));

      const activeBlocks = visibleBlocks.filter((b) => {
        const s = timeToMinutes(b.start) * 60;
        const e = timeToMinutes(b.end) * 60;
        return nowSec >= s && nowSec < e;
      });

      // Prefer non-work focused block (e.g. Uni/Tech) as primary display if overlapping with Work
      activeBlocks.sort((a, b) => {
        const prio = (cat) => (cat === 'uni' || cat === 'tech' || cat === 'deepwork' ? 0 : 1);
        const pDiff = prio(a.category) - prio(b.category);
        if (pDiff !== 0) return pDiff;
        return timeToMinutes(a.end) - timeToMinutes(b.end);
      });

      const nextBlock =
        visibleBlocks.find((b) => timeToMinutes(b.start) * 60 > nowSec) || null;

      const primaryActive = activeBlocks[0] || null;
      const secondaryActive = activeBlocks.slice(1);

      let activeProgressPct = 0;
      let activeRemainingSec = 0;
      if (primaryActive) {
        const s = timeToMinutes(primaryActive.start) * 60;
        const e = timeToMinutes(primaryActive.end) * 60;
        activeRemainingSec = Math.max(0, e - nowSec);
        activeProgressPct = Math.min(100, Math.max(0, ((nowSec - s) / Math.max(1, e - s)) * 100));
      }

      const nextCountdownSec = nextBlock
        ? Math.max(0, timeToMinutes(nextBlock.start) * 60 - nowSec)
        : 0;

      return {
        activeBlocks,
        primaryActive,
        secondaryActive,
        activeProgressPct,
        activeRemainingSec,
        nextBlock,
        nextCountdownSec,
        allDoneForDay: !primaryActive && !nextBlock && visibleBlocks.length > 0
      };
    }
  };

  /* ========================================================================
     5. AUDIO SYNTH (Zero-asset Offline Chime)
     ======================================================================== */
  function playChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + idx * 0.13;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } catch {
      // Audio playback blocked or unavailable
    }
  }

  /* ========================================================================
     6. POMODORO 15-MIN RULE CONTROLLER
     ======================================================================== */
  const PomodoroController = {
    remainingSec: POMO_DURATION_SEC,
    running: false,
    endTimestamp: null,
    intervalId: null,

    init() {
      const fg = document.getElementById('pomo-ring-fg');
      fg.style.strokeDasharray = String(RING_CIRCUMFERENCE);
      this.render();
    },

    start() {
      if (this.running) return;
      if (this.remainingSec <= 0) this.remainingSec = POMO_DURATION_SEC;
      this.running = true;
      this.endTimestamp = Date.now() + this.remainingSec * 1000;
      this.intervalId = setInterval(() => this.tick(), 250);
      this.render();
    },

    pause() {
      if (!this.running) return;
      this.remainingSec = Math.max(0, (this.endTimestamp - Date.now()) / 1000);
      this.running = false;
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.render();
    },

    toggle() {
      if (this.running) this.pause();
      else this.start();
    },

    reset() {
      this.pause();
      this.remainingSec = POMO_DURATION_SEC;
      this.render();
    },

    tick() {
      if (!this.running) return;
      const left = (this.endTimestamp - Date.now()) / 1000;
      if (left <= 0) {
        this.remainingSec = 0;
        this.pause();
        this.completeSession();
        return;
      }
      this.remainingSec = left;
      this.render();
    },

    completeSession() {
      this.pause();
      this.remainingSec = 0;
      this.render();
      playChime();
      if (navigator.vibrate) {
        try { navigator.vibrate([120, 60, 200]); } catch {}
      }
      App.markRule15Completed();
    },

    render() {
      const display = document.getElementById('pomo-display');
      const stateLabel = document.getElementById('pomo-state-label');
      const toggleBtn = document.getElementById('btn-pomo-toggle');
      const fg = document.getElementById('pomo-ring-fg');

      display.textContent = formatMinSec(this.remainingSec);

      const elapsedRatio = 1 - this.remainingSec / POMO_DURATION_SEC;
      const offset = RING_CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, elapsedRatio)));
      fg.style.strokeDashoffset = String(offset);

      if (this.remainingSec <= 0) {
        stateLabel.textContent = '¡RACHA ASEGURADA!';
        toggleBtn.textContent = 'Reiniciar 15:00';
      } else if (this.running) {
        stateLabel.textContent = 'MODO LOCKED IN ACTIVO';
        toggleBtn.textContent = 'Pausar';
      } else if (this.remainingSec < POMO_DURATION_SEC) {
        stateLabel.textContent = 'EN PAUSA';
        toggleBtn.textContent = 'Reanudar';
      } else {
        stateLabel.textContent = 'LISTO PARA ARRANCAR';
        toggleBtn.textContent = 'Iniciar 15:00';
      }
    }
  };

  /* ========================================================================
     7. MAIN APPLICATION CONTROLLER & UI RENDERER
     ======================================================================== */
  const App = {
    state: null,
    activeView: 'today',
    selectedWeekDay: getTodayDate().getDay(),
    calendarYear: getTodayDate().getFullYear(),
    calendarMonth: getTodayDate().getMonth(),
    selectedCalendarDate: getTodayKey(),
    lastRenderedDateKey: getTodayKey(),
    deferredInstallPrompt: null,
    confirmCallback: null,
    currentUser: null,
    authMode: 'login', // 'login' | 'signup' | 'forgot' | 'recovery' | 'invite'
    pendingInviteToken: null,
    identityAvailable: true,
    syncState: 'local', // 'local' | 'syncing' | 'synced' | 'offline' | 'error'
    lastSyncAt: null,
    cloudPushTimer: null,
    pendingCloudPush: false,

    init() {
      this.state = StorageManager.load();
      ScheduleEngine.syncTodaySnapshot(this.state);
      StorageManager.save(this.state, { skipCloudSync: true, skipTimestamp: true });

      PomodoroController.init();
      this.bindEvents();
      this.bindAuthEvents();
      this.registerServiceWorker();
      this.setupPWAInstall();
      this.updateConnectionStatus();

      this.renderAll();
      this.updateLiveClockAndHero();
      setInterval(() => this.onSecondTick(), 1000);

      this.initAuthAndSync();
    },

    /* ---------------- Netlify Identity Auth & Cloud Sync ---------------- */
    async initAuthAndSync() {
      const auth = window.LockedInAuth;
      if (!auth) {
        this.identityAvailable = false;
        this.syncState = 'local';
        this.renderAccountUI();
        return;
      }

      auth.onAuthChange((event, user) => {
        if (event === auth.AUTH_EVENTS.LOGOUT) {
          this.currentUser = null;
          this.syncState = 'local';
          this.renderAccountUI();
          this.showAuthScreen('login');
        } else if (event === auth.AUTH_EVENTS.RECOVERY && user) {
          this.currentUser = user;
          this.showAuthScreen('recovery');
        } else if (user) {
          this.currentUser = user;
          this.hideAuthScreen();
          this.renderAccountUI();
        }
      });

      const result = await auth.init();
      this.identityAvailable = result.identityAvailable;

      // Render dynamic OAuth providers & signup preference from Identity settings
      this.applyIdentitySettings(result.settings);

      if (result.callbackResult?.type === 'invite' && result.callbackResult.token) {
        this.pendingInviteToken = result.callbackResult.token;
        this.showAuthScreen('invite');
        return;
      }

      if (result.callbackResult?.type === 'recovery') {
        this.currentUser = result.user;
        this.showAuthScreen('recovery');
        return;
      }

      if (result.user) {
        this.currentUser = result.user;
        this.hideAuthScreen();
        this.renderAccountUI();
        if (result.callbackResult?.type === 'confirmation') {
          this.showToast('✓ Cuenta confirmada e iniciada.');
        } else if (result.callbackResult?.type === 'oauth') {
          this.showToast('✓ Sesión iniciada.');
        }
        await this.syncWithCloud();
      } else {
        this.currentUser = null;
        this.syncState = 'local';
        this.renderAccountUI();
        this.showAuthScreen('login', result.error);
      }
    },

    applyIdentitySettings(settings) {
      const setupNotice = document.getElementById('auth-setup-notice');
      const localFallback = document.getElementById('auth-local-fallback');
      const signupTab = document.getElementById('auth-tab-signup');
      const oauthWrap = document.getElementById('auth-oauth-wrap');
      const oauthBtns = document.getElementById('auth-oauth-buttons');

      if (!this.identityAvailable) {
        setupNotice.classList.remove('hidden');
        localFallback.classList.remove('hidden');
        const isLocalhost = ['localhost', '127.0.0.1'].includes(location.hostname);
        document.getElementById('auth-setup-text').innerHTML = isLocalhost
          ? 'Netlify Identity funciona en el sitio desplegado en Netlify (no en <code>localhost</code>). Puedes entrar en modo local para pruebas.'
          : 'Activa <b>Netlify Identity</b> en tu panel de Netlify (<code>app.netlify.com → Identity → Enable Identity</code>) y recarga la app.';
      } else {
        setupNotice.classList.add('hidden');
        localFallback.classList.add('hidden');
      }

      if (settings?.disableSignup) {
        signupTab.classList.add('hidden');
      } else {
        signupTab.classList.remove('hidden');
      }

      const providerLabels = {
        google: 'Google',
        github: 'GitHub',
        gitlab: 'GitLab',
        bitbucket: 'Bitbucket',
        facebook: 'Facebook'
      };

      const enabledProviders = Object.entries(settings?.providers || {})
        .filter(([key, enabled]) => enabled && key !== 'email' && providerLabels[key])
        .map(([key]) => key);

      if (enabledProviders.length > 0) {
        oauthWrap.classList.remove('hidden');
        oauthBtns.innerHTML = enabledProviders
          .map(
            (p) =>
              `<button type="button" class="btn btn-secondary full-width" data-oauth-provider="${p}">Continuar con ${providerLabels[p]}</button>`
          )
          .join('');
        oauthBtns.querySelectorAll('[data-oauth-provider]').forEach((btn) => {
          btn.addEventListener('click', () => {
            window.LockedInAuth?.oauthLogin(btn.dataset.oauthProvider);
          });
        });
      } else {
        oauthWrap.classList.add('hidden');
        oauthBtns.innerHTML = '';
      }
    },

    bindAuthEvents() {
      document.querySelectorAll('[data-auth-mode]').forEach((btn) => {
        btn.addEventListener('click', () => this.setAuthMode(btn.dataset.authMode));
      });

      document.getElementById('btn-auth-forgot').addEventListener('click', () => this.setAuthMode('forgot'));
      document.getElementById('btn-auth-back-login').addEventListener('click', () => this.setAuthMode('login'));
      document.getElementById('auth-form').addEventListener('submit', (e) => this.handleAuthSubmit(e));

      document.getElementById('btn-continue-local').addEventListener('click', () => {
        this.hideAuthScreen();
        this.syncState = 'local';
        this.renderAccountUI();
        this.showToast('Usando modo local (sin sincronización en la nube).', 'amber');
      });

      document.getElementById('btn-account-login').addEventListener('click', () => {
        this.showAuthScreen('login');
      });

      document.getElementById('btn-account-sync').addEventListener('click', () => {
        this.syncWithCloud(true);
      });

      document.getElementById('btn-account-logout').addEventListener('click', () => {
        this.openConfirm(
          'Cerrar sesión',
          'Tus datos están sincronizados en tu cuenta. ¿Cerrar sesión en este dispositivo?',
          async () => {
            await window.LockedInAuth?.logout();
            this.currentUser = null;
            this.syncState = 'local';
            this.renderAccountUI();
            this.showAuthScreen('login');
            this.showToast('Sesión cerrada.');
          }
        );
      });
    },

    showAuthScreen(mode = 'login', initialError = null) {
      this.setAuthMode(mode);
      const errEl = document.getElementById('auth-error');
      if (initialError) {
        errEl.textContent = initialError;
        errEl.classList.remove('hidden');
      }
      document.getElementById('auth-screen').classList.remove('hidden');
    },

    hideAuthScreen() {
      document.getElementById('auth-screen').classList.add('hidden');
    },

    setAuthMode(mode) {
      this.authMode = mode;
      const tabs = document.getElementById('auth-mode-tabs');
      const nameGroup = document.getElementById('auth-name-group');
      const emailGroup = document.getElementById('auth-email-group');
      const passGroup = document.getElementById('auth-password-group');
      const passLabel = document.getElementById('auth-password-label');
      const passInput = document.getElementById('auth-password');
      const emailInput = document.getElementById('auth-email');
      const submitBtn = document.getElementById('auth-submit-btn');
      const forgotBtn = document.getElementById('btn-auth-forgot');
      const backBtn = document.getElementById('btn-auth-back-login');
      const errEl = document.getElementById('auth-error');
      const okEl = document.getElementById('auth-success');

      errEl.classList.add('hidden');
      okEl.classList.add('hidden');

      document.querySelectorAll('[data-auth-mode]').forEach((b) => {
        const active = b.dataset.authMode === mode;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });

      const isLoginOrSignup = mode === 'login' || mode === 'signup';
      tabs.classList.toggle('hidden', !isLoginOrSignup);
      nameGroup.classList.toggle('hidden', mode !== 'signup');
      emailGroup.classList.toggle('hidden', mode === 'recovery' || mode === 'invite');
      passGroup.classList.toggle('hidden', mode === 'forgot');
      forgotBtn.classList.toggle('hidden', mode !== 'login');
      backBtn.classList.toggle('hidden', mode !== 'forgot');

      emailInput.required = mode === 'login' || mode === 'signup' || mode === 'forgot';
      passInput.required = mode !== 'forgot';

      if (mode === 'login') {
        passLabel.textContent = 'Contraseña';
        passInput.autocomplete = 'current-password';
        submitBtn.textContent = 'Iniciar Sesión';
      } else if (mode === 'signup') {
        passLabel.textContent = 'Contraseña';
        passInput.autocomplete = 'new-password';
        submitBtn.textContent = 'Crear Cuenta';
      } else if (mode === 'forgot') {
        submitBtn.textContent = 'Enviar enlace de recuperación';
      } else if (mode === 'recovery') {
        passLabel.textContent = 'Nueva contraseña';
        passInput.autocomplete = 'new-password';
        submitBtn.textContent = 'Guardar nueva contraseña';
      } else if (mode === 'invite') {
        passLabel.textContent = 'Elige tu contraseña';
        passInput.autocomplete = 'new-password';
        submitBtn.textContent = 'Activar mi cuenta';
      }
    },

    async handleAuthSubmit(e) {
      e.preventDefault();
      const auth = window.LockedInAuth;
      const errEl = document.getElementById('auth-error');
      const okEl = document.getElementById('auth-success');
      const submitBtn = document.getElementById('auth-submit-btn');

      errEl.classList.add('hidden');
      okEl.classList.add('hidden');

      const email = document.getElementById('auth-email').value.trim();
      const password = document.getElementById('auth-password').value;
      const fullName = document.getElementById('auth-name').value.trim();

      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Procesando...';

      try {
        if (this.authMode === 'login') {
          const user = await auth.login(email, password);
          this.currentUser = user;
          this.hideAuthScreen();
          this.renderAccountUI();
          this.showToast(`Bienvenido, ${user.name || user.email}`);
          await this.syncWithCloud();
        } else if (this.authMode === 'signup') {
          const res = await auth.signup(email, password, fullName);
          if (res.needsConfirmation) {
            okEl.textContent = 'Cuenta creada. Revisa tu correo para confirmar tu dirección y luego inicia sesión.';
            okEl.classList.remove('hidden');
          } else {
            this.currentUser = res.user;
            this.hideAuthScreen();
            this.renderAccountUI();
            this.showToast('✓ Cuenta creada y conectada a la nube.');
            await this.syncWithCloud();
          }
        } else if (this.authMode === 'forgot') {
          await auth.requestPasswordRecovery(email);
          okEl.textContent = 'Te enviamos un correo con el enlace para restablecer tu contraseña.';
          okEl.classList.remove('hidden');
        } else if (this.authMode === 'recovery') {
          const user = await auth.completePasswordReset(password);
          this.currentUser = user;
          this.hideAuthScreen();
          this.renderAccountUI();
          this.showToast('✓ Contraseña actualizada.');
          await this.syncWithCloud();
        } else if (this.authMode === 'invite') {
          const user = await auth.completeInvite(this.pendingInviteToken, password);
          this.pendingInviteToken = null;
          this.currentUser = user;
          this.hideAuthScreen();
          this.renderAccountUI();
          this.showToast('✓ Invitación aceptada. Cuenta activada.');
          await this.syncWithCloud();
        }
      } catch (err) {
        errEl.textContent = auth ? auth.friendlyErrorMessage(err) : 'Error de autenticación.';
        errEl.classList.remove('hidden');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    },

    async syncWithCloud(manual = false) {
      if (!this.currentUser || !window.LockedInAuth) return;
      if (!navigator.onLine) {
        this.syncState = 'offline';
        this.renderAccountUI();
        this.updateConnectionStatus();
        if (manual) this.showToast('Sin conexión. Se sincronizará al volver online.', 'amber');
        return;
      }

      this.syncState = 'syncing';
      this.renderAccountUI();
      this.updateConnectionStatus();

      try {
        const res = await window.LockedInAuth.pullCloudState();
        const remote = res?.state;
        const localUpdated = this.state.updatedAt || 0;
        const remoteUpdated = remote?.updatedAt || 0;

        if (remote && remoteUpdated > localUpdated) {
          const defaults = StorageManager.createInitialState();
          this.state = {
            ...defaults,
            ...remote,
            schedules: { ...defaults.schedules, ...(remote.schedules || {}) },
            braids: { ...defaults.braids, ...(remote.braids || {}) },
            logs: remote.logs || {},
            events: Array.isArray(remote.events) ? remote.events : [],
            updatedAt: remoteUpdated
          };
          ScheduleEngine.syncTodaySnapshot(this.state);
          StorageManager.save(this.state, { skipCloudSync: true, skipTimestamp: true });
          this.renderAll();
          this.updateLiveClockAndHero();
        } else if (!remote || localUpdated > remoteUpdated || this.pendingCloudPush) {
          const pushRes = await window.LockedInAuth.pushCloudState(this.state);
          if (pushRes?.updatedAt) {
            this.state.updatedAt = pushRes.updatedAt;
            StorageManager.save(this.state, { skipCloudSync: true, skipTimestamp: true });
          }
        }

        this.pendingCloudPush = false;
        this.syncState = 'synced';
        this.lastSyncAt = new Date();
        this.renderAccountUI();
        this.updateConnectionStatus();
        if (manual) this.showToast('☁ Datos sincronizados con la nube.');
      } catch (err) {
        if (err?.status === 401) {
          this.syncState = 'error';
          this.renderAccountUI();
          this.updateConnectionStatus();
          if (manual) this.showToast('Tu sesión expiró. Inicia sesión nuevamente.', 'amber');
          return;
        }
        this.syncState = 'error';
        this.renderAccountUI();
        this.updateConnectionStatus();
        if (manual) this.showToast('No se pudo sincronizar ahora. Guardado en local.', 'amber');
      }
    },

    scheduleCloudPush() {
      if (!this.currentUser || !window.LockedInAuth) return;
      this.pendingCloudPush = true;
      if (!navigator.onLine) {
        this.syncState = 'offline';
        this.renderAccountUI();
        this.updateConnectionStatus();
        return;
      }

      clearTimeout(this.cloudPushTimer);
      this.cloudPushTimer = setTimeout(async () => {
        if (!this.currentUser || !navigator.onLine) return;
        this.syncState = 'syncing';
        this.renderAccountUI();
        this.updateConnectionStatus();
        try {
          await window.LockedInAuth.pushCloudState(this.state);
          this.pendingCloudPush = false;
          this.syncState = 'synced';
          this.lastSyncAt = new Date();
        } catch {
          this.syncState = 'error';
        }
        this.renderAccountUI();
        this.updateConnectionStatus();
      }, 900);
    },

    renderAccountUI() {
      const avatarEl = document.getElementById('account-avatar');
      const nameEl = document.getElementById('account-name');
      const emailEl = document.getElementById('account-email');
      const badgeEl = document.getElementById('account-sync-badge');
      const detailEl = document.getElementById('account-sync-detail');
      const btnLogin = document.getElementById('btn-account-login');
      const btnSync = document.getElementById('btn-account-sync');
      const btnLogout = document.getElementById('btn-account-logout');
      if (!avatarEl) return;

      if (this.currentUser) {
        const displayName = this.currentUser.name || this.currentUser.email || 'Usuario';
        avatarEl.textContent = displayName.trim().charAt(0).toUpperCase() || 'L';
        nameEl.textContent = this.currentUser.name || 'Cuenta LOCKED IN';
        emailEl.textContent = this.currentUser.email || '';

        btnLogin.classList.add('hidden');
        btnSync.classList.remove('hidden');
        btnLogout.classList.remove('hidden');

        if (this.syncState === 'syncing') {
          badgeEl.className = 'badge badge-amber';
          badgeEl.textContent = '↻ GUARDANDO';
          detailEl.textContent = 'Sincronizando cambios con Netlify Cloud...';
        } else if (this.syncState === 'synced') {
          badgeEl.className = 'badge badge-emerald';
          badgeEl.textContent = '☁ SINCRONIZADO';
          const timeStr = this.lastSyncAt
            ? formatTime12(`${pad2(this.lastSyncAt.getHours())}:${pad2(this.lastSyncAt.getMinutes())}`)
            : 'ahora';
          detailEl.textContent = `Respaldo en la nube activo · Última sincronización: ${timeStr}`;
        } else if (this.syncState === 'offline') {
          badgeEl.className = 'badge badge-amber';
          badgeEl.textContent = 'OFFLINE';
          detailEl.textContent = 'Sin conexión · Los cambios se subirán automáticamente al volver online.';
        } else {
          badgeEl.className = 'badge badge-amber';
          badgeEl.textContent = 'PENDIENTE';
          detailEl.textContent = 'Guardado localmente · Toca "Sincronizar ahora" para reintentar.';
        }
      } else {
        avatarEl.textContent = 'L';
        nameEl.textContent = 'Modo Local';
        emailEl.textContent = 'Sin sesión en la nube';
        badgeEl.className = 'badge badge-muted';
        badgeEl.textContent = 'LOCAL';
        detailEl.textContent = 'Inicia sesión para sincronizar tus rutinas, rachas y agenda entre celular y PC.';
        btnLogin.classList.remove('hidden');
        btnSync.classList.add('hidden');
        btnLogout.classList.add('hidden');
      }
    },

    /* ---------------- PWA & Connectivity ---------------- */
    registerServiceWorker() {
      if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
          console.warn('Service Worker no registrado:', err);
        });
      }
    },

    setupPWAInstall() {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this.deferredInstallPrompt = e;
        const btn = document.getElementById('btn-install-pwa');
        if (btn) btn.classList.remove('hidden');
      });

      window.addEventListener('appinstalled', () => {
        this.deferredInstallPrompt = null;
        const btn = document.getElementById('btn-install-pwa');
        if (btn) btn.classList.add('hidden');
        this.showToast('LOCKED IN instalada correctamente.');
      });
    },

    updateConnectionStatus() {
      const pill = document.getElementById('connection-pill');
      const label = document.getElementById('connection-label');
      const online = navigator.onLine;
      if (!online) {
        pill.classList.add('offline');
        label.textContent = 'OFFLINE';
        return;
      }
      pill.classList.remove('offline');
      if (this.currentUser) {
        if (this.syncState === 'syncing') label.textContent = 'SYNC...';
        else if (this.syncState === 'synced') label.textContent = 'CLOUD ✓';
        else label.textContent = 'ONLINE';
      } else {
        label.textContent = 'LOCAL';
      }
    },

    /* ---------------- Global Event Bindings ---------------- */
    bindEvents() {
      window.addEventListener('online', () => {
        this.updateConnectionStatus();
        if (this.currentUser) this.syncWithCloud();
      });
      window.addEventListener('offline', () => {
        if (this.currentUser) this.syncState = 'offline';
        this.updateConnectionStatus();
        this.renderAccountUI();
      });

      // Bottom navigation
      document.querySelectorAll('.nav-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const view = btn.dataset.view;
          this.switchView(view);
        });
      });

      // Rule 15 Modal triggers
      document.getElementById('btn-open-rule15').addEventListener('click', () => {
        this.openModal('modal-pomodoro');
      });
      document.getElementById('btn-close-pomo').addEventListener('click', () => {
        this.closeModal('modal-pomodoro');
      });
      document.getElementById('btn-pomo-toggle').addEventListener('click', () => {
        if (PomodoroController.remainingSec <= 0) PomodoroController.reset();
        PomodoroController.toggle();
      });
      document.getElementById('btn-pomo-reset').addEventListener('click', () => {
        PomodoroController.reset();
      });
      document.getElementById('btn-pomo-complete-now').addEventListener('click', () => {
        PomodoroController.completeSession();
      });

      // Quick Reset & Export on Today view
      document.getElementById('btn-reset-today').addEventListener('click', () => this.promptResetToday());
      document.getElementById('btn-quick-export').addEventListener('click', () => this.exportBackupJSON());

      // Weekly Map controls
      document.getElementById('btn-add-block').addEventListener('click', () => {
        this.openBlockEditor(this.selectedWeekDay, null);
      });
      document.getElementById('btn-restore-day').addEventListener('click', () => {
        const dayName = DAY_NAMES[this.selectedWeekDay];
        this.openConfirm(
          `Restaurar ${dayName}`,
          `¿Volver al horario pre-cargado por defecto para ${dayName}?`,
          () => this.restoreDefaultDay(this.selectedWeekDay)
        );
      });

      // Block Editor Modal
      document.getElementById('btn-close-editor').addEventListener('click', () => this.closeModal('modal-block-editor'));
      document.getElementById('btn-cancel-editor').addEventListener('click', () => this.closeModal('modal-block-editor'));
      document.getElementById('block-editor-form').addEventListener('submit', (e) => this.handleSaveBlock(e));

      // Calendar controls & Event Editor Modal
      document.getElementById('btn-cal-prev').addEventListener('click', () => this.changeCalendarMonth(-1));
      document.getElementById('btn-cal-next').addEventListener('click', () => this.changeCalendarMonth(1));
      document.getElementById('btn-cal-today').addEventListener('click', () => this.jumpCalendarToToday());
      document.getElementById('btn-add-event').addEventListener('click', () => this.openEventEditor(null, this.selectedCalendarDate));
      document.getElementById('btn-add-event-selected').addEventListener('click', () => this.openEventEditor(null, this.selectedCalendarDate));
      document.getElementById('btn-close-event-editor').addEventListener('click', () => this.closeModal('modal-event-editor'));
      document.getElementById('btn-cancel-event-editor').addEventListener('click', () => this.closeModal('modal-event-editor'));
      document.getElementById('event-editor-form').addEventListener('submit', (e) => this.handleSaveEvent(e));

      // Confirm Modal
      document.getElementById('btn-confirm-cancel').addEventListener('click', () => this.closeModal('modal-confirm'));
      document.getElementById('btn-confirm-ok').addEventListener('click', () => {
        const cb = this.confirmCallback;
        this.closeModal('modal-confirm');
        if (typeof cb === 'function') cb();
      });

      // Close modal on backdrop click or Escape
      document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
        backdrop.addEventListener('click', (e) => {
          if (e.target === backdrop) this.closeModal(backdrop.id);
        });
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => this.closeModal(m.id));
        }
      });

      // System view actions
      document.getElementById('btn-export-json').addEventListener('click', () => this.exportBackupJSON());
      document.getElementById('btn-import-json').addEventListener('click', () => {
        document.getElementById('input-import-file').click();
      });
      document.getElementById('input-import-file').addEventListener('change', (e) => this.importBackupJSON(e));
      document.getElementById('btn-sys-reset-today').addEventListener('click', () => this.promptResetToday());
      document.getElementById('btn-factory-reset').addEventListener('click', () => {
        this.openConfirm(
          'Restaurar horarios por defecto',
          'Esto restaurará todos los bloques de Lunes a Domingo a su configuración original. Tu historial de rachas se mantendrá.',
          () => this.restoreAllDefaultSchedules()
        );
      });
      document.getElementById('btn-install-pwa').addEventListener('click', async () => {
        if (!this.deferredInstallPrompt) return;
        this.deferredInstallPrompt.prompt();
        await this.deferredInstallPrompt.userChoice;
        this.deferredInstallPrompt = null;
      });
    },

    switchView(viewName) {
      this.activeView = viewName;
      document.querySelectorAll('.view').forEach((el) => {
        el.classList.toggle('active', el.id === `view-${viewName}`);
      });
      document.querySelectorAll('.nav-item').forEach((btn) => {
        const isActive = btn.dataset.view === viewName;
        btn.classList.toggle('active', isActive);
        if (isActive) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });

      if (viewName === 'week') this.renderWeekView();
      if (viewName === 'calendar') this.renderCalendarView();
      if (viewName === 'system') this.renderSystemView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    /* ---------------- Real-Time Tick ---------------- */
    onSecondTick() {
      const todayKey = getTodayKey();
      if (todayKey !== this.lastRenderedDateKey) {
        this.lastRenderedDateKey = todayKey;
        StorageManager.autoAdvanceBraidsIfNewSunday(this.state);
        ScheduleEngine.syncTodaySnapshot(this.state);
        StorageManager.save(this.state);
        this.renderAll();
      }
      this.updateLiveClockAndHero();
    },

    updateLiveClockAndHero() {
      const now = getTodayDate();
      const clockEl = document.getElementById('live-clock');
      const dateEl = document.getElementById('header-date');

      clockEl.textContent = formatClock12(now);
      dateEl.textContent = `${DAY_NAMES[now.getDay()].toUpperCase()}, ${pad2(now.getDate())} ${MONTH_SHORT[now.getMonth()]}`;

      const dayOfWeek = now.getDay();
      const todayKey = toDateKey(now);
      const log = ScheduleEngine.getOrCreateLog(this.state, todayKey);
      const blocks = ScheduleEngine.getBlocksForDay(this.state, dayOfWeek);
      const live = ScheduleEngine.getLiveStatus(blocks, now, dayOfWeek, log);

      const heroCard = document.getElementById('hero-card');
      const badge = document.getElementById('hero-status-badge');
      const statusText = document.getElementById('hero-status-text');
      const timeRange = document.getElementById('hero-time-range');
      const titleEl = document.getElementById('hero-block-title');
      const descEl = document.getElementById('hero-block-desc');
      const overlapBox = document.getElementById('hero-overlap-box');
      const overlapText = document.getElementById('hero-overlap-text');
      const progressWrap = document.getElementById('hero-progress-wrap');
      const progressFill = document.getElementById('hero-block-progress');
      const leftLabel = document.getElementById('hero-left-label');
      const leftVal = document.getElementById('hero-time-left');
      const nextCountdown = document.getElementById('hero-next-countdown');
      const nextName = document.getElementById('hero-next-name');

      heroCard.classList.remove('state-idle', 'state-clash');

      if (live.primaryActive) {
        const active = live.primaryActive;
        const hasSecondary = live.secondaryActive.length > 0;
        if (hasSecondary) heroCard.classList.add('state-clash');

        badge.className = hasSecondary ? 'badge badge-amber' : 'badge badge-live';
        statusText.textContent = hasSecondary ? 'EN CURSO · SOLAPAMIENTO' : 'BLOQUE ACTIVO';
        timeRange.textContent = formatRange12(active.start, active.end);
        titleEl.textContent = active.title;
        descEl.textContent = active.desc || 'Ejecución en curso. Mantén el foco.';
        progressWrap.classList.remove('hidden');
        progressFill.style.width = `${live.activeProgressPct.toFixed(1)}%`;
        leftLabel.textContent = 'RESTA EN BLOQUE';
        leftVal.textContent = formatCountdown(live.activeRemainingSec);

        if (hasSecondary) {
          overlapBox.classList.remove('hidden');
          const secNames = live.secondaryActive
            .map((b) => `${b.title} (${formatRange12(b.start, b.end)})`)
            .join(' · ');
          overlapText.textContent = `Simultáneo con: ${secNames}`;
        } else {
          overlapBox.classList.add('hidden');
        }
      } else if (live.nextBlock) {
        heroCard.classList.add('state-idle');
        badge.className = 'badge badge-muted';
        statusText.textContent = 'VENTANA DE TRANSICIÓN';
        timeRange.textContent = `SIGUE ${formatTime12(live.nextBlock.start)}`;
        titleEl.textContent = 'Espacio entre bloques';
        descEl.textContent = `Prepárate para: ${live.nextBlock.title}.`;
        overlapBox.classList.add('hidden');
        progressWrap.classList.add('hidden');
        leftLabel.textContent = 'ESTADO';
        leftVal.textContent = 'LISTO';
      } else {
        heroCard.classList.add('state-idle');
        badge.className = 'badge badge-emerald';
        statusText.textContent = 'JORNADA COMPLETADA';
        timeRange.textContent = 'DESCANSO';
        titleEl.textContent = 'Día cerrado · A recuperar';
        descEl.textContent = 'Todos los bloques programados de hoy ya finalizaron.';
        overlapBox.classList.add('hidden');
        progressWrap.classList.add('hidden');
        leftLabel.textContent = 'ESTADO';
        leftVal.textContent = 'OFF DUTY';
      }

      if (live.nextBlock) {
        nextCountdown.textContent = formatCountdown(live.nextCountdownSec);
        nextName.textContent = `${formatTime12(live.nextBlock.start)} · ${live.nextBlock.title}`;
      } else {
        nextCountdown.textContent = '--:--:--';
        nextName.textContent = 'Sin más bloques hoy';
      }

      // Highlight currently active timeline cards without full re-render
      const activeIds = new Set(live.activeBlocks.map((b) => b.id));
      document.querySelectorAll('#today-timeline .block-card').forEach((card) => {
        const isLive = activeIds.has(card.dataset.blockId);
        card.classList.toggle('is-active', isLive);
        const liveTag = card.querySelector('.tag-live');
        if (liveTag) liveTag.classList.toggle('hidden', !isLive);
      });
    },

    /* ---------------- Full Renders ---------------- */
    renderAll() {
      this.renderTodayView();
      this.renderWeekView();
      this.renderCalendarView();
      this.renderSystemView();
    },

    renderTodayView() {
      const now = getTodayDate();
      const dayOfWeek = now.getDay();
      const todayKey = toDateKey(now);
      const log = ScheduleEngine.getOrCreateLog(this.state, todayKey);
      const blocks = ScheduleEngine.getBlocksForDay(this.state, dayOfWeek);
      const stats = ScheduleEngine.syncTodaySnapshot(this.state);
      const streak = ScheduleEngine.computeStreakStats(this.state);
      const live = ScheduleEngine.getLiveStatus(blocks, now, dayOfWeek, log);
      const activeIds = new Set(live.activeBlocks.map((b) => b.id));

      // Streak & Progress UI
      document.getElementById('streak-count').textContent = String(streak.currentStreak);
      document.getElementById('streak-caption').textContent =
        `Meta diaria: ≥80% o Regla 15 min · Récord: ${streak.bestStreak}d`;

      const flameEl = document.getElementById('streak-flame');
      const statusBadge = document.getElementById('streak-today-status');
      flameEl.classList.toggle('secured', streak.todaySecured);
      if (log.rule15Done && stats.pct < STREAK_THRESHOLD) {
        statusBadge.className = 'badge badge-amber';
        statusBadge.textContent = '🛡 RESCATE 15M';
      } else if (streak.todaySecured) {
        statusBadge.className = 'badge badge-emerald';
        statusBadge.textContent = '✓ ASEGURADO';
      } else {
        statusBadge.className = 'badge badge-muted';
        statusBadge.textContent = 'EN PROGRESO';
      }

      document.getElementById('daily-pct').textContent = `${stats.pct}%`;
      document.getElementById('daily-frac').textContent = `${stats.done}/${stats.total} bloques`;
      const bar = document.getElementById('daily-progress-fill');
      bar.style.width = `${stats.pct}%`;
      bar.classList.toggle('goal-met', stats.pct >= STREAK_THRESHOLD);

      // 7-Day Visual History Strip
      const stripEl = document.getElementById('history-strip');
      stripEl.innerHTML = streak.last7
        .map((item) => {
          let dotClass = '';
          let symbol = '·';
          if (item.pct >= STREAK_THRESHOLD) {
            dotClass = 'passed';
            symbol = '✓';
          } else if (item.rule15Done) {
            dotClass = 'rescued';
            symbol = '15';
          }
          return `
            <div class="history-day ${item.isToday ? 'is-today' : ''}" title="${item.dayShort} ${item.dateLabel}: ${item.pct}%${item.rule15Done ? ' (Regla 15m)' : ''}">
              <span class="history-dot ${dotClass}">${symbol}</span>
              <span class="history-label">${item.dayInitial}</span>
            </div>
          `;
        })
        .join('');

      // 15-Min Emergency Rule Button state
      const r15Btn = document.getElementById('btn-open-rule15');
      const r15Title = document.getElementById('rule15-btn-title');
      const r15Sub = document.getElementById('rule15-btn-sub');
      r15Btn.classList.toggle('completed', Boolean(log.rule15Done));
      if (log.rule15Done) {
        r15Title.textContent = '✓ Regla de los 15 Minutos Completada';
        r15Sub.textContent = 'Racha de hoy protegida · Toca para abrir el temporizador';
      } else {
        r15Title.textContent = 'Regla de los 15 Minutos';
        r15Sub.textContent = 'Pomodoro de emergencia para no perder la racha hoy';
      }

      // Contextual Special Day Module
      this.renderSpecialDaySlot(document.getElementById('today-special-slot'), dayOfWeek, todayKey, false);

      // Today's Calendar Events / Reminders
      this.renderTodayEventsSlot(todayKey);

      // Timeline Heading
      document.getElementById('timeline-heading').textContent = `Itinerario · ${DAY_NAMES[dayOfWeek]}`;
      document.getElementById('timeline-day-tag').textContent = `${blocks.length} BLOQUES`;

      // Interactive Checklist
      const timelineEl = document.getElementById('today-timeline');
      if (blocks.length === 0) {
        timelineEl.innerHTML = `<div class="empty-state">No hay bloques configurados para hoy. Añade uno en "Semana".</div>`;
        return;
      }

      timelineEl.innerHTML = blocks
        .map((block) => {
          const isCompleted = log.completedIds.includes(block.id);
          const isOmitted = ScheduleEngine.isBlockOmitted(block, dayOfWeek, log);
          const isPriority = ScheduleEngine.isBlockPrioritized(block, dayOfWeek, log);
          const isLive = activeIds.has(block.id) && !isOmitted;
          const cat = CATEGORY_META[block.category] || CATEGORY_META.routine;

          const classes = [
            'block-card',
            isCompleted ? 'is-completed' : '',
            isLive ? 'is-active' : '',
            block.hasOverlap ? 'is-overlap' : '',
            isPriority ? 'is-priority' : '',
            isOmitted ? 'is-omitted' : ''
          ]
            .filter(Boolean)
            .join(' ');

          return `
            <div class="${classes}" role="listitem" data-block-id="${escapeHtml(block.id)}" data-omitted="${isOmitted ? '1' : '0'}">
              ${
                isOmitted
                  ? `<div class="check-btn omitted-icon" title="Clase omitida hoy">—</div>`
                  : `<button type="button" class="check-btn" aria-label="Marcar ${escapeHtml(block.title)}" aria-pressed="${isCompleted}">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    </button>`
              }
              <div class="block-body">
                <div class="block-top-row">
                  <span class="block-time">${escapeHtml(formatRange12(block.start, block.end))}</span>
                  <div class="block-badges">
                    <span class="tag-live ${isLive ? '' : 'hidden'}">EN VIVO</span>
                    ${isPriority ? '<span class="badge badge-emerald">PRIORIDAD</span>' : ''}
                    ${isOmitted ? '<span class="tag-overlap">OMITIDA · PEDIR APUNTES</span>' : ''}
                    ${block.hasOverlap && !isOmitted ? '<span class="tag-overlap">SOLAPAMIENTO</span>' : ''}
                    <span class="cat-pill ${cat.className}">${cat.label}</span>
                  </div>
                </div>
                <div class="block-title">${escapeHtml(block.title)}</div>
                ${block.desc ? `<div class="block-desc">${escapeHtml(block.desc)}</div>` : ''}
              </div>
            </div>
          `;
        })
        .join('');

      // Attach click handlers for toggling completion
      timelineEl.querySelectorAll('.block-card').forEach((card) => {
        card.addEventListener('click', () => {
          if (card.dataset.omitted === '1') {
            this.showToast('Clase omitida hoy — recuerda pedir apuntes.', 'amber');
            return;
          }
          this.toggleBlockCompletion(card.dataset.blockId, card);
        });
      });
    },

    /* ---------------- Special Contextual Day Cards ---------------- */
    renderSpecialDaySlot(container, dayOfWeek, dateKey, isWeekPreview) {
      if (!container) return;
      const targetKey = dateKey || this.getNextOrCurrentDateKeyForDay(dayOfWeek);
      const log = ScheduleEngine.getOrCreateLog(this.state, targetKey);

      // Wednesday: Clash Selector
      if (dayOfWeek === 3) {
        const choice = log.wedPriority;
        const omittedLabel =
          choice === 'universidad'
            ? 'Curso de Electricidad (6:00 PM – 8:00 PM)'
            : choice === 'electricidad'
              ? 'Clase Universidad (7:00 PM – 9:00 PM)'
              : null;

        container.innerHTML = `
          <div class="special-card clash-card">
            <div class="special-head">
              <span class="special-title">⚡ Día de Choque · Miércoles</span>
              <span class="badge badge-amber">6:00 PM – 9:00 PM</span>
            </div>
            <p class="special-text">
              ¿Qué priorizo hoy? La clase omitida no penaliza tu porcentaje diario y activa el recordatorio de apuntes.
            </p>
            <div class="clash-selector">
              <button type="button" class="choice-btn ${choice === 'universidad' ? 'selected' : ''}" data-wed-choice="universidad">
                <strong>Universidad</strong>
                <span>7:00 PM – 9:00 PM</span>
              </button>
              <button type="button" class="choice-btn ${choice === 'electricidad' ? 'selected' : ''}" data-wed-choice="electricidad">
                <strong>Electricidad</strong>
                <span>6:00 PM – 8:00 PM</span>
              </button>
            </div>
            ${
              omittedLabel
                ? `
                  <div class="notes-reminder-bar ${log.wedNotesRequested ? 'done' : ''}">
                    <span>
                      ${
                        log.wedNotesRequested
                          ? `✓ Apuntes pedidos de ${omittedLabel}`
                          : `📌 Recordatorio: Pedir apuntes de ${omittedLabel}`
                      }
                    </span>
                    <button type="button" class="btn btn-xs ${log.wedNotesRequested ? 'btn-outline-emerald' : 'btn-secondary'}" data-toggle-wed-notes>
                      ${log.wedNotesRequested ? 'Listo ✓' : 'Marcar pedidos'}
                    </button>
                  </div>
                `
                : ''
            }
          </div>
        `;

        container.querySelectorAll('[data-wed-choice]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const val = btn.dataset.wedChoice;
            log.wedPriority = val;
            log.wedNotesRequested = false;
            ScheduleEngine.syncTodaySnapshot(this.state);
            StorageManager.save(this.state);
            this.renderAll();
            this.showToast(
              `Prioridad guardada: ${val === 'universidad' ? 'Universidad' : 'Electricidad'}. Recuerda pedir apuntes.`,
              'amber'
            );
          });
        });

        const notesBtn = container.querySelector('[data-toggle-wed-notes]');
        if (notesBtn) {
          notesBtn.addEventListener('click', () => {
            log.wedNotesRequested = !log.wedNotesRequested;
            StorageManager.save(this.state);
            this.renderAll();
          });
        }
        return;
      }

      // Friday: Meal-Prep & Overlap Reminder
      if (dayOfWeek === 5) {
        const packed = Boolean(log.friMealPrepPacked);
        container.innerHTML = `
          <div class="special-card friday-card ${packed ? 'packed' : ''}">
            <div class="special-head">
              <span class="special-title">🍱 Recordatorio de Viernes</span>
              <span class="badge ${packed ? 'badge-emerald' : 'badge-amber'}">
                ${packed ? 'EMPACADO ✓' : 'CRUCE 1:00 PM – 10:00 PM'}
              </span>
            </div>
            <p class="special-text">
              Hoy tienes Universidad (1:00 PM – 6:00 PM) cruzada con entrada al Trabajo (3:00 PM). Lleva tu <strong>meal-prep y snacks</strong> desde la mañana.
            </p>
            <button type="button" class="btn btn-sm ${packed ? 'btn-outline-emerald' : 'btn-primary'}" data-toggle-fri-prep>
              ${packed ? '✓ Meal-prep y snacks listos' : 'Marcar meal-prep / snacks empacados'}
            </button>
          </div>
        `;

        container.querySelector('[data-toggle-fri-prep]').addEventListener('click', () => {
          log.friMealPrepPacked = !log.friMealPrepPacked;
          StorageManager.save(this.state);
          this.renderAll();
          if (log.friMealPrepPacked) this.showToast('Meal-prep de viernes confirmado.');
        });
        return;
      }

      // Sunday: Rotation Switch + 3-Week Braids Maintenance Counter
      if (dayOfWeek === 0) {
        this.renderSundayRotationWidget(container, true);
        return;
      }

      // Thursday / Saturday helpful context pills (only on Today view)
      if (!isWeekPreview && dayOfWeek === 4) {
        container.innerHTML = `
          <div class="special-card info-card">
            <span class="special-text">🎯 <strong>Jueves libre de Universidad</strong> · Solo Curso de Electricidad (6:00 PM – 8:00 PM)</span>
            <span class="badge badge-emerald">SIN U</span>
          </div>
        `;
        return;
      }

      if (!isWeekPreview && dayOfWeek === 6) {
        container.innerHTML = `
          <div class="special-card info-card">
            <span class="special-text">⚡ <strong>Sábado sin clases</strong> · Mañana libre para orden/negocio + Turno 2:00 PM – 9:00 PM</span>
            <span class="badge badge-emerald">SÁBADO</span>
          </div>
        `;
        return;
      }

      container.innerHTML = '';
    },

    renderSundayRotationWidget(container, wrapInCard) {
      const isWork = this.state.sundayMode === 'work';
      const week = this.state.braids.currentWeek || 1;
      const isBraidsDue = week === 3;
      const lastDone = this.state.braids.lastDoneDate
        ? `Último mantenimiento: ${this.state.braids.lastDoneDate}`
        : 'Sin registro previo';

      const innerHtml = `
        <div class="special-head">
          <span class="special-title">🔄 Rotación de Domingo</span>
          <span class="badge ${isWork ? 'badge-amber' : 'badge-emerald'}">
            ${isWork ? 'DOMINGO DE TRABAJO' : 'DOMINGO LIBRE'}
          </span>
        </div>

        <div class="segmented-toggle" role="group" aria-label="Modo de Domingo">
          <button type="button" class="segmented-btn ${isWork ? 'active-amber' : ''}" data-sun-mode="work">
            <span>Domingo de Trabajo</span>
            <small>2:00 PM – 9:00 PM</small>
          </button>
          <button type="button" class="segmented-btn ${!isWork ? 'active' : ''}" data-sun-mode="free">
            <span>Domingo Libre</span>
            <small>Reset &amp; Trenzas</small>
          </button>
        </div>

        <div class="braids-box ${isBraidsDue ? 'due' : ''}">
          <div class="braids-row">
            <div>
              <strong style="font-size:0.86rem;">Contador de Trenzas (cada 3 semanas)</strong>
              <div class="muted-text" style="font-size:0.74rem;">${escapeHtml(lastDone)}</div>
            </div>
            <span class="badge ${isBraidsDue ? 'badge-amber' : 'badge-muted'}">
              ${isBraidsDue ? '¡TOCA MANTENIMIENTO!' : `SEMANA ${week} / 3`}
            </span>
          </div>

          <div class="braids-steps">
            ${[1, 2, 3]
              .map((n) => {
                const activeCls = n === week ? (n === 3 ? 'active-due' : 'active') : '';
                return `<button type="button" class="braid-step-btn ${activeCls}" data-braid-week="${n}">Semana ${n}${n === 3 ? ' ★' : ''}</button>`;
              })
              .join('')}
          </div>

          <button type="button" class="btn btn-sm ${isBraidsDue ? 'btn-primary' : 'btn-ghost'} full-width" data-braids-done>
            ✓ Marcar trenzas hechas (reiniciar a Semana 1)
          </button>
        </div>
      `;

      container.innerHTML = wrapInCard
        ? `<div class="special-card sunday-card">${innerHtml}</div>`
        : `<div style="display:flex;flex-direction:column;gap:12px;">${innerHtml}</div>`;

      container.querySelectorAll('[data-sun-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.state.sundayMode = btn.dataset.sunMode;
          ScheduleEngine.syncTodaySnapshot(this.state);
          StorageManager.save(this.state);
          this.renderAll();
          this.updateLiveClockAndHero();
          this.showToast(
            this.state.sundayMode === 'work'
              ? 'Domingo configurado: Turno Laboral (2:00 PM – 9:00 PM).'
              : 'Domingo configurado: Libre (Reset Semanal & Trenzas).'
          );
        });
      });

      container.querySelectorAll('[data-braid-week]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.state.braids.currentWeek = Number(btn.dataset.braidWeek);
          ScheduleEngine.syncTodaySnapshot(this.state);
          StorageManager.save(this.state);
          this.renderAll();
          this.showToast(`Ciclo de trenzas ajustado a Semana ${this.state.braids.currentWeek}/3.`);
        });
      });

      container.querySelector('[data-braids-done]').addEventListener('click', () => {
        this.state.braids.currentWeek = 1;
        this.state.braids.lastDoneDate = getTodayKey();
        ScheduleEngine.syncTodaySnapshot(this.state);
        StorageManager.save(this.state);
        this.renderAll();
        this.showToast('Mantenimiento de trenzas registrado · Reiniciado a Semana 1/3.');
      });
    },

    getNextOrCurrentDateKeyForDay(targetDayOfWeek) {
      const today = getTodayDate();
      if (today.getDay() === targetDayOfWeek) return toDateKey(today);
      // Use current week's date for that weekday (Mon..Sun)
      const currentMonOffset = (today.getDay() + 6) % 7;
      const targetMonOffset = (targetDayOfWeek + 6) % 7;
      return toDateKey(addDays(today, targetMonOffset - currentMonOffset));
    },

    /* ---------------- Weekly Map View ---------------- */
    renderWeekView() {
      const todayDow = getTodayDate().getDay();
      const tabsEl = document.getElementById('week-day-tabs');

      tabsEl.innerHTML = WEEK_ORDER.map((dow) => {
        const blocks = ScheduleEngine.getBlocksForDay(this.state, dow);
        const hasClash = blocks.some((b) => b.hasOverlap);
        const isSelected = dow === this.selectedWeekDay;
        const isToday = dow === todayDow;
        return `
          <button type="button" class="day-tab-btn ${isSelected ? 'active' : ''}" role="tab" aria-selected="${isSelected}" data-dow="${dow}">
            <span>${DAY_SHORT[dow]}</span>
            <span class="day-tab-dots">
              ${isToday ? '<span class="tab-dot today" title="Hoy"></span>' : ''}
              ${hasClash ? '<span class="tab-dot clash" title="Con solapamiento"></span>' : ''}
            </span>
          </button>
        `;
      }).join('');

      tabsEl.querySelectorAll('.day-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectedWeekDay = Number(btn.dataset.dow);
          this.renderWeekView();
        });
      });

      // Contextual card for Wednesday / Friday / Sunday inside Weekly Map
      const weekSpecial = document.getElementById('week-special-slot');
      if ([0, 3, 5].includes(this.selectedWeekDay)) {
        this.renderSpecialDaySlot(weekSpecial, this.selectedWeekDay, null, true);
      } else {
        weekSpecial.innerHTML = '';
      }

      const blocks = ScheduleEngine.getBlocksForDay(this.state, this.selectedWeekDay);
      const totalMinutes = blocks.reduce(
        (acc, b) => acc + Math.max(0, timeToMinutes(b.end) - timeToMinutes(b.start)),
        0
      );
      const totalHrs = (totalMinutes / 60).toFixed(1).replace(/\.0$/, '');

      const dayModeSuffix =
        this.selectedWeekDay === 0
          ? this.state.sundayMode === 'work'
            ? ' · Modo Trabajo'
            : ' · Modo Libre'
          : '';

      document.getElementById('week-selected-day-name').textContent =
        `${DAY_NAMES[this.selectedWeekDay]}${dayModeSuffix}`;
      document.getElementById('week-selected-day-meta').textContent =
        `${blocks.length} bloques · ${totalHrs}h programadas`;

      const listEl = document.getElementById('week-blocks-list');
      if (blocks.length === 0) {
        listEl.innerHTML = `<div class="empty-state">No hay bloques en ${DAY_NAMES[this.selectedWeekDay]}. Pulsa "+ Bloque" para añadir uno.</div>`;
        return;
      }

      listEl.innerHTML = blocks
        .map((block) => {
          const cat = CATEGORY_META[block.category] || CATEGORY_META.routine;
          return `
            <div class="week-block-row ${block.hasOverlap ? 'is-overlap' : ''}">
              <div class="block-body">
                <div class="block-top-row">
                  <span class="block-time">${escapeHtml(formatRange12(block.start, block.end))}</span>
                  <div class="block-badges">
                    ${block.hasOverlap ? '<span class="tag-overlap">SOLAPAMIENTO</span>' : ''}
                    <span class="cat-pill ${cat.className}">${cat.label}</span>
                  </div>
                </div>
                <div class="block-title">${escapeHtml(block.title)}</div>
                ${block.desc ? `<div class="block-desc">${escapeHtml(block.desc)}</div>` : ''}
              </div>
              <div class="week-block-actions">
                ${
                  block.isAutoBraids
                    ? '<span class="badge badge-amber">AUTO S3</span>'
                    : `
                      <button type="button" class="icon-btn" data-edit-id="${escapeHtml(block.id)}" aria-label="Editar bloque" title="Editar">✎</button>
                      <button type="button" class="icon-btn" data-delete-id="${escapeHtml(block.id)}" aria-label="Eliminar bloque" title="Eliminar">🗑</button>
                    `
                }
              </div>
            </div>
          `;
        })
        .join('');

      listEl.querySelectorAll('[data-edit-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const blk = blocks.find((b) => b.id === btn.dataset.editId);
          if (blk) this.openBlockEditor(this.selectedWeekDay, blk);
        });
      });

      listEl.querySelectorAll('[data-delete-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const blk = blocks.find((b) => b.id === btn.dataset.deleteId);
          if (!blk) return;
          this.openConfirm(
            'Eliminar bloque',
            `¿Eliminar "${blk.title}" (${formatRange12(blk.start, blk.end)}) de ${DAY_NAMES[this.selectedWeekDay]}?`,
            () => this.deleteBlock(this.selectedWeekDay, blk.id)
          );
        });
      });
    },

    /* ---------------- Calendar & Reminders View ---------------- */
    getSortedEvents() {
      const list = Array.isArray(this.state.events) ? [...this.state.events] : [];
      list.sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        const ta = a.time || '99:99';
        const tb = b.time || '99:99';
        return ta.localeCompare(tb);
      });
      return list;
    },

    formatReadableDate(dateKey) {
      const [y, m, d] = dateKey.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      return `${DAY_NAMES[dt.getDay()]}, ${d} de ${MONTH_NAMES[dt.getMonth()]}`;
    },

    getRelativeDayTag(dateKey) {
      const today = getTodayDate();
      const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const [y, m, d] = dateKey.split('-').map(Number);
      const target = new Date(y, (m || 1) - 1, d || 1);
      const diffDays = Math.round((target - todayMidnight) / (1000 * 60 * 60 * 24));
      if (diffDays === 0) return { text: 'HOY', cls: 'badge-emerald' };
      if (diffDays === 1) return { text: 'MAÑANA', cls: 'badge-amber' };
      if (diffDays > 1) return { text: `EN ${diffDays} DÍAS`, cls: 'badge-muted' };
      return { text: 'PASADO', cls: 'badge-muted' };
    },

    renderTodayEventsSlot(todayKey) {
      const container = document.getElementById('today-events-slot');
      if (!container) return;
      const todayEvents = this.getSortedEvents().filter((ev) => ev.date === todayKey);
      if (todayEvents.length === 0) {
        container.innerHTML = '';
        return;
      }

      const pendingCount = todayEvents.filter((ev) => !ev.done).length;
      container.innerHTML = `
        <div class="today-events-card">
          <div class="special-head">
            <span class="special-title">📌 Agenda de Hoy</span>
            <span class="badge ${pendingCount > 0 ? 'badge-amber' : 'badge-emerald'}">
              ${pendingCount > 0 ? `${pendingCount} PENDIENTE${pendingCount > 1 ? 'S' : ''}` : 'TODO LISTO ✓'}
            </span>
          </div>
          ${todayEvents
            .map((ev) => {
              const meta = EVENT_TYPE_META[ev.type] || EVENT_TYPE_META.reminder;
              return `
                <div class="today-event-mini ${ev.done ? 'is-done' : ''}" data-today-event-id="${escapeHtml(ev.id)}">
                  <button type="button" class="check-btn" aria-label="Completar ${escapeHtml(ev.title)}" aria-pressed="${Boolean(ev.done)}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </button>
                  <div class="block-body" style="gap:2px;">
                    <div class="block-top-row">
                      <strong style="font-size:0.88rem;">${escapeHtml(ev.title)}</strong>
                      <span class="badge ${meta.badgeClass}">${meta.label}</span>
                    </div>
                    <span class="muted-text" style="font-size:0.75rem;">
                      ${ev.time ? `🕒 ${escapeHtml(formatTime12(ev.time))}` : 'Todo el día'}${ev.notes ? ` · ${escapeHtml(ev.notes)}` : ''}
                    </span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;

      container.querySelectorAll('[data-today-event-id]').forEach((row) => {
        row.addEventListener('click', () => {
          this.toggleEventDone(row.dataset.todayEventId);
        });
      });
    },

    changeCalendarMonth(delta) {
      this.calendarMonth += delta;
      if (this.calendarMonth < 0) {
        this.calendarMonth = 11;
        this.calendarYear -= 1;
      } else if (this.calendarMonth > 11) {
        this.calendarMonth = 0;
        this.calendarYear += 1;
      }
      this.renderCalendarView();
    },

    jumpCalendarToToday() {
      const now = getTodayDate();
      this.calendarYear = now.getFullYear();
      this.calendarMonth = now.getMonth();
      this.selectedCalendarDate = toDateKey(now);
      this.renderCalendarView();
    },

    renderCalendarView() {
      const monthLabel = document.getElementById('cal-month-label');
      const gridEl = document.getElementById('cal-grid');
      if (!monthLabel || !gridEl) return;

      monthLabel.textContent = `${MONTH_NAMES[this.calendarMonth]} ${this.calendarYear}`;

      const events = this.getSortedEvents();
      const eventsByDate = {};
      events.forEach((ev) => {
        if (!eventsByDate[ev.date]) eventsByDate[ev.date] = [];
        eventsByDate[ev.date].push(ev);
      });

      const todayKey = getTodayKey();
      const firstOfMonth = new Date(this.calendarYear, this.calendarMonth, 1);
      const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
      const daysInMonth = new Date(this.calendarYear, this.calendarMonth + 1, 0).getDate();
      const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

      const cellsHtml = [];
      for (let i = 0; i < totalCells; i++) {
        const dayNum = i - startOffset + 1;
        const cellDate = new Date(this.calendarYear, this.calendarMonth, dayNum);
        const key = toDateKey(cellDate);
        const isOutside = cellDate.getMonth() !== this.calendarMonth;
        const isToday = key === todayKey;
        const isSelected = key === this.selectedCalendarDate;
        const dayEvents = eventsByDate[key] || [];

        const dotsHtml = dayEvents
          .slice(0, 3)
          .map((ev) => {
            const meta = EVENT_TYPE_META[ev.type] || EVENT_TYPE_META.reminder;
            return `<span class="cal-dot ${meta.dotClass}"></span>`;
          })
          .join('');

        cellsHtml.push(`
          <button
            type="button"
            class="cal-cell ${isOutside ? 'is-outside' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}"
            data-cal-date="${key}"
            aria-label="${this.formatReadableDate(key)}${dayEvents.length ? `, ${dayEvents.length} eventos` : ''}"
            aria-pressed="${isSelected}"
          >
            <span>${cellDate.getDate()}</span>
            <span class="cal-dots">${dotsHtml}</span>
          </button>
        `);
      }
      gridEl.innerHTML = cellsHtml.join('');

      gridEl.querySelectorAll('.cal-cell').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = btn.dataset.calDate;
          this.selectedCalendarDate = picked;
          const [y, m] = picked.split('-').map(Number);
          this.calendarYear = y;
          this.calendarMonth = m - 1;
          this.renderCalendarView();
        });
      });

      // Selected day list
      const selectedEvents = eventsByDate[this.selectedCalendarDate] || [];
      document.getElementById('cal-selected-date-title').textContent = this.formatReadableDate(this.selectedCalendarDate);
      document.getElementById('cal-selected-date-count').textContent =
        `${selectedEvents.length} ${selectedEvents.length === 1 ? 'registro' : 'registros'}`;

      const dayListEl = document.getElementById('cal-day-events');
      if (selectedEvents.length === 0) {
        dayListEl.innerHTML = `<div class="empty-state">Sin eventos ni recordatorios para este día. Pulsa "+ Añadir aquí" para crear uno.</div>`;
      } else {
        dayListEl.innerHTML = selectedEvents.map((ev) => this.renderEventCardHtml(ev, false)).join('');
        this.bindEventCardActions(dayListEl);
      }

      // Upcoming reminders list (today and future, non-completed first)
      const upcoming = events.filter((ev) => ev.date >= todayKey && !ev.done);
      document.getElementById('cal-upcoming-count').textContent =
        `${upcoming.length} ${upcoming.length === 1 ? 'pendiente' : 'pendientes'}`;

      const upcomingEl = document.getElementById('cal-upcoming-events');
      if (upcoming.length === 0) {
        upcomingEl.innerHTML = `<div class="empty-state">No tienes recordatorios próximos pendientes.</div>`;
      } else {
        upcomingEl.innerHTML = upcoming.slice(0, 10).map((ev) => this.renderEventCardHtml(ev, true)).join('');
        this.bindEventCardActions(upcomingEl);
      }
    },

    renderEventCardHtml(ev, showDateBadge) {
      const meta = EVENT_TYPE_META[ev.type] || EVENT_TYPE_META.reminder;
      const rel = showDateBadge ? this.getRelativeDayTag(ev.date) : null;
      const [, m, d] = ev.date.split('-').map(Number);
      const shortDate = `${pad2(d)} ${MONTH_SHORT[(m || 1) - 1]}`;

      return `
        <div class="event-card type-${escapeHtml(ev.type || 'reminder')} ${ev.done ? 'is-done' : ''}" data-event-id="${escapeHtml(ev.id)}">
          <button type="button" class="check-btn" data-toggle-event="${escapeHtml(ev.id)}" aria-label="Marcar completado" aria-pressed="${Boolean(ev.done)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </button>
          <div class="block-body">
            <div class="block-top-row">
              <span class="block-time">${showDateBadge ? `${shortDate} · ` : ''}${ev.time ? escapeHtml(formatTime12(ev.time)) : 'Todo el día'}</span>
              <div class="block-badges">
                ${rel ? `<span class="badge ${rel.cls}">${rel.text}</span>` : ''}
                <span class="badge ${meta.badgeClass}">${meta.label}</span>
              </div>
            </div>
            <div class="block-title">${escapeHtml(ev.title)}</div>
            ${ev.notes ? `<div class="block-desc">${escapeHtml(ev.notes)}</div>` : ''}
          </div>
          <div class="week-block-actions">
            <button type="button" class="icon-btn" data-edit-event="${escapeHtml(ev.id)}" aria-label="Editar evento" title="Editar">✎</button>
            <button type="button" class="icon-btn" data-delete-event="${escapeHtml(ev.id)}" aria-label="Eliminar evento" title="Eliminar">🗑</button>
          </div>
        </div>
      `;
    },

    bindEventCardActions(container) {
      container.querySelectorAll('[data-toggle-event]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggleEventDone(btn.dataset.toggleEvent);
        });
      });

      container.querySelectorAll('[data-edit-event]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const ev = (this.state.events || []).find((item) => item.id === btn.dataset.editEvent);
          if (ev) this.openEventEditor(ev, ev.date);
        });
      });

      container.querySelectorAll('[data-delete-event]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const ev = (this.state.events || []).find((item) => item.id === btn.dataset.deleteEvent);
          if (!ev) return;
          this.openConfirm(
            'Eliminar evento',
            `¿Eliminar "${ev.title}" del ${this.formatReadableDate(ev.date)}?`,
            () => this.deleteEvent(ev.id)
          );
        });
      });
    },

    openEventEditor(ev, defaultDate) {
      const errEl = document.getElementById('event-editor-error');
      errEl.classList.add('hidden');
      errEl.textContent = '';

      if (ev) {
        document.getElementById('event-editor-title').textContent = 'Editar Evento / Recordatorio';
        document.getElementById('edit-event-id').value = ev.id;
        document.getElementById('edit-event-title').value = ev.title;
        document.getElementById('edit-event-date').value = ev.date;
        document.getElementById('edit-event-time').value = ev.time || '';
        document.getElementById('edit-event-type').value = ev.type || 'reminder';
        document.getElementById('edit-event-notes').value = ev.notes || '';
      } else {
        document.getElementById('event-editor-title').textContent = 'Nuevo Evento / Recordatorio';
        document.getElementById('edit-event-id').value = '';
        document.getElementById('edit-event-title').value = '';
        document.getElementById('edit-event-date').value = defaultDate || this.selectedCalendarDate || getTodayKey();
        document.getElementById('edit-event-time').value = '';
        document.getElementById('edit-event-type').value = 'reminder';
        document.getElementById('edit-event-notes').value = '';
      }

      this.openModal('modal-event-editor');
      setTimeout(() => document.getElementById('edit-event-title').focus(), 100);
    },

    handleSaveEvent(e) {
      e.preventDefault();
      const errEl = document.getElementById('event-editor-error');
      const id = document.getElementById('edit-event-id').value.trim();
      const title = document.getElementById('edit-event-title').value.trim();
      const date = document.getElementById('edit-event-date').value;
      const time = document.getElementById('edit-event-time').value;
      const type = document.getElementById('edit-event-type').value;
      const notes = document.getElementById('edit-event-notes').value.trim();

      if (!title || !date) {
        errEl.textContent = 'Completa el título y la fecha del evento.';
        errEl.classList.remove('hidden');
        return;
      }

      if (!Array.isArray(this.state.events)) this.state.events = [];

      if (id) {
        const idx = this.state.events.findIndex((item) => item.id === id);
        if (idx !== -1) {
          this.state.events[idx] = { ...this.state.events[idx], title, date, time, type, notes };
        }
      } else {
        this.state.events.push({
          id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          date,
          time,
          type,
          notes,
          done: false
        });
      }

      // Focus calendar on the saved event's date
      this.selectedCalendarDate = date;
      const [y, m] = date.split('-').map(Number);
      this.calendarYear = y;
      this.calendarMonth = m - 1;

      StorageManager.save(this.state);
      this.closeModal('modal-event-editor');
      this.renderAll();
      this.showToast(id ? 'Evento actualizado.' : 'Evento guardado en el calendario.');
    },

    toggleEventDone(eventId) {
      const ev = (this.state.events || []).find((item) => item.id === eventId);
      if (!ev) return;
      ev.done = !ev.done;
      StorageManager.save(this.state);
      this.renderAll();
      if (ev.done) this.showToast(`✓ "${ev.title}" completado.`);
    },

    deleteEvent(eventId) {
      this.state.events = (this.state.events || []).filter((item) => item.id !== eventId);
      StorageManager.save(this.state);
      this.renderAll();
      this.showToast('Evento eliminado del calendario.');
    },

    /* ---------------- System & Analytics View ---------------- */
    renderSystemView() {
      const streak = ScheduleEngine.computeStreakStats(this.state);
      document.getElementById('sys-current-streak').textContent = `${streak.currentStreak}d`;
      document.getElementById('sys-best-streak').textContent = `${streak.bestStreak}d`;
      document.getElementById('sys-avg-7d').textContent = `${streak.avg7d}%`;
      document.getElementById('sys-rescues').textContent = String(streak.totalRescues);

      const detailEl = document.getElementById('sys-history-detail');
      detailEl.innerHTML = [...streak.last7]
        .reverse()
        .map((item) => {
          let badgeHtml = '<span class="badge badge-muted">PENDIENTE</span>';
          if (item.pct >= STREAK_THRESHOLD) {
            badgeHtml = '<span class="badge badge-emerald">CUMPLIDO</span>';
          } else if (item.rule15Done) {
            badgeHtml = '<span class="badge badge-amber">RESCATE 15M</span>';
          }
          return `
            <div class="history-detail-row">
              <div style="min-width:94px;">
                <strong>${item.dayShort}</strong>
                <span class="muted-text"> ${item.dateLabel}</span>
              </div>
              <div class="history-detail-bar">
                <div style="width:${item.pct}%"></div>
              </div>
              <span class="mono" style="min-width:38px;text-align:right;font-weight:700;">${item.pct}%</span>
              ${badgeHtml}
            </div>
          `;
        })
        .join('');

      document.getElementById('sys-braids-badge').textContent = `Semana ${this.state.braids.currentWeek}/3`;
      this.renderSundayRotationWidget(document.getElementById('sys-sunday-slot'), false);
    },

    /* ---------------- User Actions ---------------- */
    toggleBlockCompletion(blockId, cardEl) {
      const todayKey = getTodayKey();
      const log = ScheduleEngine.getOrCreateLog(this.state, todayKey);
      const prevStats = ScheduleEngine.computeDayProgress(this.state, todayKey, getTodayDate().getDay());

      const idx = log.completedIds.indexOf(blockId);
      const checking = idx === -1;
      if (checking) {
        log.completedIds.push(blockId);
      } else {
        log.completedIds.splice(idx, 1);
      }

      const nextStats = ScheduleEngine.syncTodaySnapshot(this.state);
      StorageManager.save(this.state);

      this.renderAll();

      // Re-trigger smooth pop animation on the newly rendered card
      if (checking) {
        const freshCard = document.querySelector(`#today-timeline .block-card[data-block-id="${CSS.escape(blockId)}"]`);
        if (freshCard) {
          freshCard.classList.add('just-checked');
          setTimeout(() => freshCard.classList.remove('just-checked'), 380);
        }
      }

      if (!prevStats.qualified && nextStats.pct >= STREAK_THRESHOLD) {
        playChime();
        this.showToast('🔥 ¡80% superado! Racha de hoy asegurada.');
      }
    },

    markRule15Completed() {
      const todayKey = getTodayKey();
      const log = ScheduleEngine.getOrCreateLog(this.state, todayKey);
      log.rule15Done = true;
      ScheduleEngine.syncTodaySnapshot(this.state);
      StorageManager.save(this.state);
      this.renderAll();
      this.closeModal('modal-pomodoro');
      this.showToast('🛡 Regla de los 15 Minutos completada. ¡Racha protegida!');
    },

    promptResetToday() {
      this.openConfirm(
        'Resetear Día',
        '¿Reiniciar todos los checkboxes, la regla de 15 minutos y selecciones de hoy?',
        () => {
          const todayKey = getTodayKey();
          delete this.state.logs[todayKey];
          ScheduleEngine.syncTodaySnapshot(this.state);
          StorageManager.save(this.state);
          PomodoroController.reset();
          this.renderAll();
          this.showToast('Progreso de hoy reiniciado.');
        }
      );
    },

    /* ---------------- Block CRUD ---------------- */
    openBlockEditor(dayOfWeek, block) {
      const titleEl = document.getElementById('editor-title');
      const errEl = document.getElementById('editor-error');
      errEl.classList.add('hidden');
      errEl.textContent = '';

      document.getElementById('edit-block-day').value = String(dayOfWeek);
      if (block) {
        titleEl.textContent = `Editar Bloque · ${DAY_NAMES[dayOfWeek]}`;
        document.getElementById('edit-block-id').value = block.id;
        document.getElementById('edit-title').value = block.title;
        document.getElementById('edit-desc').value = block.desc || '';
        document.getElementById('edit-start').value = block.start;
        document.getElementById('edit-end').value = block.end;
        document.getElementById('edit-category').value = block.category || 'routine';
      } else {
        titleEl.textContent = `Nuevo Bloque · ${DAY_NAMES[dayOfWeek]}`;
        document.getElementById('edit-block-id').value = '';
        document.getElementById('edit-title').value = '';
        document.getElementById('edit-desc').value = '';
        document.getElementById('edit-start').value = '13:30';
        document.getElementById('edit-end').value = '14:30';
        document.getElementById('edit-category').value = 'deepwork';
      }
      this.openModal('modal-block-editor');
      setTimeout(() => document.getElementById('edit-title').focus(), 100);
    },

    handleSaveBlock(e) {
      e.preventDefault();
      const errEl = document.getElementById('editor-error');
      const dayOfWeek = Number(document.getElementById('edit-block-day').value);
      const id = document.getElementById('edit-block-id').value.trim();
      const title = document.getElementById('edit-title').value.trim();
      const desc = document.getElementById('edit-desc').value.trim();
      const start = document.getElementById('edit-start').value;
      const end = document.getElementById('edit-end').value;
      const category = document.getElementById('edit-category').value;

      if (!title) {
        errEl.textContent = 'Escribe un nombre para el bloque.';
        errEl.classList.remove('hidden');
        return;
      }
      if (timeToMinutes(end) <= timeToMinutes(start)) {
        errEl.textContent = 'La hora de fin debe ser posterior a la hora de inicio.';
        errEl.classList.remove('hidden');
        return;
      }

      const key = ScheduleEngine.getScheduleKeyForDay(dayOfWeek, this.state.sundayMode);
      const list = this.state.schedules[key] || [];

      if (id) {
        const idx = list.findIndex((b) => b.id === id);
        if (idx !== -1) {
          list[idx] = { ...list[idx], title, desc, start, end, category };
        }
      } else {
        list.push({
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          desc,
          start,
          end,
          category
        });
      }

      this.state.schedules[key] = list;
      ScheduleEngine.syncTodaySnapshot(this.state);
      StorageManager.save(this.state);
      this.closeModal('modal-block-editor');
      this.renderAll();
      this.updateLiveClockAndHero();
      this.showToast(id ? 'Bloque actualizado.' : 'Bloque añadido al horario.');
    },

    deleteBlock(dayOfWeek, blockId) {
      const key = ScheduleEngine.getScheduleKeyForDay(dayOfWeek, this.state.sundayMode);
      this.state.schedules[key] = (this.state.schedules[key] || []).filter((b) => b.id !== blockId);
      ScheduleEngine.syncTodaySnapshot(this.state);
      StorageManager.save(this.state);
      this.renderAll();
      this.updateLiveClockAndHero();
      this.showToast('Bloque eliminado.');
    },

    restoreDefaultDay(dayOfWeek) {
      const defaults = buildDefaultSchedules();
      const key = ScheduleEngine.getScheduleKeyForDay(dayOfWeek, this.state.sundayMode);
      this.state.schedules[key] = deepClone(defaults[key]);
      ScheduleEngine.syncTodaySnapshot(this.state);
      StorageManager.save(this.state);
      this.renderAll();
      this.updateLiveClockAndHero();
      this.showToast(`Horario de ${DAY_NAMES[dayOfWeek]} restaurado.`);
    },

    restoreAllDefaultSchedules() {
      this.state.schedules = buildDefaultSchedules();
      ScheduleEngine.syncTodaySnapshot(this.state);
      StorageManager.save(this.state);
      this.renderAll();
      this.updateLiveClockAndHero();
      this.showToast('Todos los horarios restaurados por defecto.');
    },

    /* ---------------- Backup Export / Import ---------------- */
    exportBackupJSON() {
      const payload = {
        app: 'LOCKED IN',
        exportedAt: new Date().toISOString(),
        data: this.state
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `locked-in-backup-${getTodayKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      this.showToast('Backup JSON descargado.');
    },

    importBackupJSON(event) {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const imported = parsed.data || parsed;
          if (!imported || typeof imported !== 'object' || !imported.schedules) {
            throw new Error('Formato de backup inválido');
          }
          const defaults = StorageManager.createInitialState();
          this.state = {
            ...defaults,
            ...imported,
            schedules: { ...defaults.schedules, ...imported.schedules },
            braids: { ...defaults.braids, ...(imported.braids || {}) },
            logs: imported.logs || {},
            events: Array.isArray(imported.events) ? imported.events : []
          };
          ScheduleEngine.syncTodaySnapshot(this.state);
          StorageManager.save(this.state);
          this.renderAll();
          this.updateLiveClockAndHero();
          this.showToast('Backup JSON importado con éxito.');
        } catch {
          this.showToast('No se pudo importar: archivo JSON inválido.', 'amber');
        }
      };
      reader.readAsText(file);
    },

    /* ---------------- Modals & Toasts ---------------- */
    openModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.remove('hidden');
    },

    closeModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    },

    openConfirm(title, message, onConfirm) {
      document.getElementById('confirm-title').textContent = title;
      document.getElementById('confirm-message').textContent = message;
      this.confirmCallback = onConfirm;
      this.openModal('modal-confirm');
    },

    showToast(message, variant = 'emerald') {
      const container = document.getElementById('toast-container');
      container.innerHTML = '';
      const toast = document.createElement('div');
      toast.className = `toast ${variant === 'amber' ? 'toast-amber' : ''}`;
      toast.textContent = message;
      container.appendChild(toast);
      setTimeout(() => {
        if (!toast.isConnected) return;
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = 'opacity 200ms ease, transform 200ms ease';
        setTimeout(() => toast.remove(), 220);
      }, 2800);
    }
  };

  /* Boot */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
  } else {
    App.init();
  }
})();
