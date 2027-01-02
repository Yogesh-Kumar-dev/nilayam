# Nilayam

- Each module lives in `src/features/<name>` with its own tables, queries, seed and screens. `src/app` holds routes only.
- Nilayam means home, and each module is a room. The bottom bar holds modules only. The app opens in the hall (`features/hall`, the `/` route), which has no tab: the small lavender door in every room's corner (`HallDoor`) leads back to it and is never shown open, and Settings is in there. A module's parts are the rooms inside its `RoomsScreen`: side doors at the top, a slim row of doors once scrolled. Focused tasks and forms are routes of their own on a `TaskScreen`, without either.
- The hall shows only what needs someone now or this week, read from the modules by `getHall`. It has no tables, no charts, no totals and no shortcuts to modules. Three things in it lead in: the framed picture opens the family (`/family`), the niche opens Devotion (`/devotion`), and the book on the table opens the house diary (`/diary`). They belong to the home, not to a room. Medicines, papers and readings are never named there.
- A new home starts at `/welcome`: a name, a family name and whether they cook. Ask nothing else there. Only a new database is asked (`startWelcome`), never someone who has used Nilayam or restored a backup.
- Every module is there for everyone but Meals, which is for who cooks (`getCooks`). Turning it off hides it and deletes nothing. Anything that leads to Meals from outside it checks that first.
- `RoomsScreen` does the scrolling, so a tab returns its parts without a `ScrollView`.
- Colours come from `src/shared/theme/colors.js`. Never hard-code one in a screen. Food and wall drawings are the exception. Take a room's own colours from `useRoom`.
- The look: coloured walls, white floor, things on pale `Tile`s, one dark main `Button` for each task, arches for doors, days and dates. `Windows` light up for progress, always beside words that say the same.
- Use `Text` from `src/shared/ui/text.tsx`, not React Native's. Weights are font files: `font-medium`, `font-semibold`, `font-bold`, and `font-display` for names and numbers.
- Put `className` on plain views, not on `Animated.View`, which ignores it. Animate a wrapper.
- Gesture Handler 3: use the hooks (`usePanGesture`), not the `Gesture` builder.
- SQLite is the source of truth. Zustand is for interface state only.
- After changing a `schema.ts`, run `npm run db:generate`. Never edit a migration that has been pushed.
- Dishes are added in the seed data, never by the person in the app. A changed catalogue loads by itself. Never change an id: likes and plans point to it, so rename only the `name`.
- Name a dish as an Andhra home says it: the Telugu word for the vegetable or leaf (`vankaya`, `thotakura`), then `pappu`, `pulusu`, `curry`, `fry` or `pachadi`, never `kura` or `vepudu`. It is `kaya`, not `kai`. Words everyone uses stay in English, such as potato, egg, chicken and mutton. Use a North Indian word only when it is popular here, such as paneer, rajma or aloo paratha. The other names it goes by can be its id or in `about`, so search still finds it.
- Every dish, side and curry also has a Telugu name in `seed/telugu.ts`, and a test fails without one. Read names through `getNamer`, which puts the chosen language first, and show `other` too wherever there is room. This is the dish's own data. If the app's words are ever translated, that is separate.
- `Text` changes to the Telugu font and taller lines by itself. A new text size needs adding to its list.
- `getMealCards` leaves out what the cook doesn't make (`not_cooked`). The same goes for its sides. Only the master list, `DishesScreen`, reads `getEveryCard` and `getEverySide`. Its search is `searchDishes`, which looks in every meal and takes the different spellings of a Telugu name as one.
- Show dishes through `getSuitability`, or `getTable` once others eat here too, so diets always apply.
- Never guess a dose, a time or how long to take a medicine, and never hide a dose already taken.
- How much of a medicine is at home is optional, and only for an ongoing one. `medicine_stock` keeps the last count, and `forecast` works out what is left from the doses since: never save a running number. A dose nobody marked counts as used from the day after, so the reminder comes early and never late. A skipped one doesn't count.
- Never ask when a pack was bought. One already open can be judged by eye (`guess`), and is counted once when few are left. Anything that sets how many there are goes through `setCount`.
- Notifications are planned in `reminders/plan.ts` from the database alone, then `sync.ts` makes the phone match. Never schedule one from a screen. A new kind of reminder goes in the plan.
- A notification's id says what it is about. Handling the same tap twice must change nothing.
- App limits are the exception. `modules/usage` watches them on the phone, because they depend on what is being used while Nilayam is closed. `LimitSync` passes it the limits from the database. `CoverService` runs only from when a covered limit is reached until midnight, and `CoverActivity` is drawn in Kotlin so it works without React. Never cover the calling app or anything during a call. Its sums live in `UsageMath.kt`, which has its own tests.
- Alarms are reminders with an `alarm` in the plan. `modules/alarm` rings them with Nilayam closed, repeats them and asks the check-back. Its choices live in `AlarmRules.kt`, which has its own tests. An alarm can carry the path of its own `sound`, `picture` and vibration `pattern`, so those can change without a build.
- `modules/home` draws the home screen widget and the shortcuts on the app's icon. Everything they say or show comes from `hall/home-screen.ts`, so change them there and not in Kotlin. Anyone who picks up the phone can see the widget, so it never has medicines, money or papers.
- Another app can share photos and PDFs here. `expo-sharing` opens `/expo-sharing`, which asks where the paper goes.
- `expo-audio`, `expo-speech` and `expo-localization` are installed for later, so using them doesn't need a build. Recording is off, and so is the microphone permission.
- Answers to an alarm wait on the phone until `applyAnswer` writes them down, at the time they were given. The same one can come twice, so it must change nothing the second time.
- Everything an alarm needs must be in the plan already. JavaScript doesn't run until someone answers.
- The alarm screen can show over a locked phone, and nothing else may. Leave it through `closeIfLocked`, and never put a name on it that `showNames` hides.
- `household` has things, chores, contacts and dates, `health` has water, and `reminders` only plans and delivers. Keep it that way round.
- Never assume what someone owns. Nothing is filled in, and everything about a thing but its name is optional.
- A thing's picture comes from `catalogue.ts`, by its key or else by the words in its name. Without one it gets a box with its first letter. To cover a new thing, draw it in `pictures.ts` on the same grid and add it to the catalogue: things already saved pick it up by name.
- Drizzle leaves out `ON DELETE` when it adds a column with a reference. Add it to the migration by hand.
- Contacts hold only what someone picks or types. `modules/contact-picker` gets one number from the phone's own picker, so Nilayam never asks to read contacts. Don't add that permission.
- Calling opens the dialler, it never rings by itself. What is sent to others leaves private notes out.
- A module can have four rooms at most. The fourth is behind the door in the back wall.
- Chores are counted from their first day. Only the latest one waits, so missed ones never pile up.
- The ones who remind are drawn in parts in `src/shared/ui/characters`. A new one fills `Deity`, joins `cast.ts`, and needs a small picture in `AlarmNotice.kt`, which is native code. An alarm rings the temple bell in `RingService.kt`.
- Gods bless, and are calm when something is skipped or put off. Never show one sad, angry or as a punishment, never on the cover that blocks an app, and never make one the reason to do something.
- A setting that only one module uses belongs in that module. Settings is for the person, reminders and backups.
- `USE_EXACT_ALARM` and full-screen alarms need a declaration before a Play Store release. Google only allows them for alarm and calendar apps.
- Passwords show only while `useVault` is open. `VaultLock` closes it on leaving the room or the app. The list query never reads a password, and nothing secret goes in a route, a log or a notification.
- A backup is the whole database, exported by SQLCipher with the person's own password. `finishRestore` swaps a restored one in before the database opens. Ask for the phone's lock before saving or restoring.
- Anything new that is worth keeping belongs in the database, so the backup has it.
- Paper pages are kept in the database, so they are encrypted and in the backup. Lists read only the small first page: never select a whole one for a list. Files made for the camera, a PDF or sending are cleared by `clearPapers`.
- A paper that belongs to a thing or an issue is open. One that doesn't is the person's own and shows only while `useVault` is open.
- Opening the camera or a picker leaves the app for a moment. Wrap it in `withoutLocking`, or the vault closes.
- Money never says what to spend in a day, and never calls a day too much: nobody spends the same each day. It shows what was spent and what is left, and how long that lasts going by the days so far. Money has no bars, charts or lines. What’s left is a jar of coins with everyday money alone: the budget without everything that repeats, from `everyday` in `getSummary`. Day by day is a calendar with everything paid, regulars too. What it was for is doors, and they count the same as what is above them.
- Money left at the end of a month is asked about once, on the Money screen, unless the budget says what to do each time. The answer is kept by month in `money.leftovers`, and what is carried is always worked out again, so a late expense still counts. A debt is never carried.
- While there is a budget, `planExpenses` reminds every day to write expenses down, even when some already are. It never says an amount.
- `/plan-month` adds up a month before it is spent: regulars, what only that month has, and everyday money. What only that month has is in `envelopes`. An expense can take from one (`envelopeId`), and what it can't cover comes from everyday money (`outsideEnvelopes`). An open one is kept aside in `getSummary`; a closed one gives back what wasn't used. The budget set is for that month, and the next ones go on without its envelopes (`setMonthBudget`). Devotion gives a festival's name and date, and never has money in it.
- Money is counted in paise. A regular's days are worked out from its start, prices and exceptions, never written down one by one. A change counts from today unless the person says to put the past right too: how it came round before is kept in `regular_stretches`, and so is the time before a stop.
- What a thing costs lives in its history. `getSpent` reads it from there, so never save it as an expense too.
- `useQuery` runs again when the data changes, not when its inputs do. Give the component a `key` for those.
- Shopping is a room in Household. A note is for one trip, as on paper: `waiting`, `out`, `bag`, then `done`. They can write many in advance, but only one can be `out`, and the database refuses a second. Everything goes through `shopping/notes.ts`. Each has the date it was written, with a number from the second one that day, and takes the day's date when it goes out.
- What shopping cost is asked at home, while unpacking, and never at the shops. Each thing can be an expense, or several share one bill. An order is only an amount and an app. What wasn't bought goes on a note of the same name. Old notes keep the same paper.
- The house diary (`features/diary`) is a history of the home, one page a day. `diary_pages` holds only what someone wrote and a photo. Everything else on a page is read from the modules by `getFacts`, so nothing is copied and a correction there shows here. Never put medicines, health, amounts of money, readings or fasting on a page. It never reminds, counts or praises. A festival that moves to its next date leaves its old one in `past_occasions`.
- Nothing is written on a note by itself. `getForgotten` asks, and they decide. A note goes to others as a picture of its paper, `NotePicture`, and leaves medicines out unless they choose to include them, and the hall never says what is on one.
- Devotion has its own feature folder and colours, and opens from the niche in the hall. It suits any faith: nothing is filled in, and no text ships with it. Every household has it, used or not.
- Each reading keeps how often it was read, day by day. Only reading it adds to that, through `addReads`: never add a way to change or take back a count. Its lamp lights by itself once it is read that day. Never add streaks, goals or scores, and never put a reading's name or count in a notification, the hall or the widget.
- Pradakshinas count rounds for a god in a temple, like readings. A temple is a place in the address book (`getTemples`), never a name kept here, and a new one is saved there. Only the last tap can be taken back, before leaving the screen.
- Festivals have no built-in dates, because many move each year. The person sets each one.
- A reading's pages are loaded one at a time with `getReadingPage`. Lists and the form use the small ones.
- In `RoomsScreen`, give each tab its `wall` when a door can be missing, so the others keep their colours.
- Family members are contacts with `family` set, so numbers, days and socials work the same for everyone. `features/family` has the rest.
- Only parents, partners and (without parents) siblings are stored. `relationOf` works out every other word, and `drawHouse` places everyone. Both are plain functions with their own tests. Never store a relation.
- The family house is drawn in 3D without a 3D library: `perspective.ts` turns each flat piece into a path as the finger moves. Names are on the front edge of each floor and are never cut: `drawHouse` guesses their width from the letters and makes the room and the floor large enough. It has no family lines. Choosing someone lights the rooms of their parents and children, and the tile below names them, so nothing depends on colour alone.
- When asking who someone's parents, partner or children are, offer only who fits (`fitAs`), with the rest behind "Someone else". Leave out what can't be, but never block an unusual family.
- Never ask for someone's gender. It comes from the word chosen for them, and everything has a neutral word without it.
- Someone who has passed away has no age, sizes or gift ideas, and their days are worded quietly.
- `getHealth` is only for screens behind the lock. The page never selects those columns. What someone is allergic to is also in `eater_allergens`, which the family sees on meals. The two are never copied into each other.
- Whoever lives here has a row in `eaters`. `getTable` puts everyone together, with you first. Your own likes stay in the preference tables; the others' answers are in `eater_answers`, one for a dish at any meal, with what they have with it in `eater_sides`. `ChoicesScreen` lists the answers of one person to change them, as `PicksScreen` does yours. Those show beside their name and don't change what is on the plate, unless nobody else chose for that dish.
- Someone who has breakfast dishes at night has `tiffinAtNight`. Their dinners are `getTiffins`, answered once with breakfast, and dinner is planned without them unless everyone does. Your own likes for those are kept under breakfast (`keptUnder`).
- Someone in a hostel or PG has `visits`, and `away` says whether they are home now. It can change on any day, so its switch is on the week. What is swapped only for them is for that week, never the usual one.
- A day that is over is written into `past_meals` by `keepPast`, and `getWeek` reads it from there. So nothing changed later can change the past, and putting a past meal right changes no plan. Never read old plans for history, and never ask whether something was eaten: it is what was planned, unless someone says otherwise. No charts or scores.
- A meal leads with one dish, and `more` has what else is cooked, up to `MAX_DISHES`. Go through `dishesOf` for all of them: `mealKey` is only the first. Filling plans one, and the person adds the rest. Every dish and side is always drawn: `thaliParts` makes the bowls smaller until they all fit, and never leaves one off.
- Dinner is the same as lunch unless someone chooses another. That isn't written down: `readWeek` gives an empty dinner the lunch of that day, with `sameAsLunch`, so it follows when lunch changes. Filling leaves those alone. It doesn't apply when everyone has tiffin at night.
- A mealtime without a dish is one of two things. With no entry it isn't decided, and filling can use it. With `off` nobody is cooking: that is a decision, so nothing fills it or offers a swap. Never ask why.
- A day's meals go to the family as a picture, `MenuPicture`, through `sendPicture`. It ends up in a group, so allergies, who doesn't eat what and fasting are never on it, and a meal not decided yet is left out. `plan/menu.ts` keeps which days were sent, so the hall and the morning reminder stop asking.
- A week can be filled, copied or opened empty (`startEmpty`) to choose by hand. An empty one is only for that week, so nothing blank repeats. Choosing goes from one undecided meal to the next (`nextOpen`), and `DishSearch` offers any dish that fits, picked or not.
- Nothing changes a planned meal by itself, and offers to swap start from today. A past day can still be put right by hand.
- Meals reminds and the cook decides. Say who a dish isn't for and who is allergic, but never pick a dish for someone, block a swap or ask why. A dish one person can't have stays for the others, with a note.
- Socials are what someone typed. Nilayam opens the page and never signs in or fetches it. Use our own plain icons, not the companies' logos.
- Birthdays and yearly days are typed with `DayField`. `DateSheet` is for days near today, and its month opens the years.
- Screen time is read from the phone each time and never saved. Only the limits are.
- Notification text can be read on a locked phone. Never put health details in it unless the person turned names on.
- Never say or guess what goes into a dish. It depends on who cooks it and nobody has told the app, so nothing is hidden, warned about or called safe because of an ingredient. Foods to avoid and allergies are what someone typed. `KeepInMind` says them on every meal alike, and the cook checks. Whether a dish is veg, egg or non-veg is what kind of dish it is, and that is fine to use.
- Test builds are for 64-bit phones only (`buildArchs` in `app.json`) and drop unused code. Before a store release, add `armeabi-v7a`. A native library that works in development but fails in a build may need a Proguard rule.
- Run `npm run typecheck`, `npm run lint` and `npm test` before committing.
- Never commit straight to `main`. Gather fixes on one branch as a single commit, amended as more are added, and open one pull request for the batch, not one for each bug. Only one is open at a time. Merging reaches the test app. It uses one of the 15 monthly Expo builds only if native code changed, so say in the pull request whether it does.

