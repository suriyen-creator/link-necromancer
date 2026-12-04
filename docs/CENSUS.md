# Graveyard census

How dead are real READMEs? On **4 December 2026** we ran 31 public READMEs through the live
app (`scripts/census.mts`) to find out. The raw results, link by link, are in
[`docs/census/`](census/).

## Headline

- **46 dead links found, and 43 of them (93%) had an archived copy** that Link Necromancer
  could put back (AngularJS, which is in both groups, is counted once). The links usually still exist; they're just buried in the Wayback Machine.
- **Maintained projects are mostly fine:** 11 dead links out of 766 (1.4%), and all 11 were raised.
- **Abandoned link lists rot fastest:** in `awesome-interview-questions` (archived),
  **21 of the first 150 links are dead (14%)**, and 20 of them were raised.
- **"Restless" matters:** 91 link checks got a 403 or 429 from our server (bot protection or rate
  limiting; most often npmjs.com, Medium, Stack Overflow and Reddit). They may well work in a browser,
  which is why the app never calls them dead or rewrites them by default.

## How the sample was picked

Two groups, picked by rule so we couldn't cherry-pick:

1. **Well-known, long-lived JavaScript projects (17):** React, Express, jQuery, Bootstrap, Lodash,
   Moment, three.js, AngularJS, Backbone, Bower, Grunt, request, socket.io, commander.js,
   HTML5 Boilerplate, plus two large lists (awesome-nodejs, awesome-python).
2. **The 15 most-starred archived repositories on GitHub**
   (`gh search repos "archived:true" --sort stars --limit 15`), i.e. projects nobody maintains
   any more. AngularJS happens to be in both groups.

Lists with more than 150 links were checked up to their first 150 links, the same limit the app has.

## Results

### Group 1: maintained projects (766 links)

| repo | links checked | alive | dead | raised | restless |
|---|---|---|---|---|---|
| angular/angular.js | 16 | 12 | 3 | 3 | 1 |
| bower/bower | 23 | 21 | 0 | 0 | 2 |
| expressjs/express | 87 | 83 | 0 | 0 | 3 |
| facebook/react | 30 | 29 | 0 | 0 | 1 |
| gruntjs/grunt | 8 | 8 | 0 | 0 | 0 |
| h5bp/html5-boilerplate | 19 | 17 | 0 | 0 | 2 |
| jashkenas/backbone | 9 | 8 | 0 | 0 | 1 |
| jquery/jquery | 27 | 25 | 2 | 2 | 0 |
| lodash/lodash | 27 | 19 | 0 | 0 | 8 |
| moment/moment | 23 | 20 | 0 | 0 | 3 |
| mrdoob/three.js | 19 | 15 | 1 | 1 | 3 |
| request/request | 63 | 56 | 4 | 4 | 3 |
| sindresorhus/awesome-nodejs | 150 (of 596) | 149 | 1 | 1 | 0 |
| socketio/socket.io | 12 | 10 | 0 | 0 | 2 |
| tj/commander.js | 14 | 11 | 0 | 0 | 3 |
| twbs/bootstrap | 89 | 82 | 0 | 0 | 6 |
| vinta/awesome-python | 150 (of 606) | 150 | 0 | 0 | 0 |

### Group 2: the 15 most-starred archived repos (650 links)

| repo | links checked | alive | dead | raised | restless |
|---|---|---|---|---|---|
| DopplerHQ/awesome-interview-questions | 150 (of 352) | 100 | 21 | 20 | 29 |
| sdmg15/Best-websites-a-programmer-should-visit | 150 (of 706) | 124 | 7 | 7 | 19 |
| angular/angular.js | 16 | 12 | 3 | 3 | 1 |
| minio/minio | 31 | 26 | 2 | 2 | 2 |
| AntonOsika/gpt-engineer | 25 | 23 | 1 | 1 | 1 |
| atom/atom | 21 | 20 | 1 | 0 | 0 |
| base/node | 17 | 16 | 1 | 1 | 0 |
| daytonaio/daytona | 40 | 38 | 1 | 0 | 1 |
| p-e-w/heretic | 35 | 33 | 1 | 1 | 1 |
| FlowiseAI/Flowise | 40 | 38 | 0 | 0 | 0 |
| localstack/localstack | 36 | 34 | 0 | 0 | 2 |
| microsoft/autogen | 65 | 65 | 0 | 0 | 0 |
| pocketbase/pocketbase | 16 | 16 | 0 | 0 | 0 |
| maybe-finance/maybe | 7 | 6 | 0 | 0 | 0 |
| gsd-build/get-shit-done | 1 | 1 | 0 | 0 | 0 |

A few links in each group were refused by the SSRF guard (for example `http://localhost:3000` in
the Express README). That is intended, and they are not counted as alive or dead.

## What can go wrong with these numbers

- **A timeout counts as dead.** 5 of the 46 dead links timed out (for example `gnu.org/licenses`,
  which is alive but slow from some networks). A single run can call a slow site dead. In the app
  you see the reason ("Timed out") and decide before anything is rewritten.
- **Soft 404s are invisible.** A page that answers 200 with "not found" in the body counts as alive.
- **It's a snapshot.** Link health changes daily; rerun `scripts/census.mts` to get today's numbers.
- **Our first local run was wrong.** Run from a laptop on a congested connection, DNS failures made
  the entire Bootstrap README look dead. The numbers above come from the deployed app on Vercel
  instead, which is what users get.
