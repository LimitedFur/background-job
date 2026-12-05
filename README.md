# background-job

A request with no topic gets a 400 and no job is created, because bad input can never succeed however many times it is tried; a job that fails because of a problem at that moment (the broken oven that the `fail` topic stands in for) is worth retrying, so Inngest runs it again automatically with a wait between attempts.