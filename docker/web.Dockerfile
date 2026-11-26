FROM node:24-alpine AS build

RUN corepack enable && corepack prepare pnpm@12.9.0 --activate
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --dir packages/domain build && pnpm --dir apps/web build

FROM nginx:alpine
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
EXPOSE 5173
