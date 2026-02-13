
// URL base de la PokeAPI
const apiBase = 'https://pokeapi.co/api/v2/pokemon/';

// id actual que estamos mostrando
let currentId = 1;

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
const imageWrap = document.getElementById('imageWrap');

// campos adicionales en la nueva estructura
const pokemonIdEl = document.getElementById('pokemonId');
const pokemonHeightEl = document.getElementById('pokemonHeight');
const pokemonWeightEl = document.getElementById('pokemonWeight');
const pokemonAbilitiesEl = document.getElementById('pokemonAbilities');
const pokemonFormsEl = document.getElementById('pokemonForms');

// elementos de estadísticas
const statEls = {
	hp: { val: document.getElementById('stat-hp'), fill: document.getElementById('stat-hp-fill') },
	attack: { val: document.getElementById('stat-attack'), fill: document.getElementById('stat-attack-fill') },
	defense: { val: document.getElementById('stat-defense'), fill: document.getElementById('stat-defense-fill') },
	sp_attack: { val: document.getElementById('stat-sp-attack'), fill: document.getElementById('stat-sp-attack-fill') },
	sp_defense: { val: document.getElementById('stat-sp-defense'), fill: document.getElementById('stat-sp-defense-fill') },
	speed: { val: document.getElementById('stat-speed'), fill: document.getElementById('stat-speed-fill') },
	total: { val: document.getElementById('stat-total'), fill: document.getElementById('stat-total-fill') }
};

// Máximos para calcular el ancho relativo de las barras
const MAX_STAT = 255; // aproximado para una sola stat
const MAX_TOTAL = 780; // total máximo aproximado
const MAX_POKEMON_ID = 1010;
let currentSpeciesUrl = null;

// Petición a la API
async function fetchPokemon(id){
	try{
		const res = await fetch(apiBase + id);
		if(!res.ok) throw new Error('No encontrado');
		return await res.json();
	}catch(err){
		return null;
	}
}

// Mostrar/ocultar estado de carga: atenua imagen y desactiva botones
function setLoading(on){
	if(on){
		if(imageWrap) imageWrap.classList.add('loading');
		if(loader) loader.classList.remove('hidden');
	}else{
		if(imageWrap) imageWrap.classList.remove('loading');
		if(loader) loader.classList.add('hidden');
	}

	// desactivar botones para evitar múltiples peticiones
	const buttons = [prevBtn, nextBtn, randomBtn, evoBtn, backBtn];
	buttons.forEach(b => { if(b) b.disabled = !!on; });
}

// Actualiza la UI con los datos del pokemon
function renderPokemon(data){
	if(!data){
		pokemonName.textContent = 'No encontrado';
		pokemonTypes.textContent = '-';
		pokemonImage.src = '';
		pokemonIdEl.textContent = '#-';
		pokemonHeightEl.textContent = '-';
		pokemonWeightEl.textContent = '-';
		pokemonAbilitiesEl.innerHTML = '-';
		pokemonFormsEl.innerHTML = '-';
		Object.values(statEls).forEach(s => { if(s.val) s.val.textContent = '-'; if(s.fill) s.fill.style.width = '0%'; });
		prevBtn.disabled = true;
		nextBtn.disabled = true;
		return;
	}

	// Nombre y tipos
	const name = data.name || '-';
	const types = (data.types || []).map(t => t.type.name);
	pokemonName.textContent = name;
	pokemonTypes.innerHTML = types.map(t => `<span class="badge">${t}</span>`).join(' ');

	// Imagen
	const sprite = data.sprites?.other?.['official-artwork']?.front_default || data.sprites?.front_default || '';
	pokemonImage.src = sprite;
	pokemonImage.alt = name;

	// Datos básicos
	pokemonIdEl.textContent = `#${data.id}`;
	pokemonHeightEl.textContent = (data.height ? (data.height / 10) + ' m' : '-');
	pokemonWeightEl.textContent = (data.weight ? (data.weight / 10) + ' kg' : '-');

	// guardar url de species para la cadena de evolución
	currentSpeciesUrl = data.species?.url || null;

	// Abilities
	const abilities = (data.abilities || []).map(a => a.ability.name);
	pokemonAbilitiesEl.innerHTML = abilities.map(a => `<span class="badge">${a}</span>`).join(' ');

	// Forms
	const forms = (data.forms || []).map(f => f.name);
	pokemonFormsEl.innerHTML = forms.map(f => `<span class="badge">${f}</span>`).join(' ');

	// Stats
	const statsMap = {};
	let total = 0;
	(data.stats || []).forEach(s => {
		statsMap[s.stat.name] = s.base_stat;
		total += s.base_stat;
	});

	// asignar valores y anchos relativos
	const setStat = (key, value) => {
		const el = statEls[key];
		if(!el) return;
		el.val.textContent = value;
		const pct = Math.round((value / MAX_STAT) * 100);
		el.fill.style.width = Math.min(pct, 100) + '%';
	};

	setStat('hp', statsMap['hp'] || 0);
	setStat('attack', statsMap['attack'] || 0);
	setStat('defense', statsMap['defense'] || 0);
	setStat('sp_attack', statsMap['special-attack'] || 0);
	setStat('sp_defense', statsMap['special-defense'] || 0);
	setStat('speed', statsMap['speed'] || 0);

	// total
	statEls.total.val.textContent = total;
	statEls.total.fill.style.width = Math.min(Math.round((total / MAX_TOTAL) * 100), 100) + '%';

	// botones
	prevBtn.disabled = data.id <= 1;
	nextBtn.disabled = data.id >= MAX_POKEMON_ID;
}

