const CONFIG = {
    maxHealth: 100, maxStat: 100,
    drainRates: { thirst: 0.04, hunger: 0.03, mood: 0.015, energy: 0.03 },
    difficultyScalePerDay: 0.06,
    coconutSpeed: 1.8, coconutMaxSpeed: 8, gravity: 0.5, friction: 0.85, jumpPower: -11,
    biomes: [
        { id: 0, name: "📍 Пляж", oceanWidth: 0.35, isSafe: false, bgH: 200, bgS: 60, groundH: 45, drops: ['wood', 'leaf', 'shell', 'coins'] },
        { id: 1, name: "🌴 Джунгли", oceanWidth: 0, isSafe: false, bgH: 140, bgS: 40, groundH: 120, drops: ['wood', 'wood', 'leaf', 'leaf'] },
        { id: 2, name: "⛰️ Скалы", oceanWidth: 0, isSafe: true, bgH: 0, bgS: 0, groundH: 0, drops: ['shell', 'coins'] }
    ]
};

const ACHIEVEMENTS_DATA = {
    'eat': { icon: '🥥', name: 'Гурман', desc: 'Покушать' },
    'survivor': { icon: '🔥', name: 'Выживший', desc: 'Прожить 5 дней' },
    'evo': { icon: '🧬', name: 'Эволюция', desc: 'Мутировать' },
    'dive': { icon: '🤿', name: 'Ныряльщик', desc: 'Лут со дна' },
    'bird': { icon: '🦅', name: 'Охотник', desc: 'Прогнать чайку' },
    'travel': { icon: '🗺️', name: 'Кочевник', desc: 'Сменить биом' },
    'escape': { icon: '⛵', name: 'Свобода!', desc: 'Уплыть с острова' }
};
