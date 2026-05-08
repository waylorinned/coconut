const Inventory = {
    items: {
        coins: { icon: '🪙', count: 0, name: 'Монеты' },
        wood: { icon: '🪵', count: 0, name: 'Дерево' },
        leaf: { icon: '🍃', count: 0, name: 'Листья' },
        shell: { icon: '🐚', count: 0, name: 'Ракушки' }
    },
    add(type, amount = 1) { if (this.items[type]) { this.items[type].count += amount; this.updateUI(); } },
    consume(type, amount) {
        if (this.items[type] && this.items[type].count >= amount) { this.items[type].count -= amount; this.updateUI(); return true; }
        return false;
    },
    has(reqs) { for (let type in reqs) { if (this.items[type].count < reqs[type]) return false; } return true; },
    updateUI() {
        const grid = document.getElementById('inv-grid');
        if(!grid) return; grid.innerHTML = '';
        for (let key in this.items) grid.innerHTML += `<div class="inv-item">${this.items[key].icon} <span>${this.items[key].count}</span></div>`;
        if(typeof Crafting !== 'undefined') Crafting.updateUI();
    }
};
