# Next.js in standalone output, on Node LTS. The runtime image also carries
# scripts/ and db/; the standalone output holds the pg module the application
# uses, so UstaWork's lifecycle commands (node scripts/migrate.mjs,
# node scripts/demo.mjs) run in the same image.
FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/db ./db
# The runtime runs node only: the package managers the base image carries
# (npm, npx, corepack, yarn) and their own dependencies are left out, so the
# published image ships nothing it never runs. The application's files stay
# root's; only Next.js's cache is writable. Alpine's own security fixes are
# taken at every build (apk upgrade): the Node image is rebuilt later than
# Alpine ships them (busybox 1.38.0-r13, December 2026).
RUN apk upgrade --no-cache \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-v* \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg \
  && chmod -R a+rX /app/.next/static /app/public /app/scripts /app/db \
  && mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=4s --start-period=10s --retries=6 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server.js"]
