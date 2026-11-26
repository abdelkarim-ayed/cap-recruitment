FROM node:24-alpine

RUN corepack enable && corepack prepare pnpm@12.9.0 --activate
WORKDIR /app

COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --dir packages/domain build && pnpm --dir apps/api build

ENV NODE_ENV=development \
    RECRUITMENT_RUNTIME_ROOT=/runtime \
    PORT=3000
EXPOSE 3000
CMD ["node", "apps/api/dist/main.js"]
