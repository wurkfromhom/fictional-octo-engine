import cron from 'node-cron';
import { runCategorization } from './categorizer.js';
import { getStore } from './store.js';

export function startScheduler() {
  // Run every morning at 8:00 AM (server local time)
  cron.schedule('0 8 * * *', async () => {
    const { authenticated, running } = getStore();
    if (!authenticated || running) return;

    console.log('[Scheduler] Running morning email categorization...');
    try {
      const results = await runCategorization();
      console.log(
        `[Scheduler] Done — Important: ${results.important.length}, ` +
          `Not Important: ${results.notImportant.length}, ` +
          `Trash: ${results.trash.length}`
      );
    } catch (err) {
      console.error('[Scheduler] Error:', err.message);
    }
  });

  console.log('[Scheduler] Morning email check scheduled for 8:00 AM daily');
}
