# Фото для креативів: промпти і правила

Креатив складається з двох частин. Фото малює генератор картинок, і на фото нема жодної літери. Текст, плашку з виплатами і нижню смугу ставить код (`render.mjs`). Так кирилиця завжди без помилок, а правка тексту займає хвилину і не потребує нової генерації.

Саме так зроблені п'ять із семи креативів, які Макс запускав у рекламу. Готові приклади лежать у папці `приклади/креативи`.

## Як фото стає в макет

Постер має розмір 941×1672. Фото займає верхню частину, приблизно квадрат 941×930. Нижня третина фото плавно переходить у білий, під нею йде текст. У лівому верхньому куті стоїть маленька плашка з назвою бренду.

Звідси вимоги до фото:

- формат квадрат 1:1;
- обличчя і верх тіла у верхніх двох третинах кадру;
- нижня третина спокійна і світла: підлога або фон, без рук, обличчя і дрібних деталей;
- лівий верхній кут без важливого;
- фон світлий. Темне фото дасть різку межу з білим низом.

Якщо генератор віддав вертикальне фото, макет сам обріже його до верхньої частини. Кадр можна підправити в `creatives.json`:

- `"photoFocus": "50% 18%"` зсуває обрізку. Перше число по горизонталі, друге по вертикалі;
- або точно, як робив Макс: `"photoWidth": 1060, "photoX": -150, "photoY": -170`. Це ширина фото в пікселях макета і зсув лівого верхнього кута. Так можна наблизити дівчину, якщо вона вийшла дрібною.

Після кожного рендеру дивись на картинку очима. Обличчя не має потрапляти під білий перехід.

## Шаблон промпту

Рядки Scene, Subject, Style і Constraints взяті з промптів, якими намальовані фото запущених креативів. Рядок Composition переписаний під цей макет: в оригіналі фото робили під інший макет і потім кадрували вручну.

```text
Use case: ads-marketing
Asset type: square 1:1 advertising base photo, typography is added later in code
Primary request: fresh photorealistic premium fashion campaign photograph.
Scene/backdrop: <ОДНА велика ідея сцени, див. список нижче>
Subject: clearly adult 21-22-year-old Eastern-European/Slavic <колір волосся> creator, <одяг>, confident approachable pose; fully SFW.
Style/medium: polished magazine campaign photography, sharp flash, realistic proportions, natural skin.
Composition/framing: square; subject centered or slightly right, shown from head to mid-thigh; face in the upper third; the bottom third of the frame is calm light floor and background with no hands or details; top-left corner is clean.
Constraints: adult subject only; realistic anatomy; no written text, no letters, no logo, no watermark, no app UI, no button, no lingerie, no nudity, no sexual pose.
```

## Сцени, які спрацювали в Макса

Рядки Scene і Subject з його промптів, дослівно. Бери їх як зразок рівня деталізації. Для учня придумай свої сцени за тим самим принципом: одна велика скульптурна ідея на кадр.

1. Рожева панель (брюнетка):
   `Scene/backdrop: sculptural white studio with one bold hot-pink geometric panel.`
   `Subject: clearly adult 21-year-old Eastern-European/Slavic brunette in a fitted hot-pink T-shirt and tailored high-waisted white shorts, confident three-quarter-body pose; fully SFW.`
   `Style/medium: modern magazine cover, luminous realistic skin, sophisticated feminine art direction.`
2. Крісло-куля (блондинка):
   `Scene/backdrop: airy pale-pink seamless studio with a large transparent pink acrylic bubble chair and sparse glossy bubbles at the far edges.`
   `Subject: one adult 22-year-old Eastern-European woman, blonde, wearing a fitted white crew-neck T-shirt, tailored pink shorts to mid-thigh and white sneakers, seated upright in a confident professional fashion pose.`
3. Діафрагма камери, лайм (блондинка):
   `Scene/backdrop: warm-white seamless studio with a huge translucent acid-lime camera aperture sculpture.`
   `Subject: clearly adult 22-year-old Eastern-European/Slavic blonde creator in a fitted white T-shirt, black tailored shorts and clean sneakers, confidently leaning on the sculpture; fully SFW.`
   `Style/medium: premium product-fashion photography, glossy acrylic, sharp flash, expensive magazine finish.`
4. Журнальний контактний аркуш (русява):
   `A young Slavic woman with light-brown hair poses in a modern fuchsia fitted top and black high-waisted shorts. One large hero portrait plus two small monochrome contact-sheet frames as supporting design elements, editorial crop marks, white/pink/black palette, premium casting-magazine energy.`
5. Червона діафрагма (русява):
   `A young Slavic woman with light-brown hair in a fitted red top, white high-waisted shorts and white sneakers stands inside a giant red-and-white camera shutter sculpture, holding a small remote. Minimal white set, hard graphic crimson shadows, one black accent, striking diagonal composition and premium brand feel.`
   Для цього фото в `creatives.json` став `"accent": "#E0141C"`.

Що тримає стиль: одна скульптурна ідея на кадр, слов'янський типаж 21–22 роки, одяг «приталений топ або футболка, шорти з високою талією, кросівки», спалах і глянець журнальної зйомки, світлий фон.

## Чого на фото бути не має

З правок Макса:

- дівчина, що виглядає на 30;
- офісний одяг: піджаки, брюки;
- неслов'янська зовнішність;
- одна й та сама композиція в кількох креативах;
- дзеркальна копія готового фото замість нової сцени;
- вигляд шаблонного банера.

З обмежень у самих промптах:

- неповнолітні і шкільні атрибути;
- оголеність, білизна, купальник, еротичні пози;
- літери, логотипи платформ, водяні знаки, намальовані кнопки, інтерфейс застосунків;
- чужі бренди і впізнавані люди.

## Правила тексту на креативі

Текст задається в `creatives.json`, не в промпті.

- Слово «Онлифанс» пишеться кирилицею. Латинкою і з логотипом платформи не писати.
- Знак валюти біля суми макет сам робить напівпрозорим і злегка розмитим. Додатково нічого робити не треба.
- Порядок читання: заголовок, плашка з виплатами, пункти, нижня смуга із закликом. Заклик стоїть смугою внизу, намальованої кнопки нема.
- Цифри тільки свої і тільки ті, які можеш підтвердити.
- `*текст*` фарбує слова в колір акценту, `|` переносить рядок.
- Якщо `render.mjs` пише «текст не влазить», скороти пункти або прибери один.

## Макети

| layout | що в ньому | поля |
|---|---|---|
| `checklist` | заголовок списку і пункти з галочками у дві колонки | `title`, `items` |
| `tiles` | чотири плитки з іконками | `items` |
| `record` | рядок рекорду великою цифрою і три пункти в ряд | `title`, `record`, `items`, `note` |
| `columns` | плашка виплат зліва, список справа | `items` |
| `icons` | п'ять пунктів з іконками в ряд | `items` |

Пункт списку це або `"ТЕКСТ"`, або `["іконка", "ТЕКСТ"]`. Іконки: `check`, `cal`, `head`, `lock`, `cap`, `coins`, `user`, `up`, `crown`.

Колір задає `accent` для всіх креативів або окремо для одного. Шрифт заголовка: якщо на комп'ютері стоїть Druk Cyr, макет бере його, інакше безкоштовний Sofia Sans Extra Condensed з Google Fonts. Для рендеру потрібен інтернет, щоб шрифт завантажився.
