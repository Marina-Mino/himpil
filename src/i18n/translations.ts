import type { DistanceUnit, LanguageCode, NudgeMinute } from '../types/himpil';

export interface LanguageOption {
  id: LanguageCode;
  label: string;
  native: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { id: 'en', label: 'English', native: 'English' },
  { id: 'tl', label: 'Tagalog', native: 'Filipino / Tagalog' },
  { id: 'es', label: 'Español', native: 'Spanish' },
  { id: 'zh', label: '中文', native: 'Mandarin Chinese' },
  { id: 'hi', label: 'हिन्दी', native: 'Hindi' },
];

export type TranslationKey =
  | 'currentLocation'
  | 'startTrip'
  | 'stop'
  | 'searchPlaceholder'
  | 'circle'
  | 'polygon'
  | 'entry'
  | 'exit'
  | 'undo'
  | 'reset'
  | 'radius'
  | 'notify'
  | 'vibrate'
  | 'alarm'
  | 'subtleNudge'
  | 'playOn'
  | 'earphones'
  | 'speaker'
  | 'start'
  | 'done'
  | 'off'
  | 'minBefore'
  | 'cancel'
  | 'allow'
  | 'allowSpeakerTitle'
  | 'allowSpeakerBody'
  | 'enRoute'
  | 'arrived'
  | 'slideToStop'
  | 'myStops'
  | 'savedCount'
  | 'createNewStop'
  | 'alarms'
  | 'duration'
  | 'sound'
  | 'test'
  | 'playing'
  | 'volume'
  | 'earphonesUnplug'
  | 'gradualFadeIn'
  | 'vibrateWithAlarm'
  | 'settings'
  | 'appTheme'
  | 'light'
  | 'dark'
  | 'system'
  | 'colorblindMode'
  | 'language'
  | 'distanceUnits'
  | 'demoRideMode'
  | 'demoRideSub'
  | 'keepScreenAwake'
  | 'add'
  | 'delete'
  | 'point';

