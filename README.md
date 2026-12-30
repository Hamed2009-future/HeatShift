# HeatShift — Plan around the heat

**HackTheCure 2026 · Environmental Development**

HeatShift is a privacy-conscious school heat-exposure planning prototype. It helps teachers and activity organizers compare two proposed activity scenarios, inspect a transparent estimate of shaded heat index, and produce a draft review checklist before consulting local weather warnings and school policy.

## Try it
Run from this project directory:

```sh
python3 -m http.server 8000
```
Open http://localhost:8000 and use the example or edit both plans. No API key, sign-in, package install, or network is required for the core planner; source links require internet.

### Judge walkthrough
1. Start at the example: 32 participants, 45-minute school practice.
2. Plan A shows a fictional midday, 37°C / 55% RH scenario in direct sun; Plan B shows a fictional earlier, 29°C / 55% RH scenario with shade and 25 outdoor minutes.
3. The comparison shows 640 fewer scheduled outdoor participant-minutes (32 × 20). This is a planning proxy, not a clinical prediction.
4. Change conditions, units, setting or duration. Try moving the alternative indoors; outdoor minutes become zero, while the heat index still describes outdoor weather.
5. Mark confirmed preparedness items and local warning status; review flags. An active alert remains prominent. Save the draft locally and download or print the review.
6. Review the original evidence links and calculation limitations.

## Architecture and checks
- `index.html`: accessible semantic planner and evidence section.
- `styles.css`: responsive dashboard, printing, reduced-motion styles.
- `heat.mjs`: deterministic numerical method, comparison, validation and review export.
- `app.mjs`: input, local save, unit switching, accessible and reactive display.
- `tests/heat.test.mjs`: Node test runner with 11 tests, including published NWS examples and edge cases.
- `docs/PRODUCT.md`: scope and limitations.

```sh
node --test tests/heat.test.mjs
```

## Evidence and scientific limits

- [National Weather Service: heat index calculation](https://www.weather.gov/ctp/heat) — simple estimate and Rothfusz regression, applicable to shaded conditions.
- [National Weather Service: heat index and WBGT](https://www.weather.gov/mpx/wbgt) — sun, wind and other factors beyond heat index; actual on-site WBGT can be important for strenuous outdoor activity.
- [WHO: heat and health](https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health) — global burden and prevention.
- [CDC: heat and athletes](https://www.cdc.gov/heat-health/risk-factors/heat-and-athletes.html) — practical considerations for activity, water, and monitoring.
- [UNICEF: Protecting children from heat stress (2023)](https://www.unicef.org/media/139926/file/Protecting-children-from-heat-stress-A-technical-note-2023.pdf) — school preparedness, shade, shifts in play time and cooling.

Heat index is an approximation, not a personal risk score. Its regression may be invalid at extreme conditions. The prototype accepts 20–40°C / 20–90% RH, applies the published NWS method and withholds estimates above 140°F rather than imply precision. The category thresholds are general NWS labels, not school cancellation thresholds. No correction for solar radiation is guessed. Check actual weather, warnings, local policies, on-site WBGT and professional guidance. No estimate or completed checklist clears an activity as safe.

## Impact and feasibility
School staff can compare a proposed session against a shorter, earlier or indoor alternative without an API account. Outdoor participant-minutes quantify scheduled exposure changes only. A real deployment would require local policy integration, usability feedback from schools, validated on-site measurements, accessibility review and a prospective pilot. No actual users, health improvement, or validated prevention impact are claimed.

## Privacy and originality
No personal health data, server, credentials, analytics, tracking, accounts, or live forecast are used. All plan data is stored only in the browser when Save is clicked. Example weather and participant counts are synthetic. This is a newly developed HackTheCure prototype. ChatGPT/Codex assisted the research, design, implementation and testing; all external guidance is credited above. The team should review and verify the project before submitting.
