#!/usr/bin/env bash
node "$(dirname "$0")/workspace.mjs" format || exit 2
