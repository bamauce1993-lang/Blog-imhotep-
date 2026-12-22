import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { EXAMPLE_ARTICLES, HERO_IMAGE, RUBRIQUES } from './src/data/editorialContent';

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectRouteMeta(
  templateHtml: string,
  meta: {
    title: string;
    description: string;
    image: string;
    routePath: string;
    ogType?: 'website' | 'article';
  },
  siteOrigin: string
): string {
  const fullImage = meta.image.startsWith('http')
    ? meta.image
    : `${siteOrigin}${meta.image}`;
  const fullUrl = siteOrigin ? `${siteOrigin}${meta.routePath}` : meta.routePath;
  const t = escapeAttr(meta.title);
  const d = escapeAttr(meta.description);
  const img = escapeAttr(fullImage);
  const url = escapeAttr(fullUrl);
  const ogType = meta.ogType || 'website';

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${d}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${t}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${d}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:image" content="${img}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:url" content="${url}" />`
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:type" content="${ogType}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${t}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:description" content="${d}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:image" content="${img}" />`
    );
}

export default defineConfig(() => {
  const siteOrigin = (process.env.APP_URL || '').replace(/\/+$/, '');

  return {
    appType: 'spa' as const,
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds.
      // Also pre-renders static HTML files with route-specific OpenGraph tags
      // so Facebook & WhatsApp read title, description, and image without JS.
      {
        name: 'copy-assets-and-prerender-og-routes',
        apply: 'build' as const,
        closeBundle(error?: Error): void {
          if (error) return;

          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }

          const indexHtmlPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexHtmlPath)) return;
          const templateHtml = fs.readFileSync(indexHtmlPath, 'utf-8');

          const staticPages: Array<{
            routePath: string;
            title: string;
            description: string;
            image: string;
            ogType?: 'website' | 'article';
          }> = [
            {
              routePath: '/rubriques',
              title: 'Rubriques — Les Enseignantes Silencieuses',
              description:
                'Six rubriques thématiques : botanique, sagesse africaine, science, philosophie, spiritualité et bibliothèque.',
              image: HERO_IMAGE,
            },
            {
              routePath: '/auteur',
              title: 'À propos de Maurice BATCHO — Les Enseignantes Silencieuses',
              description:
                'Maurice BATCHO est un auteur et passionné de connaissances, fondateur de Les Enseignantes Silencieuses.',
              image: HERO_IMAGE,
            },
            {
              routePath: '/audio',
              title: 'La Voix des Enseignantes Silencieuses — Maurice BATCHO',
              description:
                'Espace audio exclusif de Maurice BATCHO : pensées du jour, minutes botaniques, méditations et carnets vocaux.',
              image: HERO_IMAGE,
            },
            {
              routePath: '/cercle',
              title: 'Le Cercle des Curieux — Les Enseignantes Silencieuses',
              description:
                'Espace communautaire modéré autour des plantes, de la science, de la philosophie et des savoirs africains.',
              image: HERO_IMAGE,
            },
            {
              routePath: '/favoris',
              title: 'Mes favoris — Les Enseignantes Silencieuses',
              description: 'Votre sélection personnelle d’articles enregistrés.',
              image: HERO_IMAGE,
            },
            {
              routePath: '/charte',
              title: 'Charte éditoriale et confidentialité — Les Enseignantes Silencieuses',
              description:
                'Principes éditoriaux, étiquettes de discernement, avertissement médical et politique de confidentialité.',
              image: HERO_IMAGE,
            },
          ];

          for (const rub of RUBRIQUES) {
            staticPages.push({
              routePath: `/rubriques/${rub.slug}`,
              title: `${rub.title} — Les Enseignantes Silencieuses`,
              description: rub.description,
              image: rub.image || HERO_IMAGE,
            });
          }

          for (const art of EXAMPLE_ARTICLES) {
            staticPages.push({
              routePath: `/article/${art.slug}`,
              title: `${art.title} — Les Enseignantes Silencieuses`,
              description: art.subtitle,
              image: art.image || HERO_IMAGE,
              ogType: 'article',
            });
          }

          for (const page of staticPages) {
            const targetDir = path.join(distDir, page.routePath.replace(/^\/+/, ''));
            fs.mkdirSync(targetDir, { recursive: true });
            const html = injectRouteMeta(templateHtml, page, siteOrigin);
            fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf-8');
          }

          // Update root index.html with absolute origin when APP_URL is configured
          if (siteOrigin) {
            const rootHtml = injectRouteMeta(
              templateHtml,
              {
                routePath: '/',
                title: 'Les Enseignantes Silencieuses — Maurice BATCHO',
                description:
                  'Magazine numérique international et bibliothèque vivante du savoir, fondée par Maurice BATCHO. La nature enseigne. L’homme apprend à écouter.',
                image: HERO_IMAGE,
              },
              siteOrigin
            );
            fs.writeFileSync(indexHtmlPath, rootHtml, 'utf-8');
          }

          // Provide 404.html fallback for static hosts
          fs.writeFileSync(path.join(distDir, '404.html'), templateHtml, 'utf-8');
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react', 'three'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
