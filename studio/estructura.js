export const estructura = (S) =>
  S.list()
    .title('Contenido')
    .items([
      S.listItem()
        .title('Novedades')
        .schemaType('novedad')
        .child(
          S.documentTypeList('novedad')
            .title('Novedades')
            .defaultOrdering([{ field: 'fecha', direction: 'desc' }])
        ),
    ]);
