(function (global) {
  // 대한민국 법정 공휴일 (음력 명절 및 임기만료 선거일, 2025~2030)
  // 양력 고정 공휴일 + 대체공휴일법(2026년 노동절·제헌절 공휴일 확대 포함)은 연도별로 자동 계산됩니다.
  const YEAR_DATA = {
    2025: {
      seollal: "2025-01-29",
      buddha: "2025-05-05",
      chuseok: "2025-10-06",
      extra: {}
    },
    2026: {
      seollal: "2026-02-17",
      buddha: "2026-05-24",
      chuseok: "2026-09-25",
      extra: {
        "2026-06-03": "지방선거일"
      }
    },
    2027: {
      seollal: "2027-02-07",
      buddha: "2027-05-13",
      chuseok: "2027-09-15",
      extra: {}
    },
    2028: {
      seollal: "2028-01-27",
      buddha: "2028-05-02",
      chuseok: "2028-10-03",
      extra: {
        "2028-04-12": "국회의원선거일"
      }
    },
    2029: {
      seollal: "2029-02-13",
      buddha: "2029-05-20",
      chuseok: "2029-09-22",
      extra: {}
    },
    2030: {
      seollal: "2030-02-03",
      buddha: "2030-05-09",
      chuseok: "2030-09-12",
      extra: {}
    }
  };

  const yearCache = {};

  function pad2(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function toKey(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function fromKey(key) {
    const p = key.split("-");
    return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
  }

  function addDays(d, days) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
  }

  function buildYearHolidays(year) {
    if (yearCache[year]) return yearCache[year];

    const entriesByKey = {};
    const groupLastDate = {};

    function addEntry(key, name, substRule, groupId) {
      if (!entriesByKey[key]) entriesByKey[key] = [];
      entriesByKey[key].push({
        name: name,
        substRule: substRule || "none",
        groupId: groupId || null
      });
    }

    // 1. 양력 고정 공휴일
    addEntry(year + "-01-01", "신정", "none");
    addEntry(year + "-03-01", "삼일절", "weekend_or_overlap");
    if (year >= 2026) {
      addEntry(year + "-05-01", "노동절", "weekend_or_overlap");
    }
    addEntry(year + "-05-05", "어린이날", "weekend_or_overlap");
    addEntry(year + "-06-06", "현충일", "none");
    if (year >= 2026) {
      addEntry(year + "-07-17", "제헌절", "weekend_or_overlap");
    }
    addEntry(year + "-08-15", "광복절", "weekend_or_overlap");
    addEntry(year + "-10-03", "개천절", "weekend_or_overlap");
    addEntry(year + "-10-09", "한글날", "weekend_or_overlap");
    addEntry(year + "-12-25", "성탄절", "weekend_or_overlap");

    // 2. 음력 명절 및 선거일
    const data = YEAR_DATA[year];
    if (data) {
      if (data.seollal) {
        const main = fromKey(data.seollal);
        const prev = addDays(main, -1);
        const next = addDays(main, 1);
        addEntry(toKey(prev), "설날 연휴", "sunday_or_overlap", "seollal");
        addEntry(toKey(main), "설날", "sunday_or_overlap", "seollal");
        addEntry(toKey(next), "설날 연휴", "sunday_or_overlap", "seollal");
        groupLastDate.seollal = next;
      }
      if (data.buddha) {
        addEntry(data.buddha, "부처님오신날", "weekend_or_overlap");
      }
      if (data.chuseok) {
        const main = fromKey(data.chuseok);
        const prev = addDays(main, -1);
        const next = addDays(main, 1);
        addEntry(toKey(prev), "추석 연휴", "sunday_or_overlap", "chuseok");
        addEntry(toKey(main), "추석", "sunday_or_overlap", "chuseok");
        addEntry(toKey(next), "추석 연휴", "sunday_or_overlap", "chuseok");
        groupLastDate.chuseok = next;
      }
      if (data.extra) {
        Object.keys(data.extra).forEach(function (k) {
          addEntry(k, data.extra[k], "none");
        });
      }
    }

    // 3. 기본 공휴일 맵 생성
    const holidayMap = {};
    const sortedKeys = Object.keys(entriesByKey).sort();
    sortedKeys.forEach(function (k) {
      holidayMap[k] = entriesByKey[k].map(function (e) { return e.name; }).join("·");
    });

    // 4. 대체공휴일 자동 산출
    function addSubstituteAfter(startDate) {
      let cur = addDays(startDate, 1);
      while (cur.getDay() === 0 || cur.getDay() === 6 || holidayMap[toKey(cur)]) {
        cur = addDays(cur, 1);
      }
      holidayMap[toKey(cur)] = "대체공휴일";
    }

    const groupTriggered = {};
    sortedKeys.forEach(function (k) {
      const entries = entriesByKey[k];
      const d = fromKey(k);
      const dow = d.getDay();

      if (entries.length > 1) {
        // 다른 공휴일과 중복되는 경우
        const groupEntry = entries.find(function (e) { return !!e.groupId; });
        if (groupEntry) {
          if (!groupTriggered[groupEntry.groupId]) {
            groupTriggered[groupEntry.groupId] = true;
            addSubstituteAfter(groupLastDate[groupEntry.groupId]);
          }
        } else {
          const eligible = entries.some(function (e) { return e.substRule === "weekend_or_overlap"; });
          if (eligible) {
            addSubstituteAfter(d);
          }
        }
      } else {
        const entry = entries[0];
        if (entry.substRule === "weekend_or_overlap") {
          if (dow === 0 || dow === 6) {
            addSubstituteAfter(d);
          }
        } else if (entry.substRule === "sunday_or_overlap") {
          if (dow === 0 && !groupTriggered[entry.groupId]) {
            groupTriggered[entry.groupId] = true;
            addSubstituteAfter(groupLastDate[entry.groupId]);
          }
        }
      }
    });

    yearCache[year] = holidayMap;
    return holidayMap;
  }

  function getHolidayName(date) {
    const map = buildYearHolidays(date.getFullYear());
    return map[toKey(date)] || null;
  }

  function isPublicHoliday(date) {
    return !!getHolidayName(date);
  }

  function isBankHoliday(date, checkHolidays) {
    const dow = date.getDay();
    if (dow === 0 || dow === 6) return true;
    return checkHolidays ? isPublicHoliday(date) : false;
  }

  global.SmartSaverHolidays = {
    getHolidayName: getHolidayName,
    isPublicHoliday: isPublicHoliday,
    isBankHoliday: isBankHoliday,
    getYearMap: buildYearHolidays
  };
})(window);
