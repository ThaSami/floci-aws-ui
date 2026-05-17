#!/bin/sh
# Render the nginx config template from environment variables and emit the
# runtime config script that the SPA reads on first paint.
#
# This file is picked up by nginx:alpine's stock entrypoint (it runs
# /docker-entrypoint.d/*.sh in order before exec'ing nginx).

set -eu

: "${FLOCI_ENDPOINT:=http://localhost:4566}"
: "${FLOCI_DISPLAY_URL:=$FLOCI_ENDPOINT}"
: "${FLOCI_DEFAULT_REGION:=us-east-1}"

# 1) Render nginx config.
#
# nginx:alpine since 1.19 will pick up files in /etc/nginx/templates
# automatically (envsubst with NGINX_ENVSUBST_TEMPLATE_DIR), but spelling it
# out keeps this image's behavior obvious to readers.
TEMPLATE=/etc/nginx/templates/floci.conf.template
OUTPUT=/etc/nginx/conf.d/floci.conf
if [ -f "$TEMPLATE" ]; then
    envsubst '${FLOCI_ENDPOINT}' < "$TEMPLATE" > "$OUTPUT"
    echo "[floci-ui] rendered nginx config → $OUTPUT (upstream: $FLOCI_ENDPOINT)"
fi

# 2) Emit the runtime config script the SPA reads at first paint.
mkdir -p /usr/share/nginx/html/_floci
cat > /usr/share/nginx/html/_floci/config.js <<EOF
// Generated at container start — do not edit by hand.
window.__FLOCI_CONFIG__ = {
  displayEndpoint: "${FLOCI_DISPLAY_URL}",
  region: "${FLOCI_DEFAULT_REGION}"
};
EOF
echo "[floci-ui] wrote /_floci/config.js (displayEndpoint: $FLOCI_DISPLAY_URL, region: $FLOCI_DEFAULT_REGION)"
