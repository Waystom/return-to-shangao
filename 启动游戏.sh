#!/usr/bin/env bash
cd -- "$(dirname -- "$0")" || exit 1
exec bash tools/launch.sh local
