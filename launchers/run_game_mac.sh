#!/bin/bash
cd "$(dirname "$0")" || exit 1
chmod +x START_GAME_MAC.command START_GAME_IOS.command GenerationZukunft.app/Contents/MacOS/GenerationZukunft 2>/dev/null || true
exec ./START_GAME_MAC.command
