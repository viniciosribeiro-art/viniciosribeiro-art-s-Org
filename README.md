# Nautica SaaS Premium (Starter)

Base arquitetural para um sistema completo de reservas de passeios de lancha (SaaS multiempresa), com foco em escalabilidade, segurança e UX premium.

## O que já foi estruturado
- Arquitetura modular e roadmap em `docs/ARCHITECTURE.md`
- Modelagem inicial Prisma com multi-tenant em `prisma/schema.prisma`
- API starter (Express + TypeScript) com healthcheck em `apps/api/src/server.ts`
- Infra local com PostgreSQL + Redis + API em `docker-compose.yml`
- Mapa de rotas alvo do frontend em `apps/web/ROUTES.md`

## Como rodar
```bash
npm install
npm run dev
```

### Rodar stack backend local
```bash
docker compose up
```

API health:
- `GET http://localhost:4000/health`

## Próximos passos de implementação
1. Migrar frontend para Next.js App Router e i18n (pt-BR/en/es).
2. Implementar autenticação JWT + refresh token + RBAC.
3. Implementar CRUD de passeios e motor de reservas com bloqueio de vagas.
4. Integrar pagamentos (Stripe, Mercado Pago, Pix).
5. Implementar painel admin e painel cliente.
6. Integrar assistente IA com contexto persistente.
