# Sistema SaaS Premium de Reservas Náuticas — Arquitetura

## Visão Geral
Arquitetura multi-tenant orientada a módulos com:
- **apps/web**: Next.js (App Router), TypeScript, Tailwind, shadcn/ui, Framer Motion.
- **apps/api**: Node.js + NestJS/Express style (neste starter: Express modular), Prisma, PostgreSQL, Redis.
- **Infra**: Docker Compose (web, api, postgres, redis, nginx), S3 compatible, observabilidade.

## Módulos
1. Institucional
2. Catálogo de passeios
3. Motor de reservas com anti-overbooking
4. Painel do cliente
5. Painel admin
6. Configurações globais
7. Assistente IA
8. Financeiro
9. Notificações
10. Avaliações
11. SEO/Marketing
12. Multiempresa
13. Operacional
14. Segurança
15. Relatórios
16. CMS
17. PWA
18. API/Webhooks
19. Auditoria
20. Experiência premium

## Domínios e entidades principais
- Tenant, Marina, Operator
- User, Role, Permission, Session
- Tour, TourSchedule, TourPricing, TourMedia, TourExtra
- Booking, BookingPassenger, BookingExtra, Waitlist
- Payment, Refund, Invoice, Receipt
- AIConversation, AIMessage, AIConfig
- Notification, NotificationTemplate
- Review, ReviewMedia
- Coupon, LoyaltyAccount, GiftCard, Affiliate
- Vessel, Crew, Maintenance, FuelLog
- AuditLog, SystemSetting

## Segurança
- JWT + refresh token rotativo
- RBAC com escopo por tenant
- Hash Argon2
- Rate limit por IP + usuário
- CSRF no painel
- Auditoria completa
- 2FA para admin

## Estratégia multi-tenant
- Coluna `tenantId` em tabelas de negócio.
- Middleware que resolve tenant por subdomínio/cabeçalho.
- Índices compostos por `tenantId` nas consultas críticas.

## IA
- Provedor abstrato (OpenAI/Gemini).
- Ferramentas para disponibilidade/preço/reserva.
- Memória por usuário + tenant.
- Escalonamento para humano via ticket.

## Roadmap sugerido
1. Base de autenticação + tenant
2. Catálogo de passeios
3. Checkout com pagamento
4. Área do cliente
5. Admin essencial
6. IA + notificações
7. Financeiro/relatórios
