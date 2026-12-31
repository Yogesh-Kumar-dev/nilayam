# Nilayam

An offline-first home companion app. *Nilayam* (నిలయం) means home: one home, many rooms, where each room is a module.

It has five modules:

- **Meals**: swipe on the dishes you like, choose what goes with them, and get a plan for the week.
- **Health**: keep track of health issues and medicines, tick off each dose, and remind whoever cooks of foods to avoid.
- **Household**: the things you own, chores, your family and other people, and a quiet corner for prayers, with someone at the door when it's time.
- **Digital**: see your screen time, set daily limits for any app, and keep your passwords and personal papers behind your fingerprint.
- **Money**: plan a month, and watch it go down with each expense and everything you pay for again and again.

## Status

Early development. So far:

- 51 dishes, 30 curries and 15 sides, leaning towards Andhra and South Indian food
- One drawing per dish and per pairing, combined on the plate
- An encrypted on-device database with migrations
- Dish names in Telugu and English, with either one first
- Swipe decks for breakfast, lunch, snacks and dinner, with undo
- Your picks for each meal, and a list of dishes you never want
- A veg, egg or everything setting
- A weekly plan filled from your picks. Repeats are kept apart and change their sides
- Opens in the hall: the next meal, medicines, water, chores and what is coming up, from every room
- Take a dish off a day: leave it to decide later, or say nobody is cooking and why, if you like
- Everyone who lives with you says what they eat, on your phone or through you. The week starts from what all of you like, then takes turns
- Breakfast items at night for whoever has them, planned for everyone if you all do
- Swap only the meals that don’t suit someone, once the others have answered
- See at a glance what everyone at home likes
- A photo for everyone, cropped from any photo they are in
- One family name on the front of the family house
- A master list to turn off the dishes and sides your cook doesn’t make
- Notes on each meal: who eats it, who doesn’t and who is allergic
- Swap a meal for this week or for every week, and change or mix up next week
- Meal times, with up to five snack times and a choice of days
- Long-term, short-term and past health issues, with foods to avoid
- Medicines with doses, times, days and a last day, and a list of what to take today
- Medicine reminders you can answer from the notification, with a second one if a dose is still waiting. Names stay hidden unless you show them
- Birthdays, anniversaries and other yearly dates, and a daily water goal
- Chores, once or every few days, weeks or months. Start one, and it checks back after the time you said it takes
- Alarms for chores, medicines and water: Ganesha rings the temple bell, on the lock screen too, until you answer, and gives a blessing when a medicine is taken (Android only)
- Quiet hours that silence chores and water, but never medicines
- Screen time for the last seven days, by app, read from the phone and never saved
- Daily limits for any app, with a notification when the time is up, even while Nilayam is closed (Android only)
- An app can be covered for the rest of the day once its time is up, with 5 more minutes if you need them
- Passwords for websites, apps and banking, behind the phone's own lock. They hide again after 10 seconds, and screenshots are blocked
- A backup of everything in one encrypted file, opened with a password only you know
- A page for each thing you own, with what is due, its history and what that cost. 32 common things have their own picture
- The few contacts and addresses a home depends on, picked one at a time from the phone without access to the rest, and linked to the things and health issues they help with
- Papers, from the camera, photos or a PDF, kept with the thing or health issue they belong to. Your own, such as a passport, are behind the phone's lock
- A budget for the month that starts on any day you like, with what is still to come already kept aside
- Regular payments that count themselves, such as milk or wifi: skip a day, skip a trip, or be asked how much a bill was
- Spending on a thing is counted once, in its history and in the budget
- Readings and prayers in any language, typed in, photographed from a book or known by heart. A lamp lights when one is read, and beads count the ones said many times
- Festivals and poojas on the dates you set
- A family house: a floor for each generation, a window for each person, and every relation worked out from parents and partners
- A page for each person with what they are into, sizes, gift ideas, favourites, school and moments, and allergies behind the lock
- WhatsApp, Instagram, Facebook and others for anyone you keep, one tap away
- Ganesha, Krishna or Hanuman to remind you
- A home screen widget with the next meal and a button for water, and shortcuts when you hold the app’s icon (Android only)
- Share a photo or a PDF from any app to keep it as a paper (Android only)
- A backup sent to Drive, WhatsApp or email

Next: trying everything on a real phone with the family, and changing what doesn’t fit.

## Run it

You need Node 22 or later.

```sh
npm install
npx expo start --go        # quickest look, in Expo Go, without encryption
npm run android            # development build, needs Android Studio
```

### On your phone, without a laptop

Changes arrive through pull requests, which are checked first. Merging one into `main` sends it to a test build through Expo. It needs an `EXPO_TOKEN` secret in the repository settings.

Each run's summary on the Actions tab links to the build. Install it once on an Android phone. After that, close and reopen the app to get new changes. The summary says so when native code has changed and a fresh install is needed.

Expo Go does not include SQLCipher, so development runs there use a separate, unencrypted database. Every other build refuses to start if it can't encrypt.

## Check it

```sh
npm run typecheck
npm run lint
npm test
```

## How it's organised

```
src/
  app/                 routes only
  features/hall/      what needs someone today, from every room
  features/meals/
    art/               the drawings, as data
    components/
    screens/
    seed/              dishes, sides and curries
    schema.ts          tables
    queries.ts         the dish catalogue
    preferences.ts     likes, nevers and decks
    table.ts           everyone who eats at home, and what suits them
  shared/
    db/                opens, encrypts, migrates and seeds the database
    theme/colors.js    the only place colours are defined
    ui/                shared pieces, including copied Reacticx components
```

**Stack:** Expo 58, Expo Router, NativeWind 4, SQLite with SQLCipher, Drizzle and Zustand.

### Changing the dishes

1. Edit `src/features/meals/seed/`.
2. Add its Telugu name in `seed/telugu.ts`. The tests fail if one is missing.
3. Add a drawing with the same id in `src/features/meals/art/`. The tests fail if one is missing.
4. That’s all. The next launch notices the change, updates the dishes and leaves likes and plans alone. To rename a dish, change its name and keep its id.

### Changing the tables

Edit a feature's `schema.ts`, then run `npm run db:generate` and commit the new migration.
