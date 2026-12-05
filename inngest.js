import { Inngest, step } from 'inngest';
import { reports } from './reports.js';

export const inngest = new Inngest({ id: 'report-api' });

const sayHello = inngest.createFunction(
    { id: 'say-hello', triggers:[{ event: 'test/hello'}]},
    async ({step})=>{
        await step.sleep('wait-five-seconds', '5s');
        return 'Hello from the background!';
    }
);

const makeReport = inngest.createFunction(
    {id: 'make-report', retries:2, triggers:[{ event: 'report/requested'}]},
    async({ event, step }) =>{
        const {id,topic} = event.data;

        await step.sleep('do-the-slow-work', '8s');

        await step.run('build-report', ()=>{
            if (topic === 'fail'){
                throw new Error('The report oven is broken!')
            }
            const result = `Report about ${topic}`;
            reports.set(id, { id, topic, status: 'done', result });
            return result;
        });
    }
);

const heartbeat = inngest.createFunction(
    {id: 'heartbeat', triggers: [{ cron: '* * * * *'}] },
    async ({step}) => {
        return await step.run('log-summary', ()=>{
            const counts = { pending:0, done:0, failed:0};
            for (const report of reports.values()){
                counts[report.status] +=1;
            }
            const summary = `heartbeat: pending=${counts.pending} done=${counts.done} failed=${counts.failed}`;
            console.log(summary);
            return summary;
        });
    }
);

export const functions = [sayHello, makeReport, heartbeat];