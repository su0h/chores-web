# Stage 1: Build the Angular application
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run prod

# Stage 2: Create the final image
FROM nginx:stable-alpine

RUN apk add --no-cache gettext

COPY ./nginx/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist/chores/browser/ /usr/share/nginx/html
COPY --from=build /app/entrypoint.sh /app/entrypoint.sh

RUN chmod +x /app/entrypoint.sh
EXPOSE 4200
ENTRYPOINT ["/app/entrypoint.sh"]