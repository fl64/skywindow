FROM nginx:stable-alpine
WORKDIR /usr/share/nginx/html
COPY index.html sources.html ./
COPY css/ css/
COPY js/ js/
COPY vendor/ vendor/
# Keep relative module imports and worker URLs inside the same release.
RUN set -eu -o pipefail; \
    release="$(find index.html css js vendor -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum | cut -d' ' -f1)"; \
    mkdir -p "assets/$release"; \
    ln -s ../../css ../../js ../../vendor "assets/$release/"; \
    sed -i -E "s@(src|href)=\"(css|js|vendor)/@\\1=\"assets/$release/\\2/@g" index.html
COPY data/ data/
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN mkdir -p /opt/orbits /opt/catalogs && chown 65534:65534 /opt/orbits /opt/catalogs