// Combina fetch + render
async function loadPokemon(id){
	setLoading(true);
	try{
		const data = await fetchPokemon(id);
		if(data) currentId = data.id || id;
		renderPokemon(data);
	}finally{
		// esperar un pequeño delay para que la animación sea visible
		setTimeout(()=> setLoading(false), 200);
	}
}

// Eventos
prevBtn.addEventListener('click', ()=>{ if(currentId > 1) loadPokemon(currentId - 1); });
nextBtn.addEventListener('click', ()=>{ loadPokemon(currentId + 1); });
if(randomBtn){ randomBtn.addEventListener('click', ()=>{ loadPokemon(Math.floor(Math.random()*MAX_POKEMON_ID)+1); }); }

// Botón regresar (history.back) si es soportado
if(backBtn){ backBtn.addEventListener('click', ()=>{ try{ history.back(); }catch(e){} }); }

// Abrir modal de cadena de evolución
async function showEvolutionChain(){
	if(!currentSpeciesUrl){
		evoContent.textContent = 'No hay información de especie.';
		evoModal.classList.remove('hidden');
		return;
	}

	evoContent.textContent = 'Cargando...';
	evoModal.classList.remove('hidden');
	setLoading(true);
	try{
		const spRes = await fetch(currentSpeciesUrl);
		if(!spRes.ok) throw new Error('Especie no encontrada');
		const spData = await spRes.json();
		const evoUrl = spData.evolution_chain?.url;
		if(!evoUrl) throw new Error('No hay cadena de evolución');

		const evoRes = await fetch(evoUrl);
		if(!evoRes.ok) throw new Error('No se pudo obtener cadena');
		const evoData = await evoRes.json();

		// parsear la estructura recursiva
		const names = [];
		function traverse(node){
			if(!node) return;
			names.push(node.species.name);
			if(node.evolves_to && node.evolves_to.length){
				node.evolves_to.forEach(child => traverse(child));
			}
		}
		traverse(evoData.chain);

		// obtener imágenes mínimas para cada nombre (paralelo)
		const fetches = names.map(n => fetch(apiBase + n).then(r => r.ok ? r.json() : null).catch(()=>null));
		const results = await Promise.all(fetches);

		// construir HTML
		const html = results.map((r, idx) => {
			const nm = names[idx];
			const img = r?.sprites?.other?.['official-artwork']?.front_default || r?.sprites?.front_default || '';
			return `<div class="evo-item"><img src="${img}" alt="${nm}" /><div class="evo-name">${nm}</div></div>`;
		}).join('');

		evoContent.innerHTML = html || 'No hay evolución disponible.';
	}catch(err){
		evoContent.textContent = 'No se pudo cargar la cadena.';
	}finally{
		setTimeout(()=> setLoading(false), 200);
	}
}

if(evoBtn){ evoBtn.addEventListener('click', showEvolutionChain); }
if(modalClose){ modalClose.addEventListener('click', ()=> evoModal.classList.add('hidden')); }
// cerrar modal al clickear fuera del contenido
if(evoModal){ evoModal.addEventListener('click', (e)=>{ if(e.target === evoModal) evoModal.classList.add('hidden'); }); }

// Inicializar
document.addEventListener('DOMContentLoaded', ()=>{ loadPokemon(currentId); });

// Teclas izq/der
document.addEventListener('keydown',(e)=>{ if(e.key === 'ArrowLeft') prevBtn.click(); if(e.key === 'ArrowRight') nextBtn.click(); });

