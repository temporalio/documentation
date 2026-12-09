import React, { useSyncExternalStore } from 'react';

const storageKey = 'temporal-docs-include-sdk-references';
let sessionPreference: boolean | undefined;

function getPreference(): boolean {
  if (sessionPreference !== undefined) return sessionPreference;
  try {
    return window.localStorage.getItem(storageKey) !== 'false';
  } catch {
    return true;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) onChange();
  };

  window.addEventListener('storage', onStorage);
  window.addEventListener(storageKey, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(storageKey, onChange);
  };
}

function setPreference(includeReferences: boolean) {
  try {
    window.localStorage.setItem(storageKey, String(includeReferences));
    sessionPreference = undefined;
  } catch {
    sessionPreference = includeReferences;
  }
  window.dispatchEvent(new Event(storageKey));
}

export function useIncludeSdkReferences() {
  return useSyncExternalStore(subscribe, getPreference, () => true);
}

export function SdkReferencePreference() {
  const includeReferences = useIncludeSdkReferences();
  return (
    <label className="sdk-reference-preference">
      <input
        type="checkbox"
        checked={includeReferences}
        onChange={(event) => setPreference(event.target.checked)}
      />
      Include SDK references
    </label>
  );
}
