#!/bin/sh
set -e
echo "Running bootstrap..."
npm run bootstrap
echo "Running migrations..."
npm run migrate
echo "Starting server..."
exec ${START_CMD:-node dist/server.js}
