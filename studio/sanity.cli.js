import { defineCliConfig } from 'sanity/cli';
import { projectId, dataset } from './proyecto.js';

export default defineCliConfig({
  api: { projectId, dataset },
  // El panel queda publicado en https://quilmes-hockey.sanity.studio
  studioHost: 'quilmes-hockey',
  deployment: { autoUpdates: true, appId: 'pi0povzykoys1taehkc9vrr3' },
});
