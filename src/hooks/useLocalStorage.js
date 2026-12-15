import { useCallback, useState } from 'react'
import { readStorage, writeStorage } from '../services/storage.js'

export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() =>
    readStorage(key, initialValue)
  )

  const setValue = useCallback(
    (valueOrUpdater) => {
      setStoredValue((prev) => {
        const nextValue =
          typeof valueOrUpdater === 'function'
            ? valueOrUpdater(prev)
            : valueOrUpdater
        writeStorage(key, nextValue)
        return nextValue
      })
    },
    [key]
  )

  return [storedValue, setValue]
}
