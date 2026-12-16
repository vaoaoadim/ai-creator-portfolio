#!/usr/bin/env bash
node "$(dirname "$0")/workspace.mjs" commit "$@" || exit 2
