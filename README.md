# Living Widgets

Two illustrated iPhone Home Screen widgets, **Sky Clock** and **Living Weather**, where a living landscape sits behind your time and your weather. The sky follows the real sun where you are, so both widgets change colour through the day: pink dawn, bright blue day, golden hour, magenta sunset, violet dusk, and a starry night with the moon in its real phase.

![Sky Clock and Living Weather](screenshots/hero.png)

| At sunset | At night | Large size |
| --- | --- | --- |
| ![Home Screen at sunset](screenshots/home-sunset.png) | ![Home Screen at night](screenshots/home-night.png) | ![Home Screen with a large widget](screenshots/home-large.png) |

The two medium widgets are mirror images of each other: the clock puts its words on the left 40% and the scene on the right 60%, and the weather does the opposite.

Built with Claude's iPhone widget builder. They run as widgets of the Claude iOS app (iOS 26.4 or later).

## Sky Clock

![A day of the Sky Clock](screenshots/sky-clock-day.png)

- Large live time, the date, a part-of-day word (Dawn, Morning, Golden hour, Sunset, Dusk, Evening…) and the next sunrise or sunset.
- The sky blends through 8 colour moods tied to your local sunrise and sunset, worked out on the phone from your location.
- **Large:** a strip with the colours of the whole day and now marked, plus sunrise, sunset and hours of daylight.
- **Extra large:** the moon now and its next 3 main phases with dates.
- **Lock Screen:** the next sunrise or sunset and the moon's phase.
- No network calls. The location (rounded to about 1 km) never leaves the phone.

## Living Weather

![Living Weather in 8 kinds of weather](screenshots/living-weather-moods.png)

- Current weather from [Open-Meteo](https://open-meteo.com) (no API key), drawn as a scene: sun, moon, clouds, a low cloud deck, rain veils, rain, snow, fog banks, hail, lightning in storms, a rainbow after showers, and wind that bends the palms and raises whitecaps.
- Tap the arrows to move through the hours of the next 3 days. A reset button brings it back to now.
- **Large:** the day's temperature by hour as bars, with the shown hour marked.
- **Extra large:** 3 day cards you can tap.
- **Lock Screen:** temperature gauge, conditions, high and low.

## Every size

![Small widgets](screenshots/small-sizes.png)

![Large widgets](screenshots/large-sizes.png)

![Extra large widgets](screenshots/extra-large-sizes.png)

## Four scenes

Seaside (lighthouse, sailing boat, huts and palms), Mountain lake (snowy peaks, reflections, canoe, cabin with smoke), City (skyline with lit windows, a suspension bridge, the bay) and Countryside (fields, barn and silo, an oak, grazing sheep). By default each day gets a new one. You can also pick one under Scene in Edit Widget.

Everything is drawn with vector paths in code. There are no image files.

<details>
<summary>All 16 medium pictures</summary>

| Sky Clock | Living Weather |
| --- | --- |
| ![](screenshots/medium/blue-seaside-clock.png) | ![](screenshots/medium/fog-seaside-weather.png) |
| ![](screenshots/medium/dawn-country-clock.png) | ![](screenshots/medium/snow-lake-weather.png) |
| ![](screenshots/medium/morning-lake-clock.png) | ![](screenshots/medium/showers-lake-weather.png) |
| ![](screenshots/medium/day-city-clock.png) | ![](screenshots/medium/rain-city-weather.png) |
| ![](screenshots/medium/golden-seaside-clock.png) | ![](screenshots/medium/storm-country-weather.png) |
| ![](screenshots/medium/sunset-lake-clock.png) | ![](screenshots/medium/golden-country-weather.png) |
| ![](screenshots/medium/dusk-country-clock.png) | ![](screenshots/medium/dusk-city-weather.png) |
| ![](screenshots/medium/night-city-clock.png) | ![](screenshots/medium/night-seaside-weather.png) |

</details>

The pictures use sample places, times and weather, rendered from the widget code as the app lays it out.

## Files

```
sky-clock/widget.js         the widget's code
sky-clock/widget.json       its name, look and permissions
living-weather/widget.js
living-weather/widget.json
screenshots/                pictures of the widgets
```

## How it works

`widget.js` is plain JavaScript for the Claude app's widget runtime. `render()` returns a tree of SwiftUI-style nodes (`VStack`, `Text`, `Path`, `Capsule`…) that the app draws with WidgetKit. Timeline entries keep the sky moving between refreshes: every 20 minutes for the clock, every hour for the weather. The live time is drawn by iOS itself, so it is always exact.

- Sunrise and sunset: the formulas used by [SunCalc](https://github.com/mourner/suncalc).
- Moon phases: Jean Meeus, *Astronomical Algorithms*, chapter 49.
- Weather data: [Open-Meteo](https://open-meteo.com).

To use them, open a chat in the Claude iPhone app and ask Claude to make a Home Screen widget from this code.
