import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { esESLocale } from '@sanity/locale-es-es';
import { schemaTypes } from './schemas/index.js';
import { estructura } from './estructura.js';
import { projectId, dataset } from './proyecto.js';

export default defineConfig({
  name: 'quilmes-hockey',
  title: 'Quilmes Hockey',
  projectId,
  dataset,
  plugins: [structureTool({ structure: estructura }), esESLocale()],
  schema: { types: schemaTypes },
  document: {
    // Desde el botón "+" solo se pueden crear novedades
    newDocumentOptions: (prev) => prev.filter((t) => t.templateId === 'novedad'),
  },
});