---

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo SDK, Expo Services, or React Native API:

1. Run `npx @expo/agent-cli docs:search <query>`.
2. If the CLI can't find docs for this SDK, use the major version of `expo` in `package.json` to fetch `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Expo Services

- Use Expo Build (`eas build`, formerly EAS Build) to build and sign the app in the cloud without local Xcode or Android Studio.
- Use Expo Submit (`eas submit`, formerly EAS Submit) to submit builds to the app stores.
- Use Expo Update (`eas update`, formerly EAS Update) to ship over-the-air updates.

Run EAS CLI as `bunx eas-cli <command>` in Bun projects or `npx eas-cli@latest <command>` otherwise. Use that form wherever the docs show `eas <command>`.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library, run `npx @expo/agent-cli status` to learn whether the app is compatible with Expo Go or needs a development build.
- Install packages with `npx @expo/agent-cli install <package>`, never with npm, yarn, pnpm, or bun add. It resolves SDK-compatible versions.
- Before you declare a task done, run `npx @expo/agent-cli typecheck` and `npx @expo/agent-cli lint`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies.

<!-- BEGIN EXPO AGENT CLI MANAGED BLOCK -->
<!-- Generated by `npx @expo/agent-cli agents:setup`. Everything inside the markers is overwritten on the next run. -->

