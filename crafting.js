const Crafting = {
    recipes: {
        bandage: { id: 'bandage', name: 'Подорожник', icon: '🌿', desc: '+30 Здоровья (Расходник)', reqs: { leaf: 2 }, unlocked: false, isConsumable: true },
        umbrella: { id: 'umbrella', name: 'Зонт', icon: '⛱️', desc: 'Защита от жары', reqs: { wood: 1, leaf: 3 }, unlocked: false },
        armor: { id: 'armor', name: 'Панцирь', icon: '🛡️', desc: '-50% урона', reqs: { shell: 3, leaf: 1 }, unlocked: false },
        purifier: { id: 'purifier', name: 'Фильтр', icon: '🧪', desc: 'Лёгкое питье', reqs: { wood: 2, shell: 2, leaf: 2 }, unlocked: false },
        fins: { id: 'fins', name: 'Ласты', icon: '🤿', desc: 'Для ныряния', reqs: { leaf: 4, shell: 1 }, unlocked: false },
        machete: { id: 'machete', name: 'Мачете', icon: '🔪', desc: 'Легче бить чаек', reqs: { wood: 2, shell: 3 }, unlocked: false },
        raft: { id: 'raft', name: 'ПЛОТ (СЮЖЕТ)', icon: '⛵', desc: 'Уплыть с острова (Победа!)', reqs: { wood: 15, leaf: 10 }, unlocked: false }
    },
    craft(id) {
        let r = this.recipes[id];
        if ((!r.unlocked || r.isConsumable) && Inventory.has(r.reqs)) {
            for (let t in r.reqs) Inventory.consume(t, r.reqs[t]);
            
            if (r.isConsumable) {
                if(r.id === 'bandage') { game.health = Math.min(100, game.health + 30); }
            } else {
                r.unlocked = true;
                if(r.id === 'raft') { if(typeof winGame === 'function') winGame(); }
            }
            this.updateUI(); this.updateBuffsUI();
        }
    },
    updateUI() {
        const list = document.getElementById('crafting-list'); if(!list) return; list.innerHTML = '';
        for (let key in this.recipes) {
            let r = this.recipes[key];
            let reqText = Object.entries(r.reqs).map(([k, v]) => `${Inventory.items[k].icon}${v}`).join(' ');
            let canCraft = Inventory.has(r.reqs) && (!r.unlocked || r.isConsumable);
            list.innerHTML += `<div class="craft-item" style="${(r.unlocked && !r.isConsumable)?'border-color:#2ecc71; background:rgba(46,204,113,0.1);':''}">
                <div class="craft-info"><strong>${r.icon} ${r.name}</strong><span style="color:#bdc3c7">${r.desc}</span><span style="color:#f1c40f;">${reqText}</span></div>
                <button class="craft-btn" ${canCraft?'':'disabled'} onclick="Crafting.craft('${r.id}')">${(r.unlocked && !r.isConsumable)?'Готово':'Создать'}</button></div>`;
        }
    },
    updateBuffsUI() {
        const panel = document.getElementById('buffs-panel'); if(!panel) return; panel.innerHTML = '';
        for (let key in this.recipes) if (this.recipes[key].unlocked && !this.recipes[key].isConsumable) panel.innerHTML += `<div class="buff-icon">${this.recipes[key].icon} Активно</div>`;
    }
};
