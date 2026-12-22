#!/usr/bin/env bash
# Sh.M SubWatch — quick run on Linux (no install needed).
set -e
cd "$(dirname "$0")"
export PYTHONPATH="$PWD/src:${PYTHONPATH:-}"
python3 -m subwatch summary
echo
python3 -m subwatch alerts
echo
python3 -m subwatch list