## Commands

For the operations listed below, use `@expo/agent-cli` in place of the equivalent commands elsewhere in this file or in loaded skills. Use `bunx` instead of `npx` when `bun.lock` is present.

- `npx @expo/agent-cli status` — the SDK version, the native directories, whether Expo Go can run the app, and suggested next steps
- `npx @expo/agent-cli install <pkg>` — install a package at the version this SDK wants, and report what it changes natively. `install --fix` repairs incompatible versions.
- `npx @expo/agent-cli dev --ios` (or `--android` or `--web`) — get the app onto a device: it prints the plan, then runs it, and builds only when the project needs a build. Add `--plan` to print the steps without running them.
- If Metro is running when you add a platform-specific file (such as `*.web.ts`) or add, edit, or remove Metro config, run `npx @expo/agent-cli dev:stop` and repeat the original dev or start command before checking the app.
- `npx @expo/agent-cli smoke --ios` (or `--android`) — the gate before you are done: the dev server bundles, the app is up, and nothing threw. It also saves a screenshot of the app and prints its path; open it to check what the screen shows.

For everything else, run `npx @expo/agent-cli help workflow`: the other commands in order, the exit codes, and the `--json` contract. `npx @expo/agent-cli help <command>` gives the options and examples of one command.

## Expo docs

