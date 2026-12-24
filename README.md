# Living Widgets

Eight iPhone Home Screen widgets, each in its own art style: illustrated scenes, a split-flap departure board, a garment on a hanger, a salary bar, a crimson Bangalore skyline, 8-bit pixel art and a Bauhaus poster. Built with Claude's iPhone widget builder. They run as widgets of the Claude iOS app (iOS 26.4 or later), in every Home Screen size, with taps, animations and transitions.

![All 8 widgets](screenshots/showcase/all-widgets.png)

| Widget | What it does | Style |
| --- | --- | --- |
| [Living Weather](#living-weather) | The weather as a living scene, hour by hour for 3 days | Illustrated scene, black and neon orange |
| [Sky Clock](#sky-clock) | The time over a sky that follows the real sun | Illustrated scene, black and sunflower gold |
| [Contest Radar](#contest-radar) | Next Codeforces, LeetCode, AtCoder and CodeChef contests | Split-flap departure board, black and magenta |
| [Air & Wear](#air--wear) | What to wear for the weather and the air | Neon garment on a hanger, black and green |
| [Money Month](#money-month) | Spend, save and what is left, this month and today | Salary bar and piggy bank, black and violet |
| [Office Steps](#office-steps) | Tap in at the office: Day 1, Day 2, Day 3... | Crimson Bangalore skyline with footprints |
| [Commit Quest](#commit-quest) | Your GitHub contribution graph | 8-bit pixel game, blue sky and green hills |
| [Solve Poster](#solve-poster) | LeetCode solved by difficulty and your submissions | Bauhaus poster on deep yellow |

## Living Weather

![Living Weather](screenshots/showcase/living-weather.png)

- Current weather from [Open-Meteo](https://open-meteo.com) (no API key), drawn as a scene: sun, moon, clouds, rain, snow, fog, lightning and wind.
- Tap the arrows to move through the hours of the next 3 days; a reset button brings it back to now.
- Large: the day's temperature by hour as bars. Extra large: 3 day cards you can tap.

## Sky Clock

![Sky Clock](screenshots/showcase/sky-clock.png)

- Live time, the date, a part-of-day word and the next sunrise or sunset.
- The sky changes with your local sunrise and sunset, worked out on the phone. No network calls.
- Large: the colours of the whole day with now marked. Extra large: the moon now and its next phases.

## Contest Radar

![Contest Radar](screenshots/showcase/contest-radar.png)

- The next contest on a split-flap countdown, then the ones after it, from the Codeforces, LeetCode, AtCoder and CodeChef public lists.
- A week strip of contest days and the LeetCode daily problem.

![Contest Radar on iPad](screenshots/showcase/contest-radar-ipad.png)

## Air & Wear

![Air & Wear](screenshots/showcase/air-wear.png)

- A tee, long sleeve, sweater, jacket or coat on a hanger, picked from the feels-like temperature, rain and wind ([Open-Meteo](https://open-meteo.com)).
- Air quality as haze bands, with advice such as "Take a mask". Extra large adds 12 hours of air quality.

## Money Month

![Money Month](screenshots/showcase/money-month.png)

- Set your monthly budget once. One bar shows what you spent, what you saved and what is free, with a marker where spending should be by today.
- Tap "Spent" or "Save": the allowance for today, the bar and the burn-down chart move. Undo is one tap away.
- All data stays on the phone.

![Money Month before and after taps](screenshots/showcase/money-month-tap.png)

## Office Steps

![Office Steps](screenshots/showcase/office-steps.png)

- Every day you tap Check in counts on: Day 1, Day 2, Day 3 at the new job.
- This week's 7 footprints walk to the office tower, whose windows light up when you are in. The sky changes with the hour.
- Large: streak, this week and this month. Extra large: a month of office days.

![Office Steps before and after a tap](screenshots/showcase/office-steps-tap.png)

![Office Steps on iPad](screenshots/showcase/office-steps-ipad.png)

## Commit Quest

![Commit Quest](screenshots/showcase/commit-quest.png)

- Your GitHub contribution graph as an 8-bit level, the year's total in chunky pixel digits, a robot that smiles once you contributed today, and a coin for each of today's contributions.
- Streak, today and best day. Extra large shows the full year. Set any GitHub username in Edit Widget.
- Data from the free [GitHub contributions API](https://github.com/grubersjoe/github-contributions-api).

![Commit Quest on iPad](screenshots/showcase/commit-quest-ipad.png)

## Solve Poster

![Solve Poster](screenshots/showcase/solve-poster.png)

- Problems solved, with a blue circle, a red square and a black half-disc sized by Easy, Medium and Hard.
- Your submission graph as dots, your streak, and a strip with today's daily problem that opens it.
- Set any LeetCode username in Edit Widget, yours or a friend's.

![Solve Poster light and dark](screenshots/showcase/solve-poster-dark.png)

![Solve Poster on iPad](screenshots/showcase/solve-poster-ipad.png)

<details>
<summary>The first, colourful version of Sky Clock and Living Weather</summary>

![Sky Clock and Living Weather](screenshots/hero.png)

| Sky Clock | Living Weather |
| --- | --- |
| ![](screenshots/medium/blue-seaside-clock.png) | ![](screenshots/medium/fog-seaside-weather.png) |
| ![](screenshots/medium/golden-seaside-clock.png) | ![](screenshots/medium/storm-country-weather.png) |
| ![](screenshots/medium/sunset-lake-clock.png) | ![](screenshots/medium/golden-country-weather.png) |
| ![](screenshots/medium/night-city-clock.png) | ![](screenshots/medium/night-seaside-weather.png) |

</details>

The pictures use sample places, times and data, rendered from the widget code as the app lays it out.

## Files

```
<widget>/widget.js      the widget's code
<widget>/widget.json    its name, look and permissions
screenshots/showcase/   pictures of every size
```

## How it works

`widget.js` is plain JavaScript for the Claude app's widget runtime. `render()` returns a tree of SwiftUI-style nodes (`VStack`, `Text`, `Path`, `Dots`…) that the app draws with WidgetKit. Taps run actions that change the widget's saved state, and timeline entries keep it moving between refreshes. Everything is drawn in code: there are no image files in the widgets. None of them needs an API key.
