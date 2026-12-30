FROM node:22-bookworm-slim
WORKDIR /opt/shangao
COPY vendor/ws/ ./node_modules/ws/
COPY boot.mjs GLYPHS-LICENSE.txt QR-LICENSE.txt THREE-LICENSE.txt ./
COPY server/ ./server/
COPY shared/ ./shared/
COPY docs/ ./docs/
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3121 DATA_DIR=/var/lib/shangao/world
EXPOSE 3121
CMD ["node","boot.mjs"]
