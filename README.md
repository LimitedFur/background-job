# background-job

A request with no topic gets a 400 and no job is created, because bad input can never succeed however many times it is tried; a job that fails because of a problem at that moment (the broken oven that the `fail` topic stands in for) is worth retrying, so Inngest runs it again automatically with a wait between attempts.

## Cron

Every day at 08:00 is `0 8 * * *` (minute 0, hour 8, every day, month and weekday).

Every Sunday at 22:00 is `0 22 * * 0` (minute 0, hour 22, any day of the month, any month, weekday 0 which is Sunday).

Inngest reads these in UTC unless a time zone is given, so 08:00 in Shanghai would be written `TZ=Asia/Shanghai 0 8 * * *`.