- `npx @expo/agent-cli docs:search <query>` detects the project’s SDK, downloads missing docs, and returns ranked matches with local file paths and line numbers.
- `npx @expo/agent-cli docs:sync` downloads or refreshes the docs without a search.

Both commands print the docs root and the selected SDK’s API reference directory. Skip other SDKs under `versions/`. Prefer local files over web requests. For `https://docs.expo.dev/<path>.md`, open `<path>.md` under the docs root.

## Devices

Each worktree gets its own device: `dev` and `smoke` create or reuse a simulator or emulator bound to this worktree, and `navigate` and the `runtime:*` commands use that device. Agents in parallel worktrees do not share one.
Run `npx @expo/agent-cli dev --ios` (or `--android`) before `navigate`, `runtime:reload` or `runtime:stop`, or they refuse with `NO_BOUND_DEVICE` and name the command. Never boot, shut down or delete a simulator named `agent-cli …` yourself, and never kill an emulator instance started with `-read-only`; it may be bound to another worktree.

## Expo skills

For work on Expo apps or Expo Services, start with the `expo-overview` skill. If unavailable, ask the user whether to run `npx @expo/agent-cli agents:setup` to install Expo skills for their user account. Then read any relevant package skills listed below.

<!-- BEGIN EXPO PACKAGE SKILLS -->

## Package skills

No package skills are available.

Run `npx @expo/agent-cli skills:sync` after changing dependencies to refresh this index. Run `npx @expo/agent-cli skills:list` to see available package skills.

<!-- END EXPO PACKAGE SKILLS -->

Commands end with a `Suggested next:` section — suggested follow-up commands, not required steps. Run one only when it serves your current goal.

## Feedback

If an Expo tool, skill, or doc leaves you guessing, forces a workaround, or gives incorrect guidance, offer to send feedback with `npx @expo/agent-cli feedback`.

Never include secrets or personal data. Show the user the message and get their consent before sending. If they decline, do not ask again this session.

<!-- END EXPO AGENT CLI MANAGED BLOCK -->
