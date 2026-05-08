const SaveSystem = {
    save() {
        if(typeof game === 'undefined') return;
        localStorage.setItem('coconut_v5_save', JSON.stringify({
            gameStats: { health: game.health, thirst: game.thirst, hunger: game.hunger, mood: game.mood, energy: game.energy, time: game.time, days: game.days, biomeIdx: game.biomeIdx, evolution: game.evolution },
            inventory: Inventory.items, crafting: Crafting.recipes,
            achievements: Array.from(achievements)
        }));
    },
    load() {
        const data = localStorage.getItem('coconut_v5_save');
        if (data) {
            try {
                const parsed = JSON.parse(data);
                Object.assign(game, parsed.gameStats);
                if(parsed.inventory) Inventory.items = parsed.inventory;
                if(parsed.crafting) Crafting.recipes = parsed.crafting;
                if(parsed.achievements) parsed.achievements.forEach(a => achievements.add(a));
                Inventory.updateUI(); Crafting.updateBuffsUI(); Evolve(game.evolution, true);
            } catch (e) { console.error("Save error", e); }
        }
    },
    clear() { localStorage.removeItem('coconut_v5_save'); }
};
