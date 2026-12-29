FROM nginx:stable-alpine
WORKDIR /usr/share/nginx/html
COPY index.html ./
COPY css/ css/
COPY js/ js/
COPY data/ data/
COPY vendor/ vendor/
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN mkdir -p /opt/orbits /opt/catalogs && chown 65534:65534 /opt/orbits /opt/catalogs
