This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Desktop fire (macOS)

With the Xcode command line tools installed, run `npm run desktop` to show the fire in a transparent window above other apps. Click the fire to add a log, or drag it to move it. Right-click to invite Santa, the elf, both together, Rudolph, the snowman, the traveler, Krampus, the three carolers, Santa & Krampus, the abominable snowman, Mrs. Claus, Santa & Mrs. Claus, Snowman & Abominable Snowman, Krampus & Abominable Snowman, Scrooge, Handyman, the child, or the Nutcracker, or choose **Quit Warm Yourself** to close it. You can also use Command-Q to quit. The desktop fire works independently of the web server.

Krampus has curled ram horns, a broad, tusked orc-like face, and a tied burlap sack. The transparent scene includes extra space above and to the right for his larger sprite; the fire and other visitors keep their existing size and ground position.

The carolers arrive as one group, each holding sheet music, then open their mouths together. Their `speechBubble.message` defaults to a music note (`\u266a` in JSON), displayed extra-large in a taller bubble above the group. Their speech settings control the bubble as usual. With reduced motion, they appear in their singing pose without walking.

The `santa-krampus` scene lasts 12 seconds: Krampus arrives first, Santa joins him, and Krampus reacts with wide eyes and an exclamation mark before running away. Santa stays a little longer. With reduced motion, the scene lasts 7.5 seconds and uses static poses and an abrupt Krampus exit instead of walking, shaking, or running. The `santa-krampus` scene has its own percentage and optional speech settings; enabled speech belongs to Santa and starts after his arrival.

The abominable snowman (`yeti` in the settings) is a grey stick-figure beast with red eyes, approximately Krampus's height and width. He enters from the left, walks up to the fire, waits a second, then roars with his arms raised, mouth open, and a slight shake before leaving. A locally synthesized, raspy growl starts with his roaring pose and lasts 2.4 seconds, using the existing sound and volume controls independently of speech-bubble settings. Switching visitors stops the roar; the non-roaring snowman and Krampus pair scenes stay quiet. With reduced motion, he appears in place and switches to the roaring pose and sound after one second without moving. His larger size also applies to the snowman pair scene.

Mrs. Claus (`mrs-claus`) matches Santa in height and style, with white hair in a bun, gold-rimmed glasses, and a red dress with white trim and gold highlights. She visits from the right. In the 12-second `santa-mrs-claus` scene, Santa and Mrs. Claus arrive from opposite sides, hop when they see each other, then stay on either side of the fire and hop a few more times as little hearts pop up and float around them before heading home. With reduced motion, they appear in place and the hearts appear after 1.5 seconds. Enabled speech for the scene appears above the couple.

The `snowman-yeti` scene lasts 12 seconds: the abominable snowman enters from the left and the snowman from the right. They pause after arriving, then the snowman's bubble says "Daddy?" and the yeti looks worried, keeping his arms down without roaring. The scene has a 5% chance and its own speech settings, enabled by default. With reduced motion, they appear in place, react after 1.5 seconds, and leave after 7.5 seconds. Invite the pair using the web button or desktop menu.

The `krampus-yeti` scene has a 5% chance. Both enter at the same time, the yeti from the left and Krampus from the right, then pause on opposite sides of the fire without roaring. After a moment they nod to each other, turn around, and walk back out the way they came. The scene lasts 12 seconds (7.5 seconds in reduced motion, where they stand still and only nod). Invite them using **Invite Krampus & Abominable Snowman** on the web or desktop. The stage has extra transparent space on both sides to fit the pair; fire and character sizes are unchanged.

Ebenezer Scrooge (`scrooge`, 5%) is thin and hunched, about Santa's height, in a top hat, a long dark coat, and a green scarf, with grey sideburns and a permanent scowl. He enters from the left leaning on his cane, hooks it over his arm, and grudgingly holds his hands out to the fire, rubbing them now and then. His bubble says "Bah, humbug!" while he warms up (enabled by default). With reduced motion, he appears in place with his hands out and speaks after 1.5 seconds.

Handyman (`handyman`, 5%) is a stout, mustached worker in a Santa hat, white shirt, red overalls with gold buttons, and work gloves. His 12-second scene starts with the fire dimming and going out, leaving smoke rising from the logs. He enters from the left, pauses and looks down at the fire, then raises one hand, forms a fireball above his palm, and throws it into the logs to relight them with a flare and airy "woof" sound before leaving. His "It's a me!" bubble appears after the fire relights and disappears no later than his departure. Crackling stops while the fire is out and resumes when it relights; sound and volume settings are preserved. With reduced motion, the scene lasts 7.5 seconds and uses static smoke and timed character poses, without walking, head movement, a moving fireball, or a flare. Inviting another visitor cancels the scene and restores the fire. Invite him with **Invite Handyman** on the web or desktop.

The child (`child`, 5%) is a smaller blonde visitor in a green winter coat and a red knit toque with a pom-pom. He walks in from the right, pauses at the fire, then presses his hands to his cheeks, holds that pose for two seconds, and opens his mouth wide as his centered speech bubble says "AHHHHHHHH". The scream is visual, not a voiced sound effect. He lowers his hands before walking away. His visit lasts 9.5 seconds to preserve the three-second scream. With reduced motion, he appears in place, raises his hands after 1.5 seconds, and opens his mouth and yells two seconds later, without walking; the visit lasts 6.5 seconds. His bubble is capped at the three-second scream. Invite him with **Invite Child** on the web or desktop.

