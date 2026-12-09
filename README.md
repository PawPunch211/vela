# VELA

**Your style. Your world. Your VELA.**

VELA is een AI-fashionapp voor vrouwen. De app draait op iPhone, Android en in de browser.

- **App:** React Native met Expo (TypeScript) en Expo Router
- **Backend:** Supabase (inloggen, database, opslag van foto's)
- **AI:** Claude van Anthropic, alleen via Supabase Edge Functions (de sleutel staat nooit in de app)

---

## Wat heb je nodig?

1. **Node.js** (versie 20 of nieuwer) — download via [nodejs.org](https://nodejs.org).
2. **Een Supabase-account** — gratis via [supabase.com](https://supabase.com).
3. **Een Anthropic-account met API-sleutel** — via [console.anthropic.com](https://console.anthropic.com). Nodig voor de AI-functies.
4. Op je telefoon (optioneel): de app **Expo Go** uit de App Store of Google Play.

---

## Stap 1 — Supabase-project maken

1. Log in op [supabase.com](https://supabase.com) en klik op **New project**.
2. Kies een naam (bijv. `vela`), bedenk een sterk **database-wachtwoord** en bewaar dat goed.
3. Kies als regio **Central EU (Frankfurt)** — dan blijven de gegevens in Europa (handig voor de AVG/GDPR).
4. Wacht tot het project klaar is (ongeveer 1 minuut).

## Stap 2 — De database klaarzetten

De database-opzet staat in `supabase/migrations/`. Daarin staan alle tabellen, de beveiliging (Row Level Security) en de opslagmappen voor foto's.

**Makkelijkste manier (via de website):**

1. Ga in Supabase naar **SQL Editor** → **New query**.
2. Open het bestand `supabase/migrations/20261121000001_init_schema.sql`, kopieer **alles** en plak het in de editor.
3. Klik op **Run**. Je moet "Success" zien.
4. Doe precies hetzelfde met het tweede bestand: `supabase/migrations/20261209000001_play_and_community.sql`.
5. Doe hetzelfde met `supabase/seed.sql` (dit zet een paar challenges en quizvragen klaar).

Volgorde is belangrijk: eerst bestand 1, dan bestand 2, dan de seed. Elk bestand maar één keer.

**Of via de terminal (voor later, als er meer migraties bijkomen):**

```bash
npx supabase login
npx supabase link --project-ref JOUW-PROJECT-ID
npx supabase db push
```

Je project-ID staat in de adresbalk van Supabase: `supabase.com/dashboard/project/JOUW-PROJECT-ID`.

> Let op: draai een migratie maar één keer. Nieuwe migraties krijgen een nieuw bestand met een hogere datum in de naam.

## Stap 3 — Inloggen instellen

1. Ga naar **Authentication** → **Sign In / Providers** en controleer dat **Email** aan staat.
   Laat **Confirm email** aan: gebruikers krijgen dan een bevestigingsmail.
2. Ga naar **Authentication** → **URL Configuration**:
   - **Site URL:** voorlopig `http://localhost:8081`
   - **Redirect URLs** — voeg deze toe:
     - `http://localhost:8081/**` (de app in je browser)
     - `vela://**` (de app op je telefoon)
     - `exp://**` (Expo Go tijdens het testen)

   Later, als de website online staat, voeg je daar ook je echte adres toe (bijv. `https://app.vela.nl/**`).

> Apple- en Google-login komen later. Daarvoor heb je een Apple Developer-account (99 dollar per jaar) en een Google Cloud-project nodig.

## Stap 4 — Het `.env`-bestand

1. Kopieer `.env.example` naar een nieuw bestand met de naam `.env` (in de hoofdmap van het project).
2. Ga in Supabase naar **Project Settings** → **API Keys** (of **Data API**).
3. Vul in `.env` in:

```
EXPO_PUBLIC_SUPABASE_URL=https://JOUW-PROJECT-ID.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=jouw-anon-of-publishable-key
```

Gebruik de **anon** sleutel (of de nieuwe **publishable** sleutel, die begint met `sb_publishable_`).

**Belangrijk:**

- Deze twee waarden zijn bedoeld om in de app te staan. Ze zijn veilig omdat de database met Row Level Security is afgeschermd.
- Zet **nooit** de `service_role`-sleutel (of `sb_secret_...`) of je Anthropic-sleutel in `.env`. Die horen alleen in Supabase (zie stap 5).
- `.env` staat in `.gitignore` en komt dus niet in GitHub.

## Stap 5 — Edge Functions (server-code) installeren

Edge Functions zijn kleine stukjes code die op de servers van Supabase draaien. Alleen daar staan de geheime sleutels. De app roept ze aan; ze controleren altijd eerst wie er is ingelogd.

Ze staan in `supabase/functions/`:

| Functie | Wat doet hij? |
| --- | --- |
| `analyze-clothing` | Kijkt naar een foto uit je kast en vult categorie, kleur, materiaal en stijl in. Een merk alleen als het echt leesbaar op een label staat. |
| `style-studio` | Maakt 3 outfits (Create) of de outfit van vandaag (Home). Gebruikt alleen jouw kleding en echte producten uit de tabel `products`; de server controleert elk item. |
| `beauty-advice` | Haar-, make-up- en skincare-advies. Noemt nooit merken of producten en stelt geen diagnoses. |
| `delete-account` | Verwijdert een account met alle foto's en gegevens (verplicht voor de App Store en Google Play). |

Elke AI-functie heeft een daglimiet per gebruiker (bijv. 20 Style Studio-aanvragen per dag), zodat je kosten voorspelbaar blijven. Je kunt die aanpassen in `supabase/functions/_shared/limits.ts`.

De AI gebruikt het model Claude Opus 5.5. Mocht het model een vraag weigeren, dan probeert Anthropic automatisch een ander model (zie `supabase/functions/_shared/claude.ts`).

**Eenmalig:**

```bash
npx supabase login
npx supabase link --project-ref JOUW-PROJECT-ID
```

**Je Anthropic-sleutel veilig opslaan in Supabase** (niet in de app!):

```bash
npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
```

Of via de website: **Edge Functions** → **Secrets** → **Add new secret**.
`SUPABASE_URL`, `SUPABASE_ANON_KEY` en `SUPABASE_SERVICE_ROLE_KEY` zet Supabase er zelf al in; die hoef je niet toe te voegen.

**Functies uploaden (alles in één keer):**

```bash
npx supabase functions deploy
```

Of één tegelijk, bijvoorbeeld: `npx supabase functions deploy style-studio`.

Werkt de AI niet? Kijk in Supabase bij **Edge Functions** → kies de functie → **Logs**. Daar staat de foutmelding.

## Stap 6 — De app starten

```bash
npm install
npx expo start
```

- Druk op **w** om de app in je browser te openen.
- Of scan de QR-code met je telefoon (iPhone: Camera-app, Android: Expo Go).

Maak een account aan, bevestig je e-mail en doorloop de onboarding. Daarna kom je op Home.

Zie je een scherm "Nog één stap"? Dan ontbreekt het `.env`-bestand of klopt er iets niet in. Stop de app (Ctrl+C) en start hem opnieuw na het aanpassen.

---

## Hoe zit de beveiliging in elkaar?

- **Row Level Security staat aan op elke tabel.** Iedereen ziet alleen wat hij mag zien: je eigen kledingkast, je eigen stijlprofiel, posts van openbare profielen of van mensen die je volgt.
- **Punten kunnen alleen door de server worden gegeven.** Gebruikers kunnen de kolom `points` niet aanpassen. Punten lopen via de tabel `points_ledger`, die alleen server-code mag vullen (`award_points`). Inwisselen gaat via de functie `redeem_reward`, die je saldo controleert.
- **Producten worden nooit verzonnen.** Producten komen alleen uit de tabel `products` (gevuld vanuit affiliatefeeds met de service-sleutel) of uit de eigen kledingkast. De app kan zelf geen producten toevoegen. Een outfit-item verwijst altijd naar óf een eigen kledingstuk óf een bestaand product.
- **Winacties** (`giveaways`) zijn pas zichtbaar als `legal_approved = true`. De kolom `requires_purchase` kan alleen `false` zijn: deelname hangt nooit af van een aankoop.
- **Melden en blokkeren:** tabellen `reports` en `blocks`. Wie je blokkeert, ziet je posts niet meer en volgrelaties worden verwijderd.
- **Quiz-antwoorden** staan in een aparte tabel die de app niet kan lezen; de server controleert ze.
- **Foto's** staan in privé-opslag, per gebruiker in een eigen map.
- **Weer:** alleen als de gebruiker dat aanzet. De app haalt het weer op bij Open-Meteo (gratis, geen sleutel) met een afgeronde locatie (ongeveer 1 km).

### Beheer (voor jou als eigenaar)

Alles hieronder doe je in Supabase via **Table Editor** (daar werk je met beheerrechten).

- **Producten** (`products`): alleen uit affiliatefeeds (bijv. Awin, TradeTracker, Daisycon). Je kunt een CSV-export van je feed importeren via **Insert → Import data from CSV**. Verplichte kolommen: `feed_source`, `external_id`, `name`, `brand`, `price`, `currency`, `image_url`, `product_url` (de affiliatelink), `shop_name`. Handig: `category` (top, bottom, dress, outerwear, shoes, bag, accessory, jewelry), `colors` en `styles` (bijv. `{"Old Money","Classic"}`), `in_stock`. Zolang deze tabel leeg is, maakt de app outfits alleen uit de eigen kast en toont geen producten.
- **Challenges** (`challenges`): titel, beschrijving, `kind` (style, wardrobe, community of style_this_item) en `points`.
- **Quizvragen**: zet de vraag in `quiz_questions` (`kind` = fashion_quiz of guess_the_brand, `options` bijv. `{"Katoen","Vlas","Zijde"}`) en het goede antwoord in `quiz_answers` (`correct_index`: 0 = eerste optie). Voor Guess the Brand heb je beelden nodig waarvoor je rechten hebt (`image_url`).
- **Outfit battles** (`battles`): kies twee posts (`post_a`, `post_b`), een titel en `ends_at`.
- **Beloningen** (`rewards`): titel, `cost_points`, eventueel `stock`. Inwisselingen zie je in `reward_redemptions`.
- **Winacties** (`giveaways`): blijven onzichtbaar tot je `legal_approved` op `true` zet. Doe dat pas na juridische controle en vul `terms_url` in met de actievoorwaarden. Meedoen is altijd gratis.
- **Meldingen** (`reports`): bekijk ze regelmatig. Een post verbergen: zet `is_hidden` op `true` in `posts`. Zet de `status` van de melding daarna op `actioned` of `dismissed`.

---

## Projectstructuur

```
src/
  app/                  Schermen (Expo Router: elk bestand is een scherm)
    (auth)/             Welkom, registreren, inloggen, wachtwoord vergeten
    onboarding.tsx      Stijlprofiel instellen (9 stappen)
    (app)/              Alles voor ingelogde gebruikers (beveiligd)
      (tabs)/           Home, Wardrobe, Create, Play, Profile
      wardrobe/         Item toevoegen en bekijken
      outfit/           Outfit bekijken (eigen kleding + producten)
      community/        Feed en delen
      user/             Profiel van iemand anders (volgen, melden, blokkeren)
      play/quiz.tsx     Fashion Quiz en Guess the Brand
      rewards.tsx       Punten, beloningen, winacties
      beauty.tsx        Haar-, make-up- en skincare-advies, moodboards
  components/           Knoppen, kaarten, invoervelden, enz.
  features/             Logica per onderdeel (bijv. style-profile)
  lib/                  Supabase-koppeling, inlogstatus, types
  theme/                Kleuren, lettertypes, afrondingen, schaduwen
supabase/
  migrations/           Database-opzet met beveiliging
  functions/            Edge Functions (server-code, AI)
  seed.sql              Startinhoud (challenges, quizvragen — geen producten)
  tests/                Test van de beveiliging op een lokale database
```

## Handige commando's

```bash
npm run typecheck        # controleert de code op fouten
npm run build:web        # maakt een webversie in de map dist/
./scripts/test-db.sh     # test database + beveiliging op een lokale Postgres (voor ontwikkelaars)
```

## Huisstijl

| Kleur | Code |
| --- | --- |
| Ivoor | `#FAF6EE` |
| Champagne | `#EAD9BC` |
| Taupe | `#A89580` |
| Chocoladebruin | `#3B2A20` |

Koppen: Cormorant Garamond (serif). Tekst: Inter (sans).
