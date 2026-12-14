FROM node:22-alpine AS builder
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Read by Vite at build time. Empty = "Back to admin" link hidden, API on the same origin.
ARG VITE_ADMIN_PANEL_URL=""
ARG VITE_API_URL=""
ENV VITE_ADMIN_PANEL_URL=$VITE_ADMIN_PANEL_URL VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=builder /src/dist /usr/share/nginx/html/app
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