The Nutcracker (`nutcracker`, 5%) is a traditional wooden soldier with a tall black-and-gold hat, a red uniform with gold braiding and epaulettes, blue trousers, black boots, white hair, a curled mustache, and a distinct hinged jaw with painted teeth. His torso and legs are stretched to make him 25% taller overall while keeping his head and hat proportions, width, and ground position unchanged. He enters from the right in three stiff, two-footed hops, stands beside the fire, and hops back out. The visit lasts 7.5 seconds, with speech disabled by default. With reduced motion, he stands in place without hopping for 4.5 seconds. Invite him with **Invite Nutcracker** on the web or desktop.

On the desktop, one visitor is scheduled at a random time in each window starting when the fire is ready. Set `windowMinutes` in `desktop/visitor-settings.json` to a positive number of minutes (including fractional minutes); it defaults to 1. Edit each visitor's `percentage` in the same file. Percentages must be whole numbers between 0 and 100 and add up to 100; restart the desktop app after editing. Manual invites do not change the automatic schedule. Visits cannot occur while the computer is asleep.

Each visitor's `speechBubble` object controls `enabled`, `message` (up to 36 characters, without line breaks), `durationSeconds` (a positive number), and `chance` (a whole-number percentage from 0 to 100). Text is centered within each bubble, with single-line messages centered vertically as well. Enabled bubbles need a nonempty message. Bubbles appear after arrival and are capped at 4.5 seconds so they disappear by departure. With reduced motion, they appear immediately and are capped at the 4.5-second visit. The `together` entry applies to the combined Santa-and-elf visit. Restart the desktop app after editing.

On the web page, use the invite buttons to bring a visitor by. Web visits are manual and use the same speech-bubble settings; reload the page after editing the file.

## Shareable desktop installers

Use Node.js 22.12 or later and install the project's dependencies once with `npm ci`, then run:

```bash
npm run desktop:package
```

On a Mac, this builds both installers in `dist/`:

- `Warm-Yourself-0.1.0-mac-universal.dmg`: the native app for Apple Silicon and Intel Macs running macOS 12 or later. Open the disk image and drag **Warm Yourself** into **Applications**, then launch it normally.
- `Warm-Yourself-0.1.0-windows-x64-setup.exe`: an installation wizard for Windows 10/11 x64 (also usable with x64 emulation on Windows 11 ARM). Run it to install the app and create Start menu and desktop shortcuts.

The version in each filename comes from `package.json`. Share the installer itself, not the build folders. Recipients do not need Node.js, Swift, a development server, or an internet connection to run the installed app. Artwork, visitors, sounds, and the current `desktop/visitor-settings.json` are included. Change settings in the source and rebuild to distribute different defaults.

To build only one platform:

```bash
npm run desktop:package:mac
npm run desktop:package:win
```

The Mac build requires macOS and Xcode command line tools (`xcode-select --install`). The Windows build uses Electron and electron-builder; it can also be created on macOS. Running the default packaging command on Windows builds only the Windows installer. Packaging may download Electron and installer tools on the first run. The web app is not bundled.

The Windows app preserves the transparent, always-on-top fire, click-to-add-log, dragging, right-click invitations and sound controls, and automatic visitors. Scheduling pauses during sleep rather than replaying missed visits after wake. The Mac app remains native Swift/AppKit.

**Distribution signing:** these builds are not signed for public distribution. The Mac bundle has only an ad-hoc signature and is not notarized; the Windows installer is unsigned. Gatekeeper or SmartScreen may warn or block installation. For trusted public releases, arrange Apple Developer ID signing/notarization and Windows code signing before distributing. This command does not upload or publish anything.

The current electron-builder dependency tree has development-tool `npm audit` advisories without a compatible automatic fix. These tools are not included in either installed app. Review upstream fixes before public release; do not force a dependency downgrade or incompatible override just to clear the audit.

## Fire sounds

The shared Web Audio engine generates irregular wood crackles and occasional louder pops locally, without audio downloads or a continuous wind-like background layer. Adding a log also produces an airy "woof" lasting about three seconds, beginning as the log lands and taking its time to swell and fade. A gently swelling, midrange noise sweep ends in a fuller, warmer "foof," with a very quiet rumble underneath rather than an explosive bass hit or extra sharp crackles. The same sound accompanies Handyman's relighting. With reduced motion, the sound accompanies immediate log placement instead. All effects share the same mute and volume controls.

The Yeti's solo visit also includes a synthesized roar, layering a deep, bassy chest growl beneath a raspy voice, synchronized with his open mouth and raised arms. Both layers share the same mute and volume controls as the fire effects and require no audio download.

Sound starts **off in the browser**: choose **Sound off** to enable it, then use the volume slider or **Sound on** to mute it. Clicking the fire or inviting a visitor does not enable sound.

Sound starts **on in the desktop app** at 50% volume. Right-click for **Mute Fire Sounds / Enable Fire Sounds** and the **Fire Volume** submenu. Muting suspends audio processing and stops scheduled crackles. Sound and volume choices apply to the current session; restarting uses these startup defaults. Restart the desktop app to load audio changes.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
