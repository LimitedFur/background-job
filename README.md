# background-job

A small Express API that accepts report requests instantly (HTTP 202) and builds them in the background with [Inngest](https://www.inngest.com). It shows three background-job ideas: accept now and work later, automatic retries, and a cron schedule.

Reports are kept in memory, so restarting the server forgets them.

Built and tested with Node.js 22.

## Run it

Setup, once:
```
npm install
```

Terminal 1, the API (port 3000):
```
INNGEST_DEV=1 npm start
```

Terminal 2, the Inngest Dev Server (dashboard at http://localhost:8288):
```
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
```

`INNGEST_DEV=1` is required. Without it the Inngest SDK expects a production signing key, and `/api/inngest` returns a 500 error.

Try it:

```
curl -i -X POST http://localhost:3000/reports -H "Content-Type: application/json" -d '{"topic":"cats"}'
curl -s http://localhost:3000/reports/<id from the response>
```

## Endpoints

| Method | Path | What it does |
|---|---|---|
| GET | `/health` | Returns `{"status":"ok"}` |
| POST | `/reports` | Body `{"topic":"..."}`. Saves a pending report, sends the `report/requested` event, returns 202 with `{id, status}`. Returns 400 if `topic` is missing |
| GET | `/reports/:id` | Returns the saved report (`pending`, later `done` with a `result`). Returns 404 for an unknown id |
| any | `/api/inngest` | The endpoint Inngest uses to run the functions below |

## Inngest functions

| Function | Trigger | What it does |
|---|---|---|
| `say-hello` | event `test/hello` | Sleeps 5 seconds, returns "Hello from the background!" |
| `make-report` | event `report/requested` | Sleeps 8 seconds, then a `build-report` step saves the report as `done` with a result. `retries: 2`. The topic `fail` throws on purpose |
| `heartbeat` | cron `* * * * *` (every minute, for testing) | Returns how many reports are pending, done and failed |

## Proof

The POST returns in 38 ms although the job takes 8 seconds (some headers trimmed):

```
$ time curl -i -X POST http://localhost:3000/reports -H "Content-Type: application/json" -d '{"topic":"cats"}'
HTTP/1.1 202 Accepted
Content-Type: application/json; charset=utf-8
Content-Length: 64

{"id":"de48a329-2eda-499e-9489-2fbc990161d6","status":"pending"}
real    0m0.038s
```

The two polls come from a separate run, so the id differs. The first poll came straight after the POST, the second about 15 seconds later:

```
$ curl -s http://localhost:3000/reports/47362589-ce98-4d94-a375-ec08c63f85cf
{"id":"47362589-ce98-4d94-a375-ec08c63f85cf","topic":"cats","status":"pending"}

$ curl -s http://localhost:3000/reports/47362589-ce98-4d94-a375-ec08c63f85cf
{"id":"47362589-ce98-4d94-a375-ec08c63f85cf","topic":"cats","status":"done","result":"Report about cats"}
```

## Stage 3: retries and bad input

A request with no topic gets a 400 and no job is created, because bad input can never succeed however many times it is tried; a job that fails because of a problem at that moment (the broken oven that the `fail` topic stands in for) is worth retrying, so Inngest runs it again automatically with a wait between attempts.

A `fail` report's run ended as Failed after 3 attempts (numbered 0, 1 and 2), about 1 minute 25 seconds in total.

## Stage 4: cron

Every day at 08:00 is `0 8 * * *` (minute 0, hour 8, every day, month and weekday).

Every Sunday at 22:00 is `0 22 * * 0` (minute 0, hour 22, any day of the month, any month, weekday 0 which is Sunday).

Inngest reads these in UTC unless a time zone is given, so 08:00 in Shanghai would be written `TZ=Asia/Shanghai 0 8 * * *`.

## Known limits

- Reports live in an in-memory map and are lost on restart.
- A report whose job fails stays `pending`, because nothing writes a `failed` status. The heartbeat's `failed` count is therefore always 0.
## Dashboard

![Inngest dashboard showing my runs](dashboard.png)
