FROM nginx:stable-alpine
WORKDIR /usr/share/nginx/html
COPY index.html ./
COPY css/ css/
COPY js/ js/
COPY data/ data/
COPY vendor/ vendor/
