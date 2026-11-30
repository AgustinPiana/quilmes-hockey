import { defineType, defineField, defineArrayMember } from 'sanity';

const categorias = ['Damas', 'Caballeros', 'Primera', 'Formativas', 'Selecciones', 'Club', 'Trámites', 'Infraestructura', 'Eventos'];

const slugificar = (texto) =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

export const novedad = defineType({
  name: 'novedad',
  title: 'Novedad',
  type: 'document',
  fields: [
    defineField({
      name: 'titulo',
      title: 'Título',
      type: 'string',
      validation: (r) => [r.required(), r.max(110).warning('Mejor un título corto: más de 110 caracteres se corta en Google.')],
    }),
    defineField({
      name: 'slug',
      title: 'Dirección de la nota',
      description: 'Tocá "Generar" para armarla desde el título. Es la parte final del link: /novedades/…',
      type: 'slug',
      options: { source: 'titulo', maxLength: 80, slugify: slugificar },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'fecha',
      title: 'Fecha',
      type: 'date',
      options: { dateFormat: 'DD/MM/YYYY' },
      initialValue: () => new Date().toISOString().slice(0, 10),
      description: 'Las notas se ordenan por fecha: la más nueva aparece primera y destacada en el inicio.',
    }),
    defineField({
      name: 'etiqueta',
      title: 'Texto en lugar de la fecha',
      type: 'string',
      description: 'Opcional. Solo si la nota no tiene fecha exacta, por ejemplo "Temporada 2026" o "Del archivo".',
    }),
    defineField({
      name: 'categoria',
      title: 'Categoría',
      type: 'string',
      options: { list: categorias, layout: 'radio', direction: 'horizontal' },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'resumen',
      title: 'Resumen',
      type: 'text',
      rows: 3,
      description: 'Una o dos oraciones. Se ve en la tarjeta, en Google y al compartir el link por WhatsApp.',
      validation: (r) => r.required().max(240),
    }),
    defineField({
      name: 'imagen',
      title: 'Foto principal',
      type: 'image',
      options: { hotspot: true },
      description: 'Horizontal y de buena calidad. Marcá el centro de interés para que no se corte mal.',
      fields: [
        defineField({
          name: 'alt',
          title: 'Descripción de la foto',
          type: 'string',
          description: 'Qué se ve en la foto (para Google y lectores de pantalla).',
        }),
      ],
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'cuerpo',
      title: 'Texto de la nota',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Subtítulo', value: 'h3' },
          ],
          lists: [
            { title: 'Lista', value: 'bullet' },
            { title: 'Lista numerada', value: 'number' },
          ],
          marks: {
            decorators: [
              { title: 'Negrita', value: 'strong' },
              { title: 'Cursiva', value: 'em' },
            ],
            annotations: [
              {
                name: 'link',
                type: 'object',
                title: 'Link',
                fields: [
                  {
                    name: 'href',
                    type: 'url',
                    title: 'Dirección',
                    validation: (r) => r.uri({ allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel'] }),
                  },
                ],
              },
            ],
          },
        }),
        defineArrayMember({
          type: 'image',
          title: 'Foto',
          options: { hotspot: true },
          fields: [
            { name: 'alt', type: 'string', title: 'Descripción de la foto' },
            { name: 'epigrafe', type: 'string', title: 'Epígrafe' },
          ],
        }),
        defineArrayMember({
          name: 'video',
          type: 'object',
          title: 'Video de YouTube',
          fields: [{ name: 'url', type: 'url', title: 'Link del video', validation: (r) => r.required() }],
          preview: { select: { title: 'url' }, prepare: ({ title }) => ({ title: 'Video: ' + (title || '') }) },
        }),
      ],
    }),
    defineField({
      name: 'enlace',
      title: 'Botón al final (opcional)',
      type: 'object',
      description: 'Por ejemplo "Ir al formulario de inscripción".',
      options: { collapsible: true, collapsed: true },
      fields: [
        { name: 'texto', type: 'string', title: 'Texto del botón' },
        {
          name: 'url',
          type: 'url',
          title: 'Link',
          validation: (r) => r.uri({ allowRelative: true, scheme: ['http', 'https', 'mailto'] }),
        },
      ],
    }),
  ],
  orderings: [{ title: 'Fecha, más nuevas primero', name: 'fechaDesc', by: [{ field: 'fecha', direction: 'desc' }] }],
  preview: {
    select: { title: 'titulo', fecha: 'fecha', etiqueta: 'etiqueta', categoria: 'categoria', media: 'imagen' },
    prepare: ({ title, fecha, etiqueta, categoria, media }) => ({
      title,
      subtitle: [categoria, fecha ? fecha.split('-').reverse().join('/') : etiqueta].filter(Boolean).join(' · '),
      media,
    }),
  },
});
