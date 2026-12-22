#!/usr/bin/env bash
# Sh.M SubWatch — simple one-line setup for Linux.
# Usage:  bash install.sh
set -e
cd "$(dirname "$0")"
echo "============================================"
echo "  Sh.M SubWatch - Simple Setup (Linux)"
echo "============================================"
if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3.12+ was not found. Install it first, for example:"
  echo "  sudo apt install python3 python3-pip   # Debian/Ubuntu"
  echo "  sudo dnf install python3 python3-pip   # Fedora"
  exit 1
fi
echo "Installing SubWatch..."
python3 -m pip install --user . || python3 -m pip install --user --break-system-packages .
echo
echo "Done! SubWatch is installed."
echo
echo "Your subscriptions summary:"
python3 -m subwatch summary || true
echo
echo "Upcoming renewals:"
python3 -m subwatch alerts || true
echo
echo "Examples:"
echo '  subwatch add "Netflix" 20 --currency USD --period monthly --renewal 2027-01-15'
echo "  subwatch list"
echo "  subwatch summary"
echo "  subwatch alerts"
