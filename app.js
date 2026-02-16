// URL base de la PokeAPI
const apiBase = 'https://pokeapi.co/api/v2/pokemon/';
let currentId = 1;
let currentSpeciesUrl = null;

// Elementos del DOM
const pokemonImage = document.getElementById('pokemonImage');
const pokemonName = document.getElementById('pokemonName');
const pokemonTypes = document.getElementById('pokemonTypes');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const randomBtn = document.getElementById('randomBtn');
const backBtn = document.getElementById('backBtn');
const evoBtn = document.getElementById('evoBtn');
const evoModal = document.getElementById('evoModal');
const evoContent = document.getElementById('evoContent');
const modalClose = document.getElementById('modalClose');
const loader = document.getElementById('loader');

const pokemonIdEl = document.getElementById('pokemonId');
const pokemonHeightEl = document.getElementById('pokemonHeight');
const pokemonWeightEl = document.getElementById('pokemonWeight');
const pokemonAbilitiesEl = document.getElementById('pokemonAbilities');

// Elementos de stats
const statEls = {
    hp: { val: document.getElementById('stat-hp'), fill: document.getElementById('stat-hp-fill') },
    attack: { val: document.getElementById('stat-attack'), fill: document.getElementById('stat-attack-fill') },
    defense: { val: document.getElementById('stat-defense'), fill: document.getElementById('stat-defense-fill') },
    'special-attack': { val: document.getElementById('stat-sp-attack'), fill: document.getElementById('stat-sp-attack-fill') },
    'special-defense': { val: document.getElementById('stat-sp-defense'), fill: document.getElementById('stat-sp-defense-fill') },
    speed: { val: document.getElementById('stat-speed'), fill: document.getElementById('stat-speed-fill') }
};

const MAX_STAT = 255; 
const MAX_POKEMON_ID = 1025; // Actualizado a la gen más reciente

async function fetchPokemon(id) {
    try {
        const res = await fetch(`${apiBase}${id}`);
        if (!res.ok) throw new Error('No encontrado');
        return await res.json();
    } catch (err) {
        console.error(err);
        return null;
    }
}

function setLoading(on) {
    if (on) {
        pokemonImage.style.opacity = '0';
        loader.style.display = 'block';
    } else {
        pokemonImage.style.opacity = '1';
        loader.style.display = 'none';
    }
    [prevBtn, nextBtn, randomBtn, evoBtn].forEach(b => b.disabled = !!on);
}

function renderPokemon(data) {
    if (!data) return;

    // Info básica
    pokemonName.textContent = data.name;
    pokemonIdEl.textContent = `#${data.id.toString().padStart(3, '0')}`;
    
    // Tipos
    const types = data.types.map(t => `<span class="badge ${t.type.name}">${t.type.name}</span>`).join('');
    pokemonTypes.innerHTML = types;

    // Imagen (Prioridad a artwork oficial)
    const sprite = data.sprites.other['official-artwork'].front_default || data.sprites.front_default;
    pokemonImage.src = sprite;
    
    // Físico
    pokemonHeightEl.textContent = `${data.height / 10} m`;
    pokemonWeightEl.textContent = `${data.weight / 10} kg`;
    
    // Habilidades
    const abilities = data.abilities.map(a => `<span class="badge">${a.ability.name}</span>`).join('');
    pokemonAbilitiesEl.innerHTML = abilities;

    // Stats
    data.stats.forEach(s => {
        const key = s.stat.name;
        if(statEls[key]) {
            statEls[key].val.textContent = s.base_stat;
            const pct = Math.min((s.base_stat / MAX_STAT) * 100, 100);
            statEls[key].fill.style.width = `${pct}%`;
        }
    });

    currentSpeciesUrl = data.species.url;
    
    // Botones
    prevBtn.disabled = data.id <= 1;
    nextBtn.disabled = data.id >= MAX_POKEMON_ID;
}

async function loadPokemon(id) {
    setLoading(true);
    const data = await fetchPokemon(id);
    if (data) {
        currentId = data.id;
        renderPokemon(data);
    }
    setLoading(false);
}

// Lógica de Evolución
async function showEvolutionChain() {
    evoModal.classList.remove('hidden');
    evoContent.innerHTML = '<div class="loader"></div>';
    
    try {
        if(!currentSpeciesUrl) throw new Error("No species data");

        const speciesRes = await fetch(currentSpeciesUrl);
        const speciesData = await speciesRes.json();
        const evoUrl = speciesData.evolution_chain.url;

        const evoRes = await fetch(evoUrl);
        const evoData = await evoRes.json();

        const chain = [];
        let node = evoData.chain;

        // Recorrer árbol recursivo linealmente (simplificado)
        do {
            const pokemonName = node.species.name;
            const urlParts = node.species.url.split('/');
            const pokemonId = urlParts[urlParts.length - 2];
            const imgUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemonId}.png`;
            
            chain.push({ name: pokemonName, img: imgUrl });
            node = node.evolves_to[0]; // Solo tomamos la primera rama para simplificar
        } while (node);

        evoContent.innerHTML = chain.map(p => `
            <div class="evo-item" onclick="loadPokemon('${p.name}'); evoModal.classList.add('hidden')">
                <img src="${p.img}" alt="${p.name}">
                <div>${p.name}</div>
            </div>
        `).join('<div style="font-size:20px;">→</div>');

    } catch (err) {
        evoContent.textContent = "Error cargando evoluciones.";
        console.error(err);
    }
}

// Event Listeners
prevBtn.addEventListener('click', () => loadPokemon(currentId - 1));
nextBtn.addEventListener('click', () => loadPokemon(currentId + 1));
randomBtn.addEventListener('click', () => loadPokemon(Math.floor(Math.random() * MAX_POKEMON_ID) + 1));
evoBtn.addEventListener('click', showEvolutionChain);
modalClose.addEventListener('click', () => evoModal.classList.add('hidden'));
evoModal.addEventListener('click', (e) => { if(e.target === evoModal) evoModal.classList.add('hidden'); });

// Teclado
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') loadPokemon(currentId - 1);
    if (e.key === 'ArrowRight') loadPokemon(currentId + 1);
});

// Init
loadPokemon(currentId);