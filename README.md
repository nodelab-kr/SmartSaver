# 🐾 스마트세이버 (SmartSaver)

귀여운 1세대 포켓몬 151마리(움직이는 도트)가 **날짜·시간·퇴근까지 남은 시간**을 실시간으로 알려주는 Windows 커스텀 화면 보호기(**단일 포터블 `SmartSaver.exe`** + `.scr` 설치 지원)입니다.  
Windows의 **「다시 시작할 때 로그온 화면 표시」** 및 **즉시 잠금 단축키(`Ctrl + Alt + 0`)**를 지원해 자리 비움 시 잠금 화면처럼 안전하게 사용할 수 있습니다.

> ⚠️ **비공식 무료·비상업적 팬 프로젝트입니다.** 포켓몬 관련 이미지 및 명칭의 모든 권리는 Nintendo / Creatures Inc. / GAME FREAK inc. / The Pokémon Company에 있습니다. 자세한 내용은 하단 [저작권 및 라이선스 고지](#-라이선스-및-저작권-고지)를 참고해 주세요.

## 📸 스크린샷

| 코지 다크 (오전 근무 중) | 퇴근 노을 (퇴근 임박) |
| :---: | :---: |
| ![코지 다크 - 피카츄](screenshots/01-pikachu-dark.png) | ![퇴근 노을 - 리자몽](screenshots/02-charizard-sunset.png) |

| 파스텔 크림 (점심시간) | 네온 사이버 (퇴근 완료) |
| :---: | :---: |
| ![파스텔 크림 - 잠만보](screenshots/03-snorlax-cream.png) | ![네온 사이버 - 팬텀](screenshots/04-gengar-neon.png) |

| 설정 화면 | 1세대 포켓몬 도감 모달 |
| :---: | :---: |
| ![설정 화면](screenshots/05-settings.png) | ![1세대 도감 모달](screenshots/07-pokedex-modal.png) |

## ✨ 주요 기능
- **단일 실행 파일 (`SmartSaver.exe`)**: WebView2 런타임 DLL과 1세대 포켓몬 151종 도트 리소스가 하나의 `.exe`에 내장되어 있어 **별도 설치 없이 더블클릭만으로 바로 실행** 가능
- **1세대 포켓몬 151종 전체 지원 (`#001 이상해씨` ~ `#151 뮤`)**:
  - **📖 도감에서 선택**: 이름(한글/영문)·도감번호 검색 및 타입 필터로 원하는 포켓몬 선택
  - **🎲 매번 랜덤 모드**: 화면 보호기가 실행될 때마다 151마리 중 새로운 포켓몬이 랜덤으로 자동 등장
  - **👾 움직이는 도트 스프라이트**: 레트로 **움직이는 도트** 151종 로컬 오프라인 내장
- **시간대별 자동 소품·모션·재치 대사 변화**: 출근 전(💤) → 오전 커피(☕) → 점심 임박(✨) → 점심시간(🎵) → 오후 열일(💻💧) → 퇴근 임박(⚡) → 퇴근 폭죽(🎉) → 주말/공휴일 모드(🛋️)
- **실시간 카운트다운 & 퇴근 게이지**: 퇴근까지 남은 시/분/초, 출근→퇴근 진행률 바, 점심까지 남은 시간, 다음 휴일(공휴일·대체공휴일 포함), 월급날 D-Day(휴일 시 직전 영업일 보정)
- **즉시 잠금 모드 (`--lock`)**: 설정 화면의 `🔒 즉시 잠금` 버튼 또는 설치 후 `Ctrl + Alt + 0`으로 즉시 실행 → 해제 시 Windows 자동 잠금(`LockWorkStation`)
- **멀티 모니터 지원 & OLED 번인 방지**: 보조 모니터 표시 방식(미니 시계 / 동일 화면 / 절전) 및 1분 주기 미세 이동

## 🚀 빠른 사용법
### 1) 무설치로 바로 실행하기 (단일 EXE)
- [최신 릴리스(Releases)](https://github.com/nodelab-kr/SmartSaver/releases/latest)에서 **`SmartSaver.exe`** 파일 하나만 다운로드해 더블클릭 → 설정·미리보기·화면보호기 설치·즉시 잠금 바로 사용
  - 명령줄 옵션: `/c` (설정), `/s` (화면 보호기 실행), `/s --lock` (즉시 잠금 실행), `--install` (화면 보호기 설치), `--uninstall` (제거)

### 2) 윈도우 기본 화면 보호기로 설치/제거하기
1. **`preview.bat`** 더블클릭 → 전체화면 미리보기 (마우스 이동 또는 아무 키로 종료)
2. **`settings.bat`** 더블클릭 → 1세대 도감 선택 / 매번 랜덤, 출퇴근/점심 시간, 월급날, 테마 설정
3. **`install.bat`** 더블클릭 → 윈도우 기본 화면 보호기로 자동 등록 + 로그온 잠금 연동 + `Ctrl + Alt + 0` 즉시 잠금 바로가기 생성
4. **`uninstall.bat`** 더블클릭 → 윈도우 화면 보호기 해제 및 깔끔하게 제거

## 🛠️ 직접 수정 후 다시 빌드하기
Visual Studio나 .NET SDK 없이 Windows 기본 C# 컴파일러(`csc.exe`)로 단일 `dist/SmartSaver.exe`가 바로 빌드됩니다.
```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

## 📁 폴더 구조
- `src/` : Windows 네이티브 호스트 & 단일 EXE 임베드 로더 (C# WinForms + Edge WebView2)
- `web/` : 화면 보호기 대시보드, 1세대 151종 도감·캐릭터(`assets/pokemon/pixel/`), 공휴일 계산, 설정 화면 (HTML/CSS/JS)
- `screenshots/` : 화면 보호기 테마 및 설정 UI 미리보기 이미지
- `dist/` : 빌드된 단일 포터블 실행 파일 `SmartSaver.exe` (빌드 시 생성)

## 📄 라이선스 및 저작권 고지

### 프로젝트 소스 코드
- 이 저장소의 자체 작성 소스 코드(`src/`, `web/*.html`, `web/*.css`, `web/*.js`, 빌드·설치 스크립트)는 [MIT License](LICENSE)를 따릅니다.

### 서드파티 에셋 및 면책 조항 (Disclaimer)
- **포켓몬 스프라이트 및 명칭**:
  - 이 프로젝트는 **비공식 무료·비상업적 팬 프로젝트**이며, Nintendo, Creatures Inc., GAME FREAK inc., The Pokémon Company와 어떠한 제휴·후원·승인 관계도 없습니다.
  - Pokémon 및 모든 포켓몬 캐릭터 명칭·스프라이트 이미지의 저작권과 상표권은 **© Nintendo / Creatures Inc. / GAME FREAK inc. / The Pokémon Company**에 있습니다.
  - 도트 스프라이트 출처: [PokeAPI/sprites](https://github.com/PokeAPI/sprites)
  - 권리자의 요청이 있을 경우 해당 에셋 또는 저장소는 즉시 삭제 조치됩니다.
- **폰트**:
  - 본 프로젝트에는 [Pretendard](https://github.com/orioncactus/pretendard) 폰트가 포함되어 있으며, **SIL Open Font License 1.1**([Pretendard-LICENSE.txt](web/assets/fonts/Pretendard-LICENSE.txt))에 따라 배포됩니다.
