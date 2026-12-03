import { NextResponse } from 'next/server'

export const dynamic = 'force-static'

/** Description de l'API agent (publique, sans donnée du site) : à donner à Searchable ou à un assistant IA. */
export function GET() {
  const bearer = [{ bearerAuth: [] }]
  return NextResponse.json({
    openapi: '3.0.3',
    info: {
      title: 'Happy Humans — API agent (SEO / GEO)',
      version: '1.0.0',
      description: 'Propose des modifications de textes dans le brouillon du CMS. Rien n’est publié sans validation de Monica dans l’admin.',
    },
    components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', description: 'Jeton créé dans l’admin (Connexions → API pour agents). Commence par hhag_.' } } },
    paths: {
      '/api/agent/pages': {
        get: {
          summary: 'Champs modifiables et valeurs actuelles',
          security: bearer,
          parameters: [{ name: 'page', in: 'query', required: false, schema: { type: 'string' }, description: 'Limiter à une page (ex. coaching)' }],
          responses: { '200': { description: 'Pages, champs (clé, libellé, type) et valeurs : published (en ligne), draft (en attente)' }, '401': { description: 'Jeton absent ou invalide' } },
        },
      },
      '/api/agent/content': {
        put: {
          summary: 'Écrire dans le brouillon d’une page',
          security: bearer,
          requestBody: {
            required: true,
            content: { 'application/json': { schema: {
              type: 'object', required: ['page', 'fields'],
              properties: {
                page: { type: 'string', example: 'coaching' },
                fields: { type: 'object', additionalProperties: { type: 'string' }, example: { seo_title: 'Coaching individuel — Happy Humans', seo_description: '…' } },
              },
            } } },
          },
          responses: { '200': { description: 'Brouillon enregistré (rien n’est en ligne)' }, '400': { description: 'Champ inconnu ou valeur refusée' }, '401': { description: 'Jeton absent ou invalide' } },
        },
      },
    },
  })
}
