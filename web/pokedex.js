(function (global) {
  const TYPE_META = {
    grass:    { ko: "풀",     emoji: "🌿", color: "#4ade80" },
    fire:     { ko: "불꽃",   emoji: "🔥", color: "#fb923c" },
    water:    { ko: "물",     emoji: "💧", color: "#38bdf8" },
    electric: { ko: "전기",   emoji: "⚡", color: "#facc15" },
    normal:   { ko: "노말",   emoji: "⭐", color: "#cbd5e1" },
    poison:   { ko: "독",     emoji: "☠️", color: "#c084fc" },
    flying:   { ko: "비행",   emoji: "🪽", color: "#93c5fd" },
    bug:      { ko: "벌레",   emoji: "🐛", color: "#a3e635" },
    ground:   { ko: "땅",     emoji: "🏜️", color: "#eab308" },
    fairy:    { ko: "페어리", emoji: "🎀", color: "#f472b6" },
    fighting: { ko: "격투",   emoji: "🥊", color: "#f87171" },
    psychic:  { ko: "에스퍼", emoji: "🔮", color: "#f472b6" },
    rock:     { ko: "바위",   emoji: "🪨", color: "#d6b87c" },
    steel:    { ko: "강철",   emoji: "⚙️", color: "#94a3b8" },
    ice:      { ko: "얼음",   emoji: "❄️", color: "#67e8f9" },
    ghost:    { ko: "고스트", emoji: "👻", color: "#a78bfa" },
    dragon:   { ko: "드래곤", emoji: "🐉", color: "#818cf8" }
  };

  // 1세대 전국 도감 #001 ~ #151 (공식 한국어명 & 타입)
  const POKEDEX_GEN1 = [
    { id: 1, name: "이상해씨", en: "Bulbasaur", types: ["grass", "poison"] },
    { id: 2, name: "이상해풀", en: "Ivysaur", types: ["grass", "poison"] },
    { id: 3, name: "이상해꽃", en: "Venusaur", types: ["grass", "poison"] },
    { id: 4, name: "파이리", en: "Charmander", types: ["fire"] },
    { id: 5, name: "리자드", en: "Charmeleon", types: ["fire"] },
    { id: 6, name: "리자몽", en: "Charizard", types: ["fire", "flying"] },
    { id: 7, name: "꼬부기", en: "Squirtle", types: ["water"] },
    { id: 8, name: "어니부기", en: "Wartortle", types: ["water"] },
    { id: 9, name: "거북왕", en: "Blastoise", types: ["water"] },
    { id: 10, name: "캐터피", en: "Caterpie", types: ["bug"] },
    { id: 11, name: "단데기", en: "Metapod", types: ["bug"] },
    { id: 12, name: "버터플", en: "Butterfree", types: ["bug", "flying"] },
    { id: 13, name: "뿔충이", en: "Weedle", types: ["bug", "poison"] },
    { id: 14, name: "딱충이", en: "Kakuna", types: ["bug", "poison"] },
    { id: 15, name: "독침붕", en: "Beedrill", types: ["bug", "poison"] },
    { id: 16, name: "구구", en: "Pidgey", types: ["normal", "flying"] },
    { id: 17, name: "피죤", en: "Pidgeotto", types: ["normal", "flying"] },
    { id: 18, name: "피죤투", en: "Pidgeot", types: ["normal", "flying"] },
    { id: 19, name: "꼬렛", en: "Rattata", types: ["normal"] },
    { id: 20, name: "레트라", en: "Raticate", types: ["normal"] },
    { id: 21, name: "깨비참", en: "Spearow", types: ["normal", "flying"] },
    { id: 22, name: "깨비드릴조", en: "Fearow", types: ["normal", "flying"] },
    { id: 23, name: "아보", en: "Ekans", types: ["poison"] },
    { id: 24, name: "아보크", en: "Arbok", types: ["poison"] },
    { id: 25, name: "피카츄", en: "Pikachu", types: ["electric"] },
    { id: 26, name: "라이츄", en: "Raichu", types: ["electric"] },
    { id: 27, name: "모래두지", en: "Sandshrew", types: ["ground"] },
    { id: 28, name: "고지", en: "Sandslash", types: ["ground"] },
    { id: 29, name: "니드런♀", en: "Nidoran♀", types: ["poison"] },
    { id: 30, name: "니드리나", en: "Nidorina", types: ["poison"] },
    { id: 31, name: "니드퀸", en: "Nidoqueen", types: ["poison", "ground"] },
    { id: 32, name: "니드런♂", en: "Nidoran♂", types: ["poison"] },
    { id: 33, name: "니드리노", en: "Nidorino", types: ["poison"] },
    { id: 34, name: "니드킹", en: "Nidoking", types: ["poison", "ground"] },
    { id: 35, name: "삐삐", en: "Clefairy", types: ["fairy"] },
    { id: 36, name: "픽시", en: "Clefable", types: ["fairy"] },
    { id: 37, name: "식스테일", en: "Vulpix", types: ["fire"] },
    { id: 38, name: "나인테일", en: "Ninetales", types: ["fire"] },
    { id: 39, name: "푸린", en: "Jigglypuff", types: ["normal", "fairy"] },
    { id: 40, name: "푸크린", en: "Wigglytuff", types: ["normal", "fairy"] },
    { id: 41, name: "주뱃", en: "Zubat", types: ["poison", "flying"] },
    { id: 42, name: "골뱃", en: "Golbat", types: ["poison", "flying"] },
    { id: 43, name: "뚜벅쵸", en: "Oddish", types: ["grass", "poison"] },
    { id: 44, name: "냄새꼬", en: "Gloom", types: ["grass", "poison"] },
    { id: 45, name: "라플레시아", en: "Vileplume", types: ["grass", "poison"] },
    { id: 46, name: "파라스", en: "Paras", types: ["bug", "grass"] },
    { id: 47, name: "파라섹트", en: "Parasect", types: ["bug", "grass"] },
    { id: 48, name: "콘팡", en: "Venonat", types: ["bug", "poison"] },
    { id: 49, name: "도나리", en: "Venomoth", types: ["bug", "poison"] },
    { id: 50, name: "디그다", en: "Diglett", types: ["ground"] },
    { id: 51, name: "닥트리오", en: "Dugtrio", types: ["ground"] },
    { id: 52, name: "나옹", en: "Meowth", types: ["normal"] },
    { id: 53, name: "페르시온", en: "Persian", types: ["normal"] },
    { id: 54, name: "고라파덕", en: "Psyduck", types: ["water"] },
    { id: 55, name: "골덕", en: "Golduck", types: ["water"] },
    { id: 56, name: "망키", en: "Mankey", types: ["fighting"] },
    { id: 57, name: "성원숭", en: "Primeape", types: ["fighting"] },
    { id: 58, name: "가디", en: "Growlithe", types: ["fire"] },
    { id: 59, name: "윈디", en: "Arcanine", types: ["fire"] },
    { id: 60, name: "발챙이", en: "Poliwag", types: ["water"] },
    { id: 61, name: "슈륙챙이", en: "Poliwhirl", types: ["water"] },
    { id: 62, name: "강챙이", en: "Poliwrath", types: ["water", "fighting"] },
    { id: 63, name: "캐이시", en: "Abra", types: ["psychic"] },
    { id: 64, name: "윤겔라", en: "Kadabra", types: ["psychic"] },
    { id: 65, name: "후딘", en: "Alakazam", types: ["psychic"] },
    { id: 66, name: "알통몬", en: "Machop", types: ["fighting"] },
    { id: 67, name: "근육몬", en: "Machoke", types: ["fighting"] },
    { id: 68, name: "괴력몬", en: "Machamp", types: ["fighting"] },
    { id: 69, name: "모다피", en: "Bellsprout", types: ["grass", "poison"] },
    { id: 70, name: "우츠동", en: "Weepinbell", types: ["grass", "poison"] },
    { id: 71, name: "우츠보트", en: "Victreebel", types: ["grass", "poison"] },
    { id: 72, name: "왕눈해", en: "Tentacool", types: ["water", "poison"] },
    { id: 73, name: "독파리", en: "Tentacruel", types: ["water", "poison"] },
    { id: 74, name: "꼬마돌", en: "Geodude", types: ["rock", "ground"] },
    { id: 75, name: "데구리", en: "Graveler", types: ["rock", "ground"] },
    { id: 76, name: "딱구리", en: "Golem", types: ["rock", "ground"] },
    { id: 77, name: "포니타", en: "Ponyta", types: ["fire"] },
    { id: 78, name: "날쌩마", en: "Rapidash", types: ["fire"] },
    { id: 79, name: "야돈", en: "Slowpoke", types: ["water", "psychic"] },
    { id: 80, name: "야도란", en: "Slowbro", types: ["water", "psychic"] },
    { id: 81, name: "코일", en: "Magnemite", types: ["electric", "steel"] },
    { id: 82, name: "레어코일", en: "Magneton", types: ["electric", "steel"] },
    { id: 83, name: "파오리", en: "Farfetch’d", types: ["normal", "flying"] },
    { id: 84, name: "두두", en: "Doduo", types: ["normal", "flying"] },
    { id: 85, name: "두트리오", en: "Dodrio", types: ["normal", "flying"] },
    { id: 86, name: "쥬쥬", en: "Seel", types: ["water"] },
    { id: 87, name: "쥬레곤", en: "Dewgong", types: ["water", "ice"] },
    { id: 88, name: "질퍽이", en: "Grimer", types: ["poison"] },
    { id: 89, name: "질뻐기", en: "Muk", types: ["poison"] },
    { id: 90, name: "셀러", en: "Shellder", types: ["water"] },
    { id: 91, name: "파르셀", en: "Cloyster", types: ["water", "ice"] },
    { id: 92, name: "고오스", en: "Gastly", types: ["ghost", "poison"] },
    { id: 93, name: "고우스트", en: "Haunter", types: ["ghost", "poison"] },
    { id: 94, name: "팬텀", en: "Gengar", types: ["ghost", "poison"] },
    { id: 95, name: "롱스톤", en: "Onix", types: ["rock", "ground"] },
    { id: 96, name: "슬리프", en: "Drowzee", types: ["psychic"] },
    { id: 97, name: "슬리퍼", en: "Hypno", types: ["psychic"] },
    { id: 98, name: "크랩", en: "Krabby", types: ["water"] },
    { id: 99, name: "킹크랩", en: "Kingler", types: ["water"] },
    { id: 100, name: "찌리리공", en: "Voltorb", types: ["electric"] },
    { id: 101, name: "붐볼", en: "Electrode", types: ["electric"] },
    { id: 102, name: "아라리", en: "Exeggcute", types: ["grass", "psychic"] },
    { id: 103, name: "나시", en: "Exeggutor", types: ["grass", "psychic"] },
    { id: 104, name: "탕구리", en: "Cubone", types: ["ground"] },
    { id: 105, name: "텅구리", en: "Marowak", types: ["ground"] },
    { id: 106, name: "시라소몬", en: "Hitmonlee", types: ["fighting"] },
    { id: 107, name: "홍수몬", en: "Hitmonchan", types: ["fighting"] },
    { id: 108, name: "내루미", en: "Lickitung", types: ["normal"] },
    { id: 109, name: "또가스", en: "Koffing", types: ["poison"] },
    { id: 110, name: "또도가스", en: "Weezing", types: ["poison"] },
    { id: 111, name: "뿔카노", en: "Rhyhorn", types: ["ground", "rock"] },
    { id: 112, name: "코뿌리", en: "Rhydon", types: ["ground", "rock"] },
    { id: 113, name: "럭키", en: "Chansey", types: ["normal"] },
    { id: 114, name: "덩쿠리", en: "Tangela", types: ["grass"] },
    { id: 115, name: "캥카", en: "Kangaskhan", types: ["normal"] },
    { id: 116, name: "쏘드라", en: "Horsea", types: ["water"] },
    { id: 117, name: "시드라", en: "Seadra", types: ["water"] },
    { id: 118, name: "콘치", en: "Goldeen", types: ["water"] },
    { id: 119, name: "왕콘치", en: "Seaking", types: ["water"] },
    { id: 120, name: "별가사리", en: "Staryu", types: ["water"] },
    { id: 121, name: "아쿠스타", en: "Starmie", types: ["water", "psychic"] },
    { id: 122, name: "마임맨", en: "Mr. Mime", types: ["psychic", "fairy"] },
    { id: 123, name: "스라크", en: "Scyther", types: ["bug", "flying"] },
    { id: 124, name: "루주라", en: "Jynx", types: ["ice", "psychic"] },
    { id: 125, name: "에레브", en: "Electabuzz", types: ["electric"] },
    { id: 126, name: "마그마", en: "Magmar", types: ["fire"] },
    { id: 127, name: "쁘사이저", en: "Pinsir", types: ["bug"] },
    { id: 128, name: "켄타로스", en: "Tauros", types: ["normal"] },
    { id: 129, name: "잉어킹", en: "Magikarp", types: ["water"] },
    { id: 130, name: "갸라도스", en: "Gyarados", types: ["water", "flying"] },
    { id: 131, name: "라프라스", en: "Lapras", types: ["water", "ice"] },
    { id: 132, name: "메타몽", en: "Ditto", types: ["normal"] },
    { id: 133, name: "이브이", en: "Eevee", types: ["normal"] },
    { id: 134, name: "샤미드", en: "Vaporeon", types: ["water"] },
    { id: 135, name: "쥬피썬더", en: "Jolteon", types: ["electric"] },
    { id: 136, name: "부스터", en: "Flareon", types: ["fire"] },
    { id: 137, name: "폴리곤", en: "Porygon", types: ["normal"] },
    { id: 138, name: "암나이트", en: "Omanyte", types: ["rock", "water"] },
    { id: 139, name: "암스타", en: "Omastar", types: ["rock", "water"] },
    { id: 140, name: "투구", en: "Kabuto", types: ["rock", "water"] },
    { id: 141, name: "투구푸스", en: "Kabutops", types: ["rock", "water"] },
    { id: 142, name: "프테라", en: "Aerodactyl", types: ["rock", "flying"] },
    { id: 143, name: "잠만보", en: "Snorlax", types: ["normal"] },
    { id: 144, name: "프리져", en: "Articuno", types: ["ice", "flying"] },
    { id: 145, name: "썬더", en: "Zapdos", types: ["electric", "flying"] },
    { id: 146, name: "파이어", en: "Moltres", types: ["fire", "flying"] },
    { id: 147, name: "미뇽", en: "Dratini", types: ["dragon"] },
    { id: 148, name: "신뇽", en: "Dragonair", types: ["dragon"] },
    { id: 149, name: "망나뇽", en: "Dragonite", types: ["dragon", "flying"] },
    { id: 150, name: "뮤츠", en: "Mewtwo", types: ["psychic"] },
    { id: 151, name: "뮤", en: "Mew", types: ["psychic"] }
  ];

  const BY_ID = {};
  POKEDEX_GEN1.forEach(function (p) { BY_ID[p.id] = p; });

  function pad3(id) {
    var s = String(id);
    while (s.length < 3) s = "0" + s;
    return s;
  }

  function getById(id) {
    var num = parseInt(id, 10);
    if (BY_ID[num]) return BY_ID[num];
    return BY_ID[25];
  }

  function getRandomId(excludeId) {
    var pick = Math.floor(Math.random() * POKEDEX_GEN1.length) + 1;
    if (excludeId && pick === excludeId) {
      pick = (pick % POKEDEX_GEN1.length) + 1;
    }
    return pick;
  }

  function getSpriteUrls(id) {
    var num = getById(id).id;
    return {
      local: "assets/pokemon/pixel/" + num + ".gif",
      remote: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/" + num + ".gif"
    };
  }

  global.SmartSaverPokedex = {
    LIST: POKEDEX_GEN1,
    TYPE_META: TYPE_META,
    pad3: pad3,
    getById: getById,
    getRandomId: getRandomId,
    getSpriteUrls: getSpriteUrls
  };
})(window);
