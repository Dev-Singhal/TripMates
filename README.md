# TripMates

A mobile app prototype for finding people to travel with: sign up, browse trips, see who is going, ask to join, create your own trip and plan it in the group chat.

**Try it:** https://dev-singhal.github.io/TripMates/

Plain HTML, CSS and JavaScript modules, with no build step. To run it locally, serve the folder, for example `python3 -m http.server`, and open the address it prints.

| File | What it holds |
|---|---|
| `app.js` | Start-up |
| `core.js`, `ui.js` | Navigation, shared state and components |
| `join.js`, `heroes.js` | Welcome and onboarding |
| `find.js`, `map.js` | Explore, trips, filters and the map |
| `mine.js` | Verification, create a trip and profile |
| `talk.js`, `attach.js` | Messages, group chat, polls and attachments |
| `data.js` | Sample people, places and trips |

People, dates and prices are samples. The map uses Natural Earth data (public domain). Activity icons are from Microsoft's Fluent Emoji (MIT licence).
