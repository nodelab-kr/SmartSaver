(function (global) {
  const MOOD_QUOTES = {
    before_work: [
      "아직 출근 전... 5분만 더 자고 싶다 💤",
      "오늘도 무사히 출근할 수 있을까...?",
      "이불 밖은 위험한데... 슬슬 준비해야지!",
      "출근 전 마지막 평화로운 시간 ☁️"
    ],
    morning: [
      "카페인 수혈 중... 오전만 잘 버텨보자! ☕",
      "오늘 할 일은... 일단 퇴근 생각부터!",
      "아직 오전이라니 믿을 수 없어... 힘내자!",
      "모닝 커피 한 잔이면 반은 성공이야 ✨"
    ],
    pre_lunch: [
      "오늘 점심 뭐 먹지?! 배꼽시계 발동! 🍱",
      "점심 메뉴 고르는 게 제일 중요한 업무지!",
      "조금만 더 버티면 꿀맛 점심시간이다! ✨",
      "머릿속 90%가 점심 메뉴로 가득 찼어 🤤"
    ],
    lunch: [
      "꿀맛 점심시간! 든든하게 먹고 충전 완료 😋",
      "식곤증 오기 전에 가볍게 산책 어때요? 🎵",
      "점심시간은 왜 이렇게 빛의 속도로 갈까...",
      "맛있게 먹고 오후도 가볍게 넘겨보자!"
    ],
    afternoon: [
      "오후 3시 고비 돌파 중... 당 충전 필요! 🍫",
      "조금만 더! 퇴근 게이지가 차오르고 있어 💻",
      "기지개 한 번 쭉~ 펴고 다시 파이팅!",
      "집에 가고 싶다... 이미 집에 있지만 더 격렬하게 가고 싶다"
    ],
    almost_done: [
      "퇴근까지 얼마 안 남았다! 가방 챙겨!! 🎒",
      "마무리 정리 시작! 퇴근 준비 완료 ⚡",
      "시계 초침아 제발 조금만 더 빨리 돌아줘!",
      "거의 다 왔어!! 오늘 하루 정말 고생했어 🔥"
    ],
    after_work: [
      "퇴근 시간 돌파!! 지금 당장 PC 끄고 퇴근하세요 🎉",
      "오늘도 정말 고생 많았어요! 푹 쉬세요 😎",
      "아직 자리라면... 혹시 야근 중? 얼른 마무리하고 가요!",
      "퇴근은 권리다! 자유를 만끽할 시간 ✨"
    ],
    weekend: [
      "주말이다!! 회사 생각 절대 금지 🛋️",
      "알람 없는 아침, 이게 바로 행복이지 ✨",
      "오늘의 업무: 푹 쉬기, 맛있는 거 먹기 🎉",
      "충분히 쉬어야 다음 주도 버틸 수 있어!"
    ]
  };

  const SPECIAL_QUOTES = {
    1: "이상해씨처럼 광합성하면서 여유롭게 버텨보자 🌿",
    4: "파이리의 꼬리 불꽃처럼 퇴근 의지도 활활 타오르는 중! 🔥",
    6: "리자몽 타고 하늘 날아서 퇴근하고 싶다 🐉🔥",
    7: "꼬부기 물대포로 피로 싹 날려버려! 💧",
    25: "피카피카! 백만볼트 충전해서 퇴근 가즈아 ⚡",
    39: "푸린의 노래 듣기 전에 얼른 정신 차려요... 졸음 주의 🎤💤",
    52: "나옹의 고양이돈받기 발동! 월급날까지 파이팅 🪙",
    54: "고라파덕처럼 머리 아플 땐 잠깐 스트레칭 어때요? 🌀",
    79: "야돈 모드 ON... 퇴근 생각은 느긋하게 하자 🫧",
    94: "퇴근 종 치면 팬텀처럼 그림자 속으로 사라질 거야 👻",
    129: "잉어킹처럼 튀어오르다 보면 언젠가 퇴근의 날이 온다! 🐟",
    130: "야근 시키면 갸라도스 파괴광선 나간다...! 🌊",
    131: "라프라스 등 타고 집으로 순항하고 싶다 🌊✨",
    132: "메타몽... 퇴근하고 침대 젤리로 변신할 거야 🟣",
    133: "브이브이! 오늘 퇴근하면 행복 모드로 진화할래 ✨",
    143: "잠만보처럼 배부르게 먹고 푹 자고 싶다... 😴",
    149: "망나뇽급 스피드로 업무 끝내고 퇴근하자! 🐉",
    150: "뮤츠의 염동력으로 퇴근 시간을 앞당기는 중... 🔮",
    151: "전설의 뮤를 만났으니 오늘 퇴근 운이 대박일 거야! ✨"
  };

  const TYPE_QUOTES = {
    electric: "찌릿찌릿! 전기 충전 완료, 퇴근까지 풀파워 ⚡",
    fire: "열정 풀충전! 하지만 퇴근 본능은 못 참지 🔥",
    water: "시원하게 업무 마무리하고 퇴근 파도 타자 🌊",
    grass: "느긋하게 숨 고르며 오늘도 무사 완주! 🌿",
    psychic: "초능력으로 시계 바늘을 6시로 돌리는 중... 🔮",
    ghost: "퇴근 시간 되면 유령처럼 1초 만에 사라질 예정 👻",
    dragon: "드래곤급 기세로 남은 업무 단숨에 돌파! 🐉",
    ice: "아이스 커피처럼 쿨하게 오늘 하루 넘겨보자 ❄️",
    fighting: "지치지 않는 격투 정신으로 퇴근까지 원투 펀치! 🥊",
    fairy: "반짝반짝 퇴근 요정이 오늘을 응원하고 있어요 🎀",
    flying: "퇴근하자마자 하늘 높이 날아갈 기세! 🪽"
  };

  function getPropSvg(mood) {
    switch (mood) {
      case "before_work":
        return `
          <g class="prop-zzz">
            <text x="148" y="54" font-size="20" font-weight="800" fill="#93c5fd">Z</text>
            <text x="164" y="38" font-size="15" font-weight="800" fill="#bfdbfe">z</text>
            <text x="176" y="25" font-size="12" font-weight="800" fill="#dbeafe">z</text>
          </g>`;
      case "morning":
        return `
          <g class="prop-coffee" transform="translate(144, 146) scale(0.95)">
            <path d="M 8 -6 Q 11 -14 8 -20" fill="none" stroke="#e2e8f0" stroke-width="2.6" stroke-linecap="round" class="steam-1"/>
            <path d="M 18 -8 Q 21 -16 18 -23" fill="none" stroke="#e2e8f0" stroke-width="2.6" stroke-linecap="round" class="steam-2"/>
            <rect x="2" y="0" width="26" height="24" rx="5" fill="#ffffff" stroke="#334155" stroke-width="2.5"/>
            <path d="M 28 5 C 36 5, 36 18, 28 18" fill="none" stroke="#334155" stroke-width="2.5"/>
            <rect x="6" y="4" width="18" height="6" rx="2" fill="#92400e"/>
            <circle cx="15" cy="16" r="3" fill="#f59e0b"/>
          </g>`;
      case "pre_lunch":
        return `
          <g class="prop-sparkle">
            <path d="M 168 38 L 171 48 L 181 51 L 171 54 L 168 64 L 165 54 L 155 51 L 165 48 Z" fill="#fde047"/>
            <path d="M 32 48 L 34 55 L 41 57 L 34 59 L 32 66 L 30 59 L 23 57 L 30 55 Z" fill="#fde047"/>
          </g>`;
      case "lunch":
        return `
          <g class="prop-music">
            <text x="154" y="50" font-size="24" font-weight="800" fill="#f472b6">♪</text>
            <text x="24" y="60" font-size="20" font-weight="800" fill="#fbbf24">♫</text>
          </g>`;
      case "afternoon":
        return `
          <g class="prop-sweat">
            <path d="M 162 42 C 162 42, 171 55, 167 62 C 163 66, 157 66, 156 60 C 155 54, 162 42, 162 42 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.6"/>
          </g>
          <g class="prop-laptop" transform="translate(114, 158) scale(0.82)">
            <rect x="0" y="0" width="88" height="30" rx="6" fill="#cbd5e1" stroke="#334155" stroke-width="2.6"/>
            <rect x="6" y="6" width="76" height="18" rx="3" fill="#0f172a"/>
            <line x1="14" y1="12" x2="48" y2="12" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
            <line x1="14" y1="18" x2="64" y2="18" stroke="#a78bfa" stroke-width="2.5" stroke-linecap="round"/>
          </g>`;
      case "almost_done":
        return `
          <g class="prop-hype">
            <path d="M 164 28 L 154 47 L 164 47 L 158 64 L 177 42 L 166 42 Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.5"/>
            <path d="M 34 40 L 28 53 L 35 53 L 31 65 L 44 49 L 37 49 Z" fill="#fb923c" stroke="#c2410c" stroke-width="1.2"/>
          </g>`;
      case "after_work":
      case "weekend":
        return `
          <g class="prop-party">
            <circle cx="28" cy="40" r="5.5" fill="#f43f5e"/>
            <circle cx="172" cy="38" r="6" fill="#38bdf8"/>
            <rect x="156" y="62" width="8.5" height="8.5" rx="2" fill="#facc15" transform="rotate(25 160 66)"/>
            <rect x="34" y="66" width="7.5" height="7.5" rx="2" fill="#4ade80" transform="rotate(-20 38 70)"/>
            <path d="M 160 18 L 163 26 L 171 29 L 163 32 L 160 40 L 157 32 L 149 29 L 157 26 Z" fill="#fde047"/>
          </g>`;
      default:
        return "";
    }
  }

  function legacyCharToId(ch) {
    if (ch === "eevee") return 133;
    if (ch === "ditto") return 132;
    return 25;
  }

  let sessionRandomId = 0;

  function resolvePokemonId(config) {
    const pokedex = global.SmartSaverPokedex;
    if (!pokedex) return 25;
    if (config && (config.characterMode === "random" || config.characterMode === "hourly")) {
      if (!sessionRandomId) {
        const injected = parseInt(global.__SMARTSAVER_SESSION_POKEMON_ID__, 10);
        sessionRandomId = (injected >= 1 && injected <= 151) ? injected : pokedex.getRandomId();
      }
      return sessionRandomId;
    }
    const rawId = config && config.pokemonId ? config.pokemonId : legacyCharToId(config && config.character);
    return pokedex.getById(rawId).id;
  }

  function renderCharacter(pokemonId, mood) {
    const pokedex = global.SmartSaverPokedex;
    const p = pokedex ? pokedex.getById(pokemonId) : { id: 25, name: "피카츄", types: ["electric"] };
    const urls = pokedex
      ? pokedex.getSpriteUrls(p.id)
      : {
          local: "assets/pokemon/pixel/25.gif",
          remote: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/25.gif"
        };

    return `
      <div class="poke-stage style-pixel mood-${mood}" data-pokemon-id="${p.id}">
        <img
          class="poke-img"
          src="${urls.local}"
          data-fallback="${urls.remote}"
          alt="${p.name}"
          draggable="false"
          onerror="if(!this.dataset.tried){this.dataset.tried='1';this.src=this.dataset.fallback;}"
        />
        <svg viewBox="0 0 200 200" class="poke-prop-overlay mood-${mood}" aria-hidden="true">
          ${getPropSvg(mood)}
        </svg>
      </div>`;
  }

  function getRandomQuote(mood, dayOfWeek, isPayday, pokemonId) {
    if (isPayday && mood !== "weekend") {
      return "오늘은 기다리던 월급날!! 통장 로그인 가즈아 🤑💸";
    }
    const base = MOOD_QUOTES[mood] || MOOD_QUOTES.morning;
    const pool = base.slice();

    const pokedex = global.SmartSaverPokedex;
    const p = pokedex ? pokedex.getById(pokemonId) : null;

    if (p && mood !== "before_work" && mood !== "weekend") {
      if (SPECIAL_QUOTES[p.id]) {
        pool.push(SPECIAL_QUOTES[p.id]);
      } else if (p.types && p.types.length > 0 && TYPE_QUOTES[p.types[0]]) {
        pool.push(TYPE_QUOTES[p.types[0]]);
      }
      pool.push(p.name + "도 퇴근 카운트다운 응원 중! ✨");
    }

    if (dayOfWeek === 1 && (mood === "morning" || mood === "afternoon")) {
      pool.push("월요병 주의보 발령 🫠 오늘만 넘기면 반은 성공!");
    } else if (dayOfWeek === 3 && mood === "afternoon") {
      pool.push("수요일 고비 돌파 중! 이번 주도 벌써 절반 왔어요 💪");
    } else if (dayOfWeek === 5 && mood !== "before_work") {
      pool.push("오늘은 신나는 불금!! 🔥 퇴근 후가 기다린다!");
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  global.SmartSaverCharacters = {
    resolvePokemonId: resolvePokemonId,
    render: renderCharacter,
    getRandomQuote: getRandomQuote
  };
})(window);