const DICT: Record<LanguageCode, Record<TranslationKey, string>> = {
  en: {
    currentLocation: 'Current location',
    startTrip: 'Start Trip',
    stop: 'Stop',
    searchPlaceholder: 'Search or pick saved stop',
    circle: 'Circle',
    polygon: 'Polygon',
    entry: 'Entry',
    exit: 'Exit',
    undo: 'Undo',
    reset: 'Reset',
    radius: 'Radius',
    notify: 'Notify',
    vibrate: 'Vibrate',
    alarm: 'Alarm',
    subtleNudge: 'Subtle nudge',
    playOn: 'Play on',
    earphones: 'Earphones',
    speaker: 'Speaker',
    start: 'Start',
    done: 'Done',
    off: 'Off',
    minBefore: 'min before',
    cancel: 'Cancel',
    allow: 'Allow',
    allowSpeakerTitle: 'Allow Phone Speaker Alarm?',
    allowSpeakerBody:
      'Alarm will play out loud on your phone speaker. Best for private vehicles.',
    enRoute: 'En route',
    arrived: 'Arrived',
    slideToStop: 'Slide to stop',
    myStops: 'My Stops',
    savedCount: 'saved',
    createNewStop: 'Create new stop',
    alarms: 'Alarms',
    duration: 'Duration',
    sound: 'Sound',
    test: 'Test',
    playing: 'Playing…',
    volume: 'Volume',
    earphonesUnplug: 'If earphones unplug mid-ride',
    gradualFadeIn: 'Gradual fade-in',
    vibrateWithAlarm: 'Vibrate with alarm',
    settings: 'Settings',
    appTheme: 'App theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
    colorblindMode: 'Colorblind mode',
    language: 'Language',
    distanceUnits: 'Distance units',
    demoRideMode: 'Demo ride mode',
    demoRideSub: 'Simulate a 15-second trip on Start',
    keepScreenAwake: 'Keep screen awake on trip',
    add: '+ Add',
    delete: 'Delete',
    point: 'Point',
  },
  tl: {
    currentLocation: 'Lokasyon ngayon',
    startTrip: 'Simulan Biyahe',
    stop: 'Itigil',
    searchPlaceholder: 'Maghanap o pumili ng himpilan',
    circle: 'Bilog',
    polygon: 'Poligon',
    entry: 'Pasok',
    exit: 'Labas',
    undo: 'Ibalik',
    reset: 'Ulitin',
    radius: 'Layo ng zona',
    notify: 'Abiso',
    vibrate: 'Vibrate',
    alarm: 'Alarma',
    subtleNudge: 'Maagang paalala',
    playOn: 'Patugtugin sa',
    earphones: 'Earphones',
    speaker: 'Speaker',
    start: 'Simulan',
    done: 'Tapos',
    off: 'Patay',
    minBefore: 'min bago',
    cancel: 'Kansela',
    allow: 'Payagan',
    allowSpeakerTitle: 'Payagan ang Speaker Alarm?',
    allowSpeakerBody:
      'Tutunog ang alarma sa speaker ng telepono. Para lamang sa pribadong sasakyan.',
    enRoute: 'Bumabiyahe',
    arrived: 'Nakarating na',
    slideToStop: 'I-slide para itigil',
    myStops: 'Mga Himpilan',
    savedCount: 'naka-save',
    createNewStop: 'Gumawa ng bagong himpilan',
    alarms: 'Mga Alarma',
    duration: 'Tagal',
    sound: 'Tunog',
    test: 'Subukan',
    playing: 'Tumutugtog…',
    volume: 'Lakas',
    earphonesUnplug: 'Kapag natanggal ang earphones',
    gradualFadeIn: 'Dahan-dahang lakas',
    vibrateWithAlarm: 'Mag-vibrate kasabay ng alarma',
    settings: 'Mga Setting',
    appTheme: 'Tema ng app',
    light: 'Maliwanag',
    dark: 'Madilim',
    system: 'Sistema',
    colorblindMode: 'Colorblind mode',
    language: 'Wika',
    distanceUnits: 'Yunit ng layo',
    demoRideMode: 'Demo ride mode',
    demoRideSub: '15 segundong kunwaring biyahe sa Start',
    keepScreenAwake: 'Panatilihing gising ang screen',
    add: '+ Dagdag',
    delete: 'Burahin',
    point: 'Punto',
  },
  es: {
    currentLocation: 'Ubicación actual',
    startTrip: 'Iniciar viaje',
    stop: 'Detener',
    searchPlaceholder: 'Buscar o elegir parada',
    circle: 'Círculo',
    polygon: 'Polígono',
    entry: 'Entrada',
    exit: 'Salida',
    undo: 'Deshacer',
    reset: 'Reiniciar',
    radius: 'Radio',
    notify: 'Aviso',
    vibrate: 'Vibrar',
    alarm: 'Alarma',
    subtleNudge: 'Aviso previo',
    playOn: 'Reproducir en',
    earphones: 'Auriculares',
    speaker: 'Altavoz',
    start: 'Iniciar',
    done: 'Listo',
    off: 'No',
    minBefore: 'min antes',
    cancel: 'Cancelar',
    allow: 'Permitir',
    allowSpeakerTitle: '¿Permitir alarma en altavoz?',
    allowSpeakerBody:
      'La alarma sonará en el altavoz del teléfono. Ideal para vehículos privados.',
    enRoute: 'En camino',
    arrived: 'Llegaste',
    slideToStop: 'Desliza para detener',
    myStops: 'Mis paradas',
    savedCount: 'guardadas',
    createNewStop: 'Crear nueva parada',
    alarms: 'Alarmas',
    duration: 'Duración',
    sound: 'Sonido',
    test: 'Probar',
    playing: 'Sonando…',
    volume: 'Volumen',
    earphonesUnplug: 'Si se desconectan los auriculares',
    gradualFadeIn: 'Volumen gradual',
    vibrateWithAlarm: 'Vibrar con alarma',
    settings: 'Ajustes',
    appTheme: 'Tema',
    light: 'Claro',
    dark: 'Oscuro',
    system: 'Sistema',
    colorblindMode: 'Modo daltonismo',
    language: 'Idioma',
    distanceUnits: 'Unidades',
    demoRideMode: 'Modo demo',
    demoRideSub: 'Simular un viaje de 15 segundos',
    keepScreenAwake: 'Mantener pantalla activa',
    add: '+ Añadir',
    delete: 'Borrar',
    point: 'Punto',
  },
  zh: {
    currentLocation: '当前位置',
    startTrip: '开始行程',
    stop: '停止',
    searchPlaceholder: '搜索或选择已保存站点',
    circle: '圆形',
    polygon: '多边形',
    entry: '进入',
    exit: '离开',
    undo: '撤销',
    reset: '重置',
    radius: '范围半径',
    notify: '通知',
    vibrate: '震动',
    alarm: '闹铃',
    subtleNudge: '提前提醒',
    playOn: '播放设备',
    earphones: '耳机',
    speaker: '扬声器',
    start: '开始',
    done: '完成',
    off: '关闭',
    minBefore: '分钟前',
    cancel: '取消',
    allow: '允许',
    allowSpeakerTitle: '允许扬声器响铃？',
    allowSpeakerBody: '闹铃将通过手机扬声器外放，适合私家车使用。',
    enRoute: '行程中',
    arrived: '已到达',
    slideToStop: '滑动停止',
    myStops: '我的站点',
    savedCount: '已保存',
    createNewStop: '新建站点',
    alarms: '提醒设置',
    duration: '时长',
    sound: '铃声',
    test: '试听',
    playing: '播放中…',
    volume: '音量',
    earphonesUnplug: '耳机中途断开时',
    gradualFadeIn: '渐强音量',
    vibrateWithAlarm: '响铃时同时震动',
    settings: '设置',
    appTheme: '应用主题',
    light: '浅色',
    dark: '深色',
    system: '跟随系统',
    colorblindMode: '色盲模式',
    language: '语言',
    distanceUnits: '距离单位',
    demoRideMode: '演示行程模式',
    demoRideSub: '点击开始时模拟15秒行程',
    keepScreenAwake: '行程中保持屏幕常亮',
    add: '+ 添加',
    delete: '删除',
    point: '顶点',
  },
  hi: {
    currentLocation: 'वर्तमान स्थान',
    startTrip: 'यात्रा शुरू करें',
    stop: 'रोकें',
    searchPlaceholder: 'खोजें या सेव स्टॉप चुनें',
    circle: 'सर्कल',
    polygon: 'पॉलीगॉन',
    entry: 'प्रवेश',
    exit: 'बाहर',
    undo: 'पूर्ववत',
    reset: 'रीसेट',
    radius: 'दायरा',
    notify: 'सूचना',
    vibrate: 'कंपन',
    alarm: 'अलार्म',
    subtleNudge: 'पूर्व सूचना',
    playOn: 'ऑडियो आउटपुट',
    earphones: 'ईयरफ़ोन',
    speaker: 'स्पीकर',
    start: 'शुरू करें',
    done: 'पूर्ण',
    off: 'बंद',
    minBefore: 'मिनट पहले',
    cancel: 'रद्द करें',
    allow: 'अनुमति दें',
    allowSpeakerTitle: 'स्पीकर अलार्म की अनुमति दें?',
    allowSpeakerBody:
      'अलार्म फ़ोन के स्पीकर पर तेज़ बजेगा। निजी वाहन के लिए उपयुक्त।',
    enRoute: 'रास्ते में',
    arrived: 'पहुँच गए',
    slideToStop: 'रोकने के लिए स्लाइड करें',
    myStops: 'मेरे स्टॉप',
    savedCount: 'सेव किए गए',
    createNewStop: 'नया स्टॉप बनाएं',
    alarms: 'अलार्म',
    duration: 'अवधि',
    sound: 'ध्वनि',
    test: 'टेस्ट',
    playing: 'चल रहा है…',
    volume: 'वॉल्यूम',
    earphonesUnplug: 'अगर ईयरफ़ोन बीच में निकल जाएं',
    gradualFadeIn: 'धीरे-धीरे आवाज़ बढ़ाएं',
    vibrateWithAlarm: 'अलार्म के साथ कंपन',
    settings: 'सेटिंग्स',
    appTheme: 'ऐप थीम',
    light: 'लाइट',
    dark: 'डार्क',
    system: 'सिस्टम',
    colorblindMode: 'कलरब्लाइंड मोड',
    language: 'भाषा',
    distanceUnits: 'दूरी की इकाई',
    demoRideMode: 'डेमो राइड मोड',
    demoRideSub: 'Start दबाने पर 15 सेकंड का डेमो चलाएं',
    keepScreenAwake: 'यात्रा के दौरान स्क्रीन चालू रखें',
    add: '+ जोड़ें',
    delete: 'हटाएं',
    point: 'बिंदु',
  },
};

export function translate(lang: LanguageCode, key: TranslationKey): string {
  return DICT[lang]?.[key] ?? DICT.en[key];
}

export function formatDistance(meters: number, unit: DistanceUnit): string {
  if (!Number.isFinite(meters) || meters < 0) {
    return unit === 'imperial' ? '0 ft' : '0 m';
  }
  if (unit === 'imperial') {
    const feet = meters * 3.28084;
    if (feet >= 1320) {
      return `${(meters / 1609.344).toFixed(1)} mi`;
    }
    return `${Math.round(feet)} ft`;
  }
  if (meters >= 1000) {
    const km = Math.round((meters / 1000) * 10 + Number.EPSILON) / 10;
    return `${km.toFixed(1)} km`;
  }
  return `${Math.round(meters)} m`;
}

export function formatNudgesLabel(
  nudges: NudgeMinute[],
  offLabel = 'Off'
): string {
  if (!nudges.length) return offLabel;
  return [...nudges]
    .sort((a, b) => a - b)
    .map((m) => `${m}m`)
    .join(', ');
}
