import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        <title>EcoColeta — Pontos de Coleta de Materiais Recicláveis</title>
        <meta
          name="description"
          content="Encontre pontos de coleta de materiais recicláveis e gerencie pontos, materiais e usuários no EcoColeta."
        />
        <meta
          property="og:title"
          content="EcoColeta — Pontos de Coleta de Materiais Recicláveis"
        />
        <meta
          property="og:description"
          content="Encontre pontos de coleta de materiais recicláveis e gerencie pontos, materiais e usuários no EcoColeta."
        />
        <meta property="og:type" content="website" />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root {
                height: 100%;
                background-color: #F6F8F6;
              }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
