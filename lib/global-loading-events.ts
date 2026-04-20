"use client";

const GLOBAL_LOADING_START = "stingymouse:global-loading:start";
const GLOBAL_LOADING_STOP = "stingymouse:global-loading:stop";

function dispatchGlobalLoadingEvent(name: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new CustomEvent(name));
}

export function startGlobalLoading() {
  dispatchGlobalLoadingEvent(GLOBAL_LOADING_START);
}

export function stopGlobalLoading() {
  dispatchGlobalLoadingEvent(GLOBAL_LOADING_STOP);
}

export function getGlobalLoadingStartEventName() {
  return GLOBAL_LOADING_START;
}

export function getGlobalLoadingStopEventName() {
  return GLOBAL_LOADING_STOP;
}